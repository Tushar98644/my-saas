import { and, eq, inArray, max, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { companyVisa, jobBoards, jobCountsRow, jobPacks, packedJobs } from "@/db/schema";
import { postFacts } from "@/features/eligibility/lib/facts";
import { namesArea, type AreaText } from "@/features/jobs/lib/geo/areas";
import type { ContentLang } from "@/i18n/languages";
import {
  jobFiles,
  jobRun,
  matchingFiles,
  type JobFiles,
  type Wanted,
} from "@/features/jobs/lib/files/read";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { log } from "@/lib/log";
import {
  familyCode,
  FLAG,
  langCodes,
  LANG_SHIFT,
  matchLevel,
  packMajor,
  packMinor,
  packOccupation,
  REBUILD_FLAGS,
  toMinutes,
} from "../store/codes";
import {
  buildCompaniesFromSlots,
  hiringSince,
  writeCompanies,
  type CompanySlot,
} from "../companies/companies";
import { noteRead } from "../store/egress";
import { jobPlaces } from "../facts/job-places";
import { KIND, PAST_KIND_WEIGHT } from "./match";
import { occupationOf } from "../job-titles";
import type { RoleGate } from "./role-gate";
import { ORDER_LIMITS } from "./order";
import {
  boardJobs,
  boardOfId,
  buildWords,
  FACTS_SHIFT,
  HOT_HYBRID,
  lockBoards,
  writeBoards,
  type PackJob,
} from "../store/packs";
import { labelsNow } from "../store/labels";
import { allSkillNames, settleBoard, settleContext } from "../store/settle";
import {
  CANDIDATE_POOL,
  copyRows,
  DEFAULT_SKILL_WEIGHT,
  SHOWN_FOR_MS,
  jobCounts,
  matchesWords,
  poolRows,
  queryWords,
  readSkills,
  rowsOf,
  searchCopyRows,
  searchRows,
  shownConditions,
  type CandidateRow,
} from "../read/records";
import { pruneTitles, recodeTitles } from "./title-vectors";
import type { TitleCode } from "./title-code";
import { companyKey, type VisaFacts } from "../facts/visa";
import {
  LEVEL_SENIORITIES,
  SENIORITIES,
  type JobFilters,
  type RoleFamily,
  type Seniority,
} from "../types";

const CHUNK = 1_000;

export type StoredCounts = {
  openJobs: number;
  matchable: number;
  checkedAt: number | null;
  builtAt: number;
};

function missingTable(error: unknown): boolean {
  for (let e: unknown = error, depth = 0; e && depth < 4; depth++) {
    const code = (e as { code?: unknown }).code;
    if (code === "42P01") return true;
    e = (e as { cause?: unknown }).cause;
  }
  return false;
}

export async function readStoredCounts(db: Db): Promise<StoredCounts | null> {
  if (jobFilesOn()) {
    const { counts } = (await jobRun()).meta;
    return counts.builtAt > 0 ? { ...counts } : null;
  }
  try {
    const [row] = await db.select().from(jobCountsRow).limit(1);
    return row
      ? {
          openJobs: row.openJobs,
          matchable: row.matchable,
          checkedAt: row.checkedAt,
          builtAt: row.builtAt,
        }
      : null;
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
}

type SkillTable = {
  ids: Map<string, number>;
  weights: Map<string, number>;
  maxSid: number;
  visa: Map<string, VisaFacts>;
};

let builtCache: { builtAt: number; table: SkillTable } | null = null;

// What every ranking of one build reads the same: skill ids and weights, and the visa registers.
async function buildTables(db: Db, builtAt: number): Promise<SkillTable> {
  if (builtCache?.builtAt === builtAt) return builtCache.table;
  const [{ ids, weights }, visa] = jobFilesOn()
    ? await jobRun().then(
        (run) =>
          [
            { ids: run.skillIds, weights: run.skillWeights },
            new Map(run.meta.visa.map(([key, uk, h1b]) => [key, { ukSponsor: uk, h1bYear: h1b }])),
          ] as const,
      )
    : await Promise.all([readSkills(db), readVisaFacts(db)]);
  const table = { ids, weights, maxSid: Math.max(0, ...ids.values()), visa };
  builtCache = { builtAt, table };
  return table;
}

export async function indexWeights(db: Db, counts: StoredCounts): Promise<Map<string, number>> {
  return (await buildTables(db, counts.builtAt)).weights;
}

async function readVisaFacts(db: Db): Promise<Map<string, VisaFacts>> {
  const visa = new Map<string, VisaFacts>();
  try {
    for (const row of await db.select().from(companyVisa)) {
      visa.set(row.companyKey, { ukSponsor: row.ukName !== null, h1bYear: row.h1bYear });
    }
  } catch (error) {
    if (!missingTable(error)) throw error;
  }
  return visa;
}

const LEGACY = "\u0001";
// Boards settled in one transaction by the build.
const BUILD_BOARDS = 40;

// The finishing passes a rebuild runs before the index itself, so a call ends in time; the next carries on.
export const REBUILD_LIMITS = { finishMs: 60_000 } as const;
// Most days a build reads only the openings with a job written since the last one (FLAG.dirty, about 270 bytes a
// job sent): every job, about 166 MB at 600K jobs, was most of a day's egress (Supabase Free: 5 GB a month). On
// this day of the month (UTC), on a first build, or when asked, it reads every job again, so a change to the title
// rules, the city readings or the skill names reaches every job within a month. Monthly, not weekly (2026-12-18): a
// full build sends 200-400 MB, and the month's egress was on pace for 6.5-7.5 GB of Supabase Free's 5 GB.
export const FULL_REBUILD_DATE = 1;
// Bump when a stored job's own fields give another answer than before (titles to fields, level and type, remote, visa
// marks): the next build then settles every job again, whatever the date. 2: 2026-12-23, level and type are stored.
export const RULES_VERSION = 3;

export async function builtByTheseRules(db: Db): Promise<boolean> {
  const [row] = await db.select({ rules: jobCountsRow.rules }).from(jobCountsRow).limit(1);
  return row?.rules === RULES_VERSION;
}

export type RebuildStats = {
  full: boolean;
  // Jobs read for the build and the company tallies' rows.
  read: number;
  written: number;
  // Jobs a whole build gave another level or type: the older ones once after a new RULES_VERSION, else about none.
  relabelled: number;
  matchable: number;
};

export async function rebuildMatchIndex(
  db: Db,
  now: number,
  {
    finishMs = REBUILD_LIMITS.finishMs,
    full = false,
    onDone,
  }: { finishMs?: number; full?: boolean; onDone?: (stats: RebuildStats) => void } = {},
): Promise<number | null> {
  try {
    await db.select({ id: packedJobs.id }).from(packedJobs).limit(1);
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
  const started = Date.now();
  const until = started + finishMs;
  const whole =
    full ||
    new Date(now).getUTCDate() === FULL_REBUILD_DATE ||
    (await readStoredCounts(db)) === null ||
    !(await builtByTheseRules(db));
  const recoded = await recodeTitles(db, until);
  const { slots, ...built } = await buildMatchIndex(db, now, whole);
  const companiesWritten = await rebuildCompanies(db, slots);
  // The public search's postings, from the jobs as the build left them (a minute or so at 500K).
  const words = await buildWords(db, now);
  const stats: RebuildStats = { full: whole, ...built };
  log.info("jobs.rebuilt", {
    ...stats,
    recoded,
    companiesWritten,
    words,
    ms: Date.now() - started,
  });
  onDone?.(stats);
  return built.matchable;
}

// The companies table follows the index; a database without it yet (before its migration) is skipped.
async function rebuildCompanies(db: Db, slots: readonly CompanySlot[]): Promise<number | null> {
  try {
    const boards = await db
      .select({ id: jobBoards.id, company: jobBoards.company })
      .from(jobBoards);
    const names = new Map(boards.map((board) => [board.id, board.company]));
    return await writeCompanies(db, buildCompaniesFromSlots(slots, names));
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
}

// Each board's open jobs under each stored name, tallied by the database after the build's writes: one row a
// company (about 85 bytes), so the companies table and the counts need no read of every job.
async function companySlots(db: Db, now: number): Promise<CompanySlot[]> {
  const rows = noteRead(
    rowsOf<{
      board: number;
      company: string;
      jobs: number;
      roles: number;
      remote: number;
      hybrid: number;
      newest: number;
      cities: string | null;
    }>(
      await db.execute(sql`
        select board, company, sum(n)::int as jobs, sum(roles)::int as roles, sum(remote)::int as remote,
          sum(hybrid)::int as hybrid, max(newest)::int as newest,
          string_agg(case when city > 0 and pos <= ${COMPANY_CITIES}::int then city || ':' || n end, ' ' order by pos) as cities
        from (
          select s.*, row_number() over (partition by board, company order by city = 0, n desc, first) as pos
          from (
            select ${packedJobs.board} as board, ${packedJobs.company} as company, ${packedJobs.city} as city,
              count(*)::int as n,
              (count(*) filter (where (${packedJobs.flags} & ${FLAG.lead}) <> 0))::int as roles,
              (count(*) filter (where (${packedJobs.flags} & ${FLAG.lead | FLAG.remote}) = ${FLAG.lead | FLAG.remote}))::int as remote,
              (count(*) filter (where (${packedJobs.flags} & ${FLAG.lead | FLAG.remote}) = ${FLAG.lead}
                and (${packedJobs.flags} & ${HOT_HYBRID}) <> 0))::int as hybrid,
              max(${packedJobs.posted})::int as newest,
              -- A tie goes to the city whose first job has the lowest id.
              min(${packedJobs.id}) as first
            from ${packedJobs}
            where ${shownConditions(now)}
            group by 1, 2, 3
          ) s
        ) r
        group by 1, 2
      `),
    ),
  );
  return rows.map((row) => ({
    board: Number(row.board),
    company: row.company,
    jobs: Number(row.jobs),
    roles: Number(row.roles),
    remote: Number(row.remote),
    hybrid: Number(row.hybrid),
    newest: Number(row.newest),
    cities: (row.cities ?? "").split(" ").flatMap((pair) => {
      const [city, n] = pair.split(":").map(Number);
      return city && n ? [[city, n] as const] : [];
    }),
  }));
}

// A company's most common city is read from each of its boards' few most common.
const COMPANY_CITIES = 3;

async function buildMatchIndex(
  db: Db,
  now: number,
  whole: boolean,
): Promise<Omit<RebuildStats, "full"> & { slots: CompanySlot[] }> {
  builtCache = null;
  // Every board, or most days only those the build would set differently now: a part marked dirty (a title's
  // occupation newly read, a board renamed, every part the migration that made the packs wrote), or a job too
  // old to show still marked. A board's every write settles it (store.ts saveJobs, removeJobs), so a lead or copy that
  // closed needs nothing here.
  const unshown = REBUILD_FLAGS | FLAG.dirty;
  const boards = whole
    ? (await db.selectDistinct({ board: jobPacks.board }).from(jobPacks)).map((row) => row.board)
    : rowsOf<{ board: number }>(
        await db.transaction(async (tx) => {
          await tx.execute(sql`set local statement_timeout = '120s'`);
          return tx.execute(sql`
            select board from ${jobPacks} where dirty
            union
            select board from ${packedJobs}
            where (flags & ${unshown}) <> 0 and not (${shownConditions(now)})`);
        }),
      ).map((row) => Number(row.board));

  const skillName = await allSkillNames(db);
  let jobsRead = 0;
  let written = 0;
  let relabelled = 0;
  for (let at = 0; at < boards.length; at += BUILD_BOARDS) {
    const batch = boards.slice(at, at + BUILD_BOARDS);
    await db.transaction(async (tx) => {
      await tx.execute(sql`set local statement_timeout = '120s'`);
      await lockBoards(tx, batch);
      const held = await boardJobs(tx, batch);
      const all = [...held.values()].flat().map((job) => ({ ...job }));
      jobsRead += all.length;
      // Rows the compact-jobs migration copied keep the old rules text in facts: read it into compact facts and
      // their own places.
      for (const job of all)
        if (job.facts.startsWith(LEGACY)) {
          const rules = job.facts.slice(1);
          job.facts = postFacts({ location: job.location, text: rules });
          job.places = jobPlaces(job.location, rules).join(" ");
        }
      if (whole)
        for (const job of all) {
          const labels = labelsNow(job);
          if (labels.level !== job.level || labels.flags !== job.flags) relabelled += 1;
          Object.assign(job, labels);
        }
      const ctx = { ...(await settleContext(tx, all)), skillName };
      const byBoard = new Map<number, PackJob[]>(batch.map((board) => [board, []]));
      for (const job of all) byBoard.get(boardOfId(job.id))!.push(job);
      for (const jobs of byBoard.values()) written += settleBoard(jobs, ctx, now);
      // Written even when nothing changed, so the parts lose their dirty mark.
      await writeBoards(tx, byBoard);
    });
  }

  // The counts and the companies table come from the tallies, so a build that read a few openings counts them all.
  const slots = await companySlots(db, now);
  const openJobs = slots.reduce((n, slot) => n + slot.jobs, 0);
  const matchable = slots.reduce((n, slot) => n + slot.roles, 0);
  const [read] = await db.select({ at: max(jobBoards.lastFetchedAt) }).from(jobBoards);
  const counts = {
    openJobs,
    matchable,
    checkedAt: read?.at ?? null,
    builtAt: now,
    ...(whole ? { rules: RULES_VERSION } : {}),
  };
  await db
    .insert(jobCountsRow)
    .values({ id: 1, ...counts })
    .onConflictDoUpdate({ target: jobCountsRow.id, set: counts });
  await pruneTitles(db, now);
  return { matchable, slots, read: jobsRead + slots.length, written, relabelled };
}

// A call that changed no job keeps the index and its build time (so cached Matches stay), and only notes its read.
export async function noteBoardsRead(db: Db): Promise<number | null> {
  const [read] = await db.select({ at: max(jobBoards.lastFetchedAt) }).from(jobBoards);
  const [row] = await db
    .update(jobCountsRow)
    .set({ checkedAt: read?.at ?? null })
    .where(eq(jobCountsRow.id, 1))
    .returning({ matchable: jobCountsRow.matchable });
  return row?.matchable ?? null;
}

export async function storedJobCounts(
  db: Db,
  now = Date.now(),
): Promise<{ open: number; matchable: number; updatedAt?: number }> {
  const counts = await readStoredCounts(db);
  return counts
    ? { open: counts.openJobs, matchable: counts.matchable, updatedAt: counts.builtAt }
    : jobCounts(db, now);
}

export type PooledOpening = {
  row: CandidateRow;
  copies: CandidateRow[];
  places: string[];
  visa: VisaFacts | null;
  kind: {
    family: RoleFamily | null;
    occupation: string | null;
    zone: number | null;
    // The meaning code of its title (title-code.ts), once embedded.
    code: TitleCode | null;
  } | null;
};

export type OpeningPool = {
  openings: PooledOpening[];
  groups: number;
};

export type PoolQuery = {
  skills: readonly string[];
  families: readonly RoleFamily[];
  pastFamilies?: readonly RoleFamily[];
  seniority: Seniority | null;
  filters: JobFilters;
  weights: ReadonlyMap<string, number>;
  places: readonly string[] | null;
  limit?: number;
  offset?: number;
  kinds?: {
    occupations: ReadonlyMap<string, number>;
    minors: ReadonlyMap<string, number>;
    majors: ReadonlyMap<string, number>;
    byFamily: boolean;
  };
  // The kinds of work the person's role may be matched with (role-gate.ts); null lets skills decide.
  gate?: RoleGate | null;
  // The post languages the person reads (job-langs.ts); null or left out shows every language.
  langs?: readonly ContentLang[] | null;
  // Internships are shown only to someone looking for one.
  interns?: boolean;
  // The cities within the distance asked (filters.near), as GeoNames ids; null asks no distance.
  near?: readonly number[] | null;
  // A state asked on its own: its jobs that name no city but name it (near.ts).
  area?: AreaText | null;
};

const intArray = (values: readonly number[]) => `{${values.join(",")}}`;
const floatArray = (values: readonly number[]) =>
  `{${values.map((value) => value.toFixed(4)).join(",")}}`;
const textArrayLiteral = (values: readonly string[]) =>
  `{${values.map((value) => `"${value.replace(/["\\]/g, "")}"`).join(",")}}`;

// The part of the job files a query needs. The kinds of work hold the openings a build marked, and nothing else.
const wantedOf = ({ places, gate }: PoolQuery, built: boolean): Wanted => ({
  places,
  gate: built ? gate : null,
});

type Scored = { id: number; score: number; near: boolean; posted: number; groups: number };

// What the match scan reads: each job unnested from its part's hot arrays (packs.ts), only the arrays this scan
// needs past the five every scan does (each array unnested costs about as much as the next; packed_jobs would unnest
// all of them, the search words too). One unnest per array in the select list: they run in step, as a multi-array
// unnest in FROM does, at about half its cost (2026-12-18). An opening carries its copies'
// cities.
// codes.ts matchLevel: a job with no stated level is read as mid.
const LEVEL_SQL = `(array[${[0, 1, 2, 3, 4, 5, 6, 7].map(matchLevel).join(",")}])[((facts >> ${FACTS_SHIFT.level}) & 7) + 1]`;
type ScanColumn = "places" | "city" | "copy_cities" | "location" | "company";
function scanSource(extra: ReadonlySet<ScanColumn>, leadsOnly: boolean): SQL {
  const more = (["places", "city", "copy_cities", "location", "company"] as const).filter(
    (column) => extra.has(column),
  );
  // Once built, a part's leads come first (packs.ts packBoard): only they are unnested.
  const take = (column: string) => (leadsOnly ? `p.${column}[1:p.leads]` : `p.${column}`);
  return sql.raw(`(select board, id, posted, occ, facts & 16383 as flags,
      (facts >> ${FACTS_SHIFT.family}) & 31 as family, ${LEVEL_SQL} as level,
      (facts >> ${FACTS_SHIFT.minYears}) & 31 as min_years, skills::smallint[] as skills${more.map((column) => `, ${column}`).join("")}
    from (select p.board, unnest(${take("ids")}) as id, unnest(${take("posted")}) as posted,
      unnest(${take("facts")}) as facts, unnest(${take("occ")}) as occ, unnest(${take("skills")}) as skills${more
        .map((column) => `, unnest(${take(column)}) as ${column}`)
        .join("")}
      from public.job_packs p${leadsOnly ? " where p.leads > 0" : ""}) u)`);
}

const hybridIn = (location: string) => /\bhybrid\b/i.test(location);

// A copy is kept as a page shows it: open to the same filters as the opening.
function copyFits(
  row: CandidateRow,
  filters: JobFilters,
  now: number,
  langs: readonly ContentLang[] | null = null,
  near: ReadonlySet<number> | null = null,
  inArea: ((row: CandidateRow) => boolean) | null = null,
): boolean {
  if (langs && !langCodes(langs).includes((row.flags >> LANG_SHIFT) & 7)) return false;
  if (filters.remote && !row.remote) return false;
  if (filters.workMode === "hybrid" && (row.remote || !hybridIn(row.location))) return false;
  if (filters.workMode === "onsite" && (row.remote || hybridIn(row.location))) return false;
  if (near && !near.has(row.city) && !(row.city === 0 && inArea?.(row))) return false;
  if (filters.role && row.family !== filters.role) return false;
  if (filters.level && !LEVEL_SENIORITIES[filters.level].includes(row.seniority ?? "mid"))
    return false;
  if (filters.postedWithin && row.postedAt < now - filters.postedWithin * 24 * 60 * 60 * 1_000)
    return false;
  return [filters.q, filters.place].every((text) => matchesWords(row, queryWords(text)));
}

async function scoredOpenings(
  db: Db,
  query: PoolQuery,
  table: SkillTable,
  now: number,
  page: { limit: number; offset: number } | null,
  built: boolean,
): Promise<Scored[]> {
  if (jobFilesOn()) {
    const all = fileScored(await matchingFiles(wantedOf(query, built)), query, table, now, built);
    const window = page ? all.slice(page.offset, page.offset + page.limit) : all;
    return window.map((row) => ({ ...row, groups: all.length }));
  }
  const scored = scoredSource(query, table, now, built);
  if (!scored) return [];
  const window = page ? sql`limit ${page.limit}::int offset ${page.offset}::int` : sql``;
  return rowsOf<Scored>(
    await db.execute(sql`
      with scored as (${scored})
      select id, score, near, posted, (count(*) over ())::int as groups
      from scored
      order by near desc, score desc, posted desc, id
      ${window}
    `),
  ).map((row) => ({ ...row, id: Number(row.id) }));
}

// Every opening a query fits, with its score: the body of scoredOpenings' "scored" table. Null when it fits none.
function scoredSource(
  query: PoolQuery,
  table: SkillTable,
  now: number,
  built: boolean,
  // The map tallies companies by city: their columns come out too.
  companies = false,
): SQL | null {
  const { filters } = query;
  const extra = new Set<ScanColumn>(companies ? ["company", "city"] : []);
  if (query.places !== null) extra.add("places");
  if (filters.hiring) extra.add("company");
  if (query.near) for (const column of ["city", "copy_cities"] as const) extra.add(column);
  if (query.near && query.area)
    for (const column of ["location", "places"] as const) extra.add(column);
  const families = [...query.families];
  const past = query.pastFamilies ?? [];
  const reachFamilies = [...families, ...past].map((family) => familyCode(family));
  const sids = query.skills.flatMap((skill) => table.ids.get(skill) ?? []);
  const kinds = query.kinds ?? {
    occupations: new Map<string, number>(),
    minors: new Map<string, number>(),
    majors: new Map<string, number>(),
    byFamily: families.length + past.length > 0,
  };
  const occCodes = [...kinds.occupations.keys()].map(packOccupation);
  const minorCodes = [...kinds.minors.keys()].map(packMinor);
  const majorCodes = [...kinds.majors.keys()].map(packMajor);
  if (sids.length === 0 && reachFamilies.length === 0 && occCodes.length === 0) return null;
  const dense = Array.from({ length: Math.max(table.maxSid, 1) }, () => 0);
  for (const skill of query.skills) {
    const sid = table.ids.get(skill);
    if (sid !== undefined) dense[sid - 1] = query.weights.get(skill) ?? DEFAULT_SKILL_WEIGHT;
  }
  const level = query.seniority === null ? null : SENIORITIES.indexOf(query.seniority);
  const w = sql`${intArray(dense)}::float8[]`;
  const weightAt = (codes: number[], weights: number[], column: SQL) =>
    sql`coalesce((${floatArray(weights)}::float8[])[array_position(${intArray(codes)}::int[], ${column})], 0)`;
  const occWeight = weightAt(occCodes, [...kinds.occupations.values()], sql`l.occ`);
  const ownFamilies = families.map((family) => familyCode(family));
  const pastFamilies = past.map((family) => familyCode(family));
  const kindSql = sql`case when l.family > 0 and ${kinds.byFamily}::boolean then
      case when l.family = any(${intArray(ownFamilies)}::int[]) then 1::float8
        when l.family = any(${intArray(pastFamilies)}::int[]) then ${PAST_KIND_WEIGHT}::float8
        when ${occWeight} >= 1 then 1::float8 else 0::float8 end
    else greatest(${occWeight},
      ${weightAt(minorCodes, [...kinds.minors.values()], sql`(l.occ / 100000)`)},
      ${weightAt(majorCodes, [...kinds.majors.values()], sql`(l.occ / 10000000)`)}) end`;
  const conditions: SQL[] = [
    // Before the first rebuild has marked openings, every fresh job that isn't filler stands alone.
    built ? sql`(l.flags & ${FLAG.lead}) <> 0` : sql`(l.flags & ${FLAG.evergreen}) = 0`,
    sql`l.posted >= ${toMinutes(now - SHOWN_FOR_MS)}`,
    sql`(h.found > 0 or l.family = any(${intArray(reachFamilies)}::int[])
      or l.occ = any(${intArray(occCodes)}::int[]) or (l.occ / 100000) = any(${intArray(minorCodes)}::int[]))`,
    sql`(k.kind >= ${KIND.same}::float8 or h.found >= 2)`,
  ];
  const gate = query.gate ?? null;
  if (gate) {
    // -1: a role of no kind lets in no job without an occupation (role-gate.ts gateAllows).
    const gateFamily = familyCode(gate.family) || -1;
    conditions.push(
      gate.codes.length > 0
        ? sql`(case when l.occ <> 0 then l.occ = any(${intArray(gate.codes.map(packOccupation))}::int[])
            else l.family = ${gateFamily} end)`
        : sql`(l.family = ${gateFamily} or (l.family = 0
            and l.occ = any(${intArray(gate.kin.map(packOccupation))}::int[])))`,
    );
  }
  if (query.interns === false) conditions.push(sql`l.level <> 0`);
  if (query.langs)
    conditions.push(
      sql`((l.flags >> ${LANG_SHIFT}::int) & 7) = any(${intArray(langCodes(query.langs))}::int[])`,
    );
  const maxYears = query.seniority ? LEVEL_MAX_YEARS[query.seniority] : null;
  if (maxYears !== null) conditions.push(sql`l.min_years <= ${maxYears}::int`);
  const remoteFlag = built ? FLAG.openingRemote : FLAG.remote;
  if (filters.remote) conditions.push(sql`(l.flags & ${remoteFlag}) <> 0`);
  if (filters.workMode === "hybrid")
    conditions.push(sql`(l.flags & ${remoteFlag}) = 0 and (l.flags & ${HOT_HYBRID}) <> 0`);
  if (filters.workMode === "onsite")
    conditions.push(sql`(l.flags & ${remoteFlag}) = 0 and (l.flags & ${HOT_HYBRID}) = 0`);
  if (filters.hiring)
    conditions.push(sql`exists (select 1 from companies c
      where c.board = l.board and c.company = l.company and c.newest >= ${hiringSince(now)}::int)`);
  if (filters.startup)
    conditions.push(sql`exists (select 1 from job_boards b where b.id = l.board and b.startup)`);
  if (query.near) {
    const cities = sql`${intArray(query.near)}::int[]`;
    const area = query.area;
    // A row with no city that names the state, in that state's country.
    const named = (row: "l" | "c") => {
      if (!area) return sql``;
      const t = sql.raw(row);
      const codes = area.codes ? sql` or ${t}.location ~ ${area.codes}` : sql``;
      return sql` or (${t}.city = 0 and (' ' || ${t}.places || ' ') like ${`% ${area.country} %`}
        and (${t}.location ~* ${area.names}${codes}))`;
    };
    // An opening carries its copies' cities (packs.ts packBoard).
    conditions.push(
      sql`(l.city = any(${cities})${named("l")} or ((l.flags & ${FLAG.hasCopies}) <> 0
        and string_to_array(l.copy_cities, ' ')::int[] && ${cities}))`,
    );
  }
  if (filters.role) conditions.push(sql`l.family = ${familyCode(filters.role)}`);
  if (filters.level) {
    const levels = LEVEL_SENIORITIES[filters.level].map((item) => SENIORITIES.indexOf(item));
    conditions.push(sql`l.level = any(${intArray(levels)}::int[])`);
  }
  if (filters.postedWithin)
    conditions.push(
      sql`l.posted >= ${toMinutes(now - filters.postedWithin * 24 * 60 * 60 * 1_000)}`,
    );
  const accepted = query.places;
  const acceptedSql = sql`${textArrayLiteral(accepted ?? [])}::text[]`;
  // A chosen place keeps openings anyone there can take, plus those that name no place.
  if (accepted !== null)
    conditions.push(sql`(p.pl = '' or p.pl = any(${acceptedSql})
      or (strpos(p.pl, ' ') > 0 and string_to_array(p.pl, ' ') && ${acceptedSql}))`);

  const gap = level === null ? sql`0` : sql`(l.level - ${level}::int)`;
  const placeFactor =
    accepted === null
      ? sql`1::float8`
      : sql`case when p.pl <> '' and (p.pl = any(${acceptedSql}) or string_to_array(p.pl, ' ') && ${acceptedSql})
          then ${ORDER_LIMITS.placeMatch}::float8 else 1::float8 end`;
  return sql`
        select l.id, l.posted, l.board${sql.raw(companies ? ", l.company, l.city" : "")},
          (h.overlap + ${ORDER_LIMITS.familyWeight}::float8 * k.kind)
            * case ${gap} when 0 then 1::float8 when 1 then ${ORDER_LIMITS.oneUp}::float8
                when -1 then ${ORDER_LIMITS.oneDown}::float8 else ${ORDER_LIMITS.farLevel}::float8 end
            * ${placeFactor} as score,
          abs(${gap}) <= 1 as near
        from ${scanSource(extra, built)} l
        cross join lateral (select ${sql.raw(extra.has("places") ? "l.places" : "''::text")} as pl) p
        cross join lateral (
          select coalesce(sum((${w})[i]), 0) as overlap, count(*) filter (where (${w})[i] > 0) as found
          from unnest(l.skills) i
        ) h
        cross join lateral (select ${kindSql} as kind) k
        where ${and(...conditions)}`;
}

// The most years a post may ask for at each level; past it the post isn't that level, whatever its title says.
export const LEVEL_MAX_YEARS: Record<Seniority, number | null> = {
  intern: 1,
  junior: 2,
  mid: 6,
  senior: null,
  lead: null,
  director: null,
};

const order = (a: Omit<Scored, "groups">, b: Omit<Scored, "groups">) =>
  Number(b.near) - Number(a.near) || b.score - a.score || b.posted - a.posted || a.id - b.id;

type FileRow = Omit<Scored, "groups"> & { row: number };

// scoredSource's scan over the job files' scan (src/features/jobs/lib/files), for JOBS_FROM_FILES: the same conditions and
// score, in the same order (near, score, posted, id). Keep the two in step.
function fileScored(
  run: JobFiles,
  query: PoolQuery,
  table: SkillTable,
  now: number,
  built: boolean,
): FileRow[] {
  const { filters } = query;
  const scan = run.scan;
  const families = [...query.families];
  const past = query.pastFamilies ?? [];
  const reach = new Set([...families, ...past].map((family) => familyCode(family)));
  const sids = query.skills.flatMap((skill) => table.ids.get(skill) ?? []);
  const kinds = query.kinds ?? {
    occupations: new Map<string, number>(),
    minors: new Map<string, number>(),
    majors: new Map<string, number>(),
    byFamily: families.length + past.length > 0,
  };
  // float8 literals as floatArray writes them; the first of a code wins, as array_position finds it.
  const weightsBy = (entries: Iterable<[string, number]>, pack: (code: string) => number) => {
    const out = new Map<number, number>();
    for (const [code, weight] of entries) {
      const key = pack(code);
      if (!out.has(key)) out.set(key, Number(weight.toFixed(4)));
    }
    return out;
  };
  const occW = weightsBy(kinds.occupations, packOccupation);
  const minorW = weightsBy(kinds.minors, packMinor);
  const majorW = weightsBy(kinds.majors, packMajor);
  if (sids.length === 0 && reach.size === 0 && occW.size === 0) return [];
  const dense = new Float64Array(Math.max(table.maxSid, 1));
  for (const skill of query.skills) {
    const sid = table.ids.get(skill);
    if (sid !== undefined) dense[sid - 1] = query.weights.get(skill) ?? DEFAULT_SKILL_WEIGHT;
  }
  const level = query.seniority === null ? null : SENIORITIES.indexOf(query.seniority);
  const own = new Set(families.map((family) => familyCode(family)));
  const pastSet = new Set(past.map((family) => familyCode(family)));
  const gate = query.gate ?? null;
  const gateFamily = (gate && familyCode(gate.family)) || -1;
  const gateCodes = new Set(gate ? gate.codes.map(packOccupation) : []);
  const kinCodes = new Set(gate ? gate.kin.map(packOccupation) : []);
  const langs = query.langs ? new Set(langCodes(query.langs)) : null;
  const maxYears = query.seniority ? LEVEL_MAX_YEARS[query.seniority] : null;
  const remoteFlag = built ? FLAG.openingRemote : FLAG.remote;
  const fresh = toMinutes(now - SHOWN_FOR_MS);
  const since = filters.postedWithin
    ? toMinutes(now - filters.postedWithin * 24 * 60 * 60 * 1_000)
    : null;
  const hiring = filters.hiring
    ? new Set(
        run.meta.companies
          .filter((row) => row[7] >= hiringSince(now))
          .map((row) => `${row[0]}\u0000${row[1]}`),
      )
    : null;
  const roleCode = filters.role ? familyCode(filters.role) : null;
  const levels = filters.level
    ? new Set(LEVEL_SENIORITIES[filters.level].map((item) => SENIORITIES.indexOf(item)))
    : null;
  const near = query.near ? new Set(query.near) : null;
  const area = query.near && query.area ? query.area : null;
  const areaNames = area ? new RegExp(area.names, "i") : null;
  const areaCodes = area?.codes ? new RegExp(area.codes) : null;
  const accepted = query.places === null ? null : new Set(query.places);
  const placeIn = (pl: string) =>
    accepted !== null && (accepted.has(pl) || pl.split(" ").some((word) => accepted.has(word)));
  const gapFactor = (gap: number) =>
    gap === 0
      ? 1
      : gap === 1
        ? ORDER_LIMITS.oneUp
        : gap === -1
          ? ORDER_LIMITS.oneDown
          : ORDER_LIMITS.farLevel;
  const out: FileRow[] = [];
  for (let i = 0; i < scan.n; i++) {
    const facts = scan.facts[i]!;
    const flags = facts & 16383;
    if (built ? (flags & FLAG.lead) === 0 : (flags & FLAG.evergreen) !== 0) continue;
    const posted = scan.posted[i]!;
    if (posted < fresh) continue;
    const family = (facts >> FACTS_SHIFT.family) & 31;
    const jobLevel = matchLevel((facts >> FACTS_SHIFT.level) & 7);
    const minYears = (facts >> FACTS_SHIFT.minYears) & 31;
    const occ = scan.occ[i]!;
    const minor = Math.trunc(occ / 100000);
    let overlap = 0;
    let found = 0;
    for (let k = scan.skillAt[i]!, end = scan.skillAt[i + 1]!; k < end; k++) {
      const sid = scan.skills[k]!;
      if (sid < 1 || sid > dense.length) continue;
      const weight = dense[sid - 1]!;
      overlap += weight;
      if (weight > 0) found++;
    }
    if (!(found > 0 || reach.has(family) || occW.has(occ) || minorW.has(minor))) continue;
    const occWeight = occW.get(occ) ?? 0;
    const kind =
      family > 0 && kinds.byFamily
        ? own.has(family)
          ? 1
          : pastSet.has(family)
            ? PAST_KIND_WEIGHT
            : occWeight >= 1
              ? 1
              : 0
        : Math.max(occWeight, minorW.get(minor) ?? 0, majorW.get(Math.trunc(occ / 10000000)) ?? 0);
    if (!(kind >= KIND.same || found >= 2)) continue;
    if (gate) {
      const fits =
        gate.codes.length > 0
          ? occ !== 0
            ? gateCodes.has(occ)
            : family === gateFamily
          : family === gateFamily || (family === 0 && kinCodes.has(occ));
      if (!fits) continue;
    }
    if (query.interns === false && jobLevel === 0) continue;
    if (langs && !langs.has((flags >> LANG_SHIFT) & 7)) continue;
    if (maxYears !== null && minYears > maxYears) continue;
    if (filters.remote && (flags & remoteFlag) === 0) continue;
    if (filters.workMode === "hybrid" && ((flags & remoteFlag) !== 0 || (flags & HOT_HYBRID) === 0))
      continue;
    if (filters.workMode === "onsite" && ((flags & remoteFlag) !== 0 || (flags & HOT_HYBRID) !== 0))
      continue;
    const board = scan.board[i]!;
    if (hiring && !hiring.has(`${board}\u0000${scan.dicts.company[scan.company[i]!]}`)) continue;
    if (filters.startup && !run.boards.get(board)?.startup) continue;
    if (near) {
      const city = scan.city[i]!;
      let inside = near.has(city);
      if (!inside && area && city === 0) {
        const location = scan.dicts.location[scan.location[i]!]!;
        inside =
          ` ${scan.dicts.places[scan.places[i]!]} `.includes(` ${area.country} `) &&
          (areaNames!.test(location) || (areaCodes?.test(location) ?? false));
      }
      if (!inside && (flags & FLAG.hasCopies) !== 0)
        inside = run.copiesOf(board, scan.grp[i]!).some((copy) => {
          const copyCity = scan.city[copy]!;
          return copyCity > 0 && near.has(copyCity);
        });
      if (!inside) continue;
    }
    if (roleCode !== null && family !== roleCode) continue;
    if (levels && !levels.has(jobLevel)) continue;
    if (since !== null && posted < since) continue;
    const pl = accepted === null ? "" : scan.dicts.places[scan.places[i]!]!;
    if (accepted !== null && pl !== "" && !placeIn(pl)) continue;
    const gap = level === null ? 0 : jobLevel - level;
    const placeFactor = accepted !== null && pl !== "" && placeIn(pl) ? ORDER_LIMITS.placeMatch : 1;
    out.push({
      id: scan.id[i]!,
      row: i,
      score: (overlap + ORDER_LIMITS.familyWeight * kind) * gapFactor(gap) * placeFactor,
      near: Math.abs(gap) <= 1,
      posted,
    });
  }
  return out.sort(order);
}

// The openings to rank, in the index's own order. From the job files their rows come without links or posts (poolRows).
export async function poolOpenings(
  db: Db,
  query: PoolQuery,
  counts: StoredCounts | null,
  now: number,
): Promise<OpeningPool> {
  const table = await buildTables(db, counts?.builtAt ?? -1);
  const near = query.near ? new Set(query.near) : null;
  const inArea = query.area ? namesArea(query.area) : null;
  const limit = query.limit ?? CANDIDATE_POOL;
  const offset = query.offset ?? 0;
  const words = [queryWords(query.filters.q), queryWords(query.filters.place)];
  const searching = words.some((list) => list.length > 0);
  let scored: Scored[];
  let groups: number;
  if (!searching) {
    scored = await scoredOpenings(db, query, table, now, { limit, offset }, counts !== null);
    groups = scored[0]?.groups ?? 0;
  } else {
    const matched = await searchMatches(db, query, table, now, counts !== null);
    groups = matched.length;
    scored = matched.slice(offset, offset + limit);
  }
  const rows = await poolRows(
    db,
    scored.map((item) => item.id),
  );
  const copies = await copyRows(
    db,
    rows.filter((row) => row.flags & FLAG.hasCopies),
    wantedOf(query, counts !== null),
  );
  const byId = new Map(rows.map((row) => [row.listing, row]));
  const byGroup = groupCopies(copies);
  const openings: PooledOpening[] = [];
  for (const item of scored) {
    const lead = byId.get(item.id);
    if (!lead) continue;
    // The copies a page could show under these filters; the lead, else the newest of them.
    const list = [lead, ...(byGroup.get(`${lead.board}:${lead.grp}`) ?? [])]
      .filter((copy) => copyFits(copy, query.filters, now, query.langs ?? null, near, inArea))
      .sort((a, b) => b.postedAt - a.postedAt || b.listing - a.listing);
    const row = list.find((copy) => copy.listing === lead.listing) ?? list[0];
    if (!row) continue;
    openings.push({
      row,
      copies: list,
      places: (lead.oplaces || lead.places).split(" ").filter(Boolean),
      visa: visaOf(table.visa.get(companyKey(lead.company))),
      kind: {
        family: lead.family,
        occupation: lead.occupation,
        zone: occupationOf(lead.occupation)?.zone ?? null,
        code: lead.code,
      },
    });
  }
  return { openings, groups };
}

// The search box matches an opening when any copy has every word: every match's words are read, whole rows only for the page.
async function searchMatches(
  db: Db,
  query: PoolQuery,
  table: SkillTable,
  now: number,
  built: boolean,
): Promise<Scored[]> {
  const words = [queryWords(query.filters.q), queryWords(query.filters.place)];
  const all = await scoredOpenings(db, query, table, now, null, built);
  const leads = await searchRows(
    db,
    all.map((item) => item.id),
  );
  const copiesOf = groupCopies(
    await searchCopyRows(
      db,
      leads.filter((row) => row.flags & FLAG.hasCopies),
      wantedOf(query, built),
    ),
  );
  const hit = new Set(
    leads
      .filter((row) =>
        words.every((list) =>
          [row, ...(copiesOf.get(`${row.board}:${row.grp}`) ?? [])].some((copy) =>
            matchesWords(copy, list),
          ),
        ),
      )
      .map((row) => row.listing),
  );
  return all.filter((item) => hit.has(item.id)).sort(order);
}

// The map reads a list's first openings this far down.
const MAP_POOL = 5_000;
type PooledCompany = { board: number; company: string; city: number; roles: number };

// How many of a list's openings each company has in each city (0: none named).
export async function poolCompanies(
  db: Db,
  query: PoolQuery,
  counts: StoredCounts | null,
  now: number,
): Promise<{ companies: PooledCompany[]; openings: number }> {
  const table = await buildTables(db, counts?.builtAt ?? -1);
  const searching = [query.filters.q, query.filters.place].some((text) => queryWords(text).length);
  if (!searching && jobFilesOn()) {
    const run = await matchingFiles(wantedOf(query, counts !== null));
    const all = fileScored(run, query, table, now, counts !== null);
    const tally = new Map<string, PooledCompany>();
    for (const item of all.slice(0, MAP_POOL)) {
      const company = run.scan.dicts.company[run.scan.company[item.row]!]!;
      const board = run.scan.board[item.row]!;
      const city = run.scan.city[item.row]!;
      const key = `${board}:${city}:${company}`;
      const known = tally.get(key);
      if (known) known.roles += 1;
      else tally.set(key, { board, company, city, roles: 1 });
    }
    return { companies: [...tally.values()], openings: Math.min(all.length, MAP_POOL) };
  }
  if (!searching) {
    // Tallied where the jobs are: each request gets a few hundred company rows, not 5,000 openings and then their
    // companies (about 250 KB a map at 600K jobs).
    const scored = scoredSource(query, table, now, counts !== null, true);
    if (!scored) return { companies: [], openings: 0 };
    const rows = rowsOf<PooledCompany & { groups: number }>(
      await db.execute(sql`
        with scored as (${scored}),
        picked as (
          select board, company, city, (count(*) over ())::int as groups
          from scored
          order by near desc, score desc, posted desc, id
          limit ${MAP_POOL}::int
        )
        select board, company, city, count(*)::int as roles, min(groups)::int as groups
        from picked
        group by 1, 2, 3
      `),
    );
    return {
      companies: rows.map((row) => ({
        board: Number(row.board),
        company: row.company,
        city: Number(row.city),
        roles: Number(row.roles),
      })),
      openings: Math.min(Number(rows[0]?.groups ?? 0), MAP_POOL),
    };
  }
  const scored = (await searchMatches(db, query, table, now, counts !== null)).slice(0, MAP_POOL);
  const ids = scored.map((item) => item.id);
  const tally = new Map<string, PooledCompany>();
  const note = (row: PooledCompany) => {
    const key = `${row.board}:${row.city}:${row.company}`;
    const known = tally.get(key);
    if (known) known.roles += row.roles;
    else tally.set(key, { ...row });
  };
  if (jobFilesOn()) {
    const run = await jobFiles();
    for (const item of scored) {
      const row = run.indexOf(item.id);
      if (row < 0) continue;
      note({
        board: run.scan.board[row]!,
        company: run.scan.dicts.company[run.scan.company[row]!]!,
        city: run.scan.city[row]!,
        roles: 1,
      });
    }
    return { companies: [...tally.values()], openings: ids.length };
  }
  for (let i = 0; i < ids.length; i += CHUNK) {
    const part = ids.slice(i, i + CHUNK);
    const rows = await db
      .select({
        board: packedJobs.board,
        company: packedJobs.company,
        city: packedJobs.city,
        roles: sql<number>`count(*)::int`,
      })
      .from(packedJobs)
      // The boards too, so only their parts are unnested.
      .where(
        and(
          inArray(packedJobs.board, [...new Set(part.map(boardOfId))]),
          inArray(packedJobs.id, part),
        ),
      )
      .groupBy(packedJobs.board, packedJobs.company, packedJobs.city);
    for (const row of rows) note({ ...row, roles: Number(row.roles) });
  }
  return { companies: [...tally.values()], openings: ids.length };
}

const visaOf = (facts: VisaFacts | undefined) =>
  facts && (facts.ukSponsor || facts.h1bYear !== null) ? facts : null;

function groupCopies<T extends { board: number; grp: number }>(
  copies: readonly T[],
): Map<string, T[]> {
  const byGroup = new Map<string, T[]>();
  for (const copy of copies) {
    const key = `${copy.board}:${copy.grp}`;
    const list = byGroup.get(key);
    if (list) list.push(copy);
    else byGroup.set(key, [copy]);
  }
  return byGroup;
}
