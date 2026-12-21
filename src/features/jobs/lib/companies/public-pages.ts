import { and, inArray, sql, type SQL } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { jobBoards, packedJobs } from "@/db/schema";
import {
  boardRange,
  familyCode,
  familyOf,
  FLAG,
  fromMinutes,
  jobUrlOf,
  publicJobId,
  toMinutes,
} from "../store/codes";
import { careersUrl } from "../read/careers";
import { noteRead } from "../store/egress";
import { boardOfId, jobsByIds } from "../store/packs";
import { HIDDEN_SOURCE, OPENINGS, remoteOnly } from "./public-search";
import { rowsOf, shownConditions } from "../read/records";
import { ROLE_FAMILIES, type JobSourceId, type RoleFamily } from "../types";
import { companyKey } from "../facts/visa";

// The public /startup-jobs and /companies pages: titles, companies, places and links only, never post text.
export const PUBLIC_PAGE_LIMITS = {
  hubJobs: 30,
  facetJobs: 40,
  // The page says "showing X of Y", and its JSON-LD lists the same rows. Every row is rendered three times a build
  // (Flight, HTML, segment prefetch data), so 60 rows cost an estimated 20-30 ms more CPU than 20.
  companyJobs: 20,
  topCompanies: 12,
  topCities: 6,
  // The cities that get their own page, the most startup jobs first.
  cityFacets: 40,
  timeout: "15s",
} as const;

export const FAMILY_SLUGS: Record<RoleFamily, string> = {
  engineering: "engineering",
  data: "data",
  design: "design",
  product: "product",
  marketing: "marketing",
  sales: "sales",
  support: "customer-support",
  operations: "operations",
  people: "recruiting",
  finance: "finance",
  legal: "legal",
};

export type FacetKey =
  | { kind: "all" }
  | { kind: "family"; family: RoleFamily }
  | { kind: "city"; city: number }
  | { kind: "remote" }
  | { kind: "yc" };

export type ListedJob = {
  id: string;
  title: string;
  company: string;
  companySlug: string;
  location: string;
  remote: boolean;
  // Epoch ms: when the board says it was posted, or when first read if earlier.
  postedAt: number;
  url: string;
  source: JobSourceId;
  yc: string | null;
};

export type Tally<K> = { key: K; n: number };

export type StartupSlice = {
  total: number;
  companyCount: number;
  remote: number;
  yc: number;
  // Posted or first read in the last NEW_DAYS days, and the companies with a YC batch. Absent on a read
  // cached before 2026-12-18 (the home page's startup jobs section leaves them out then).
  newWeek?: number;
  ycCompanies?: number;
  families: Tally<RoleFamily>[];
  cities: Tally<number>[];
  // view: it has no page of its own, so it is linked to the board's view (public-pages-load.ts).
  companies: { name: string; slug: string; yc: string | null; n: number; view?: true }[];
  jobs: ListedJob[];
};

export type CompanyEntry = {
  slug: string;
  name: string;
  jobs: number;
  remote: number;
  hybrid: number;
  // A GeoNames id, 0 when no job names a city.
  city: number;
  startup: boolean;
  yc: string | null;
  sources: JobSourceId[];
  boards: number[];
  // Every way its boards write its name, to read its jobs back.
  names: string[];
  careers: string | null;
  // Epoch ms of its newest job.
  newest: number;
  // Only when asked (companyEntries' fingerprints): one value per board and name that changes when any of its jobs
  // opens, closes or changes, so the daily company pages build reads again only the companies that changed.
  fps?: string[];
};

export type CompanyDetail = {
  jobs: ListedJob[];
  families: Tally<RoleFamily>[];
  cities: Tally<number>[];
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// "Acme, Inc." and "ACME" share one page, /companies/acme; names without Latin letters or digits get none.
export function companySlug(name: string): string {
  return companyKey(plainName(name))
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
};

// Some feeds send names still HTML-escaped ("hims &#038; hers"); pages show them as written.
export function plainName(name: string): string {
  return name
    .replace(/&#(\d{1,6});/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&(amp|quot|apos|lt|gt|nbsp);/g, (_, entity: string) => ENTITIES[entity] ?? "")
    .trim();
}

export const isSlug = (value: string): boolean => value.length <= 80 && SLUG.test(value);

// Every page with an open job is for search; only an empty one stays out of it and the sitemap.
export const indexable = (n: number) => n > 0;

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const NAME = sql`coalesce(nullif(${packedJobs.company}, ''), ${jobBoards.company})`;
export const POSTED = sql`least(${packedJobs.posted}, ${packedJobs.seen})`;
export const REMOTE = remoteOnly();
const HYBRID = sql`(not ${REMOTE} and ${packedJobs.location} ilike '%hybrid%')`;

// What any public page may show: openings (no copies, no general applications) from the last 90 days, never Himalayas'.
export function publicConditions(now: number): SQL[] {
  return [OPENINGS, shownConditions(now), sql`${jobBoards.source} <> ${HIDDEN_SOURCE}`];
}

function facetCondition(facet: FacetKey): SQL | null {
  switch (facet.kind) {
    case "family":
      return sql`${packedJobs.family} = ${familyCode(facet.family)}`;
    case "city":
      return sql`${packedJobs.city} = ${facet.city}`;
    case "remote":
      return REMOTE;
    case "yc":
      return sql`coalesce(${jobBoards.yc}, '') <> ''`;
    default:
      return null;
  }
}

export const FROM = sql`from ${packedJobs} join ${jobBoards} on ${jobBoards.id} = ${packedJobs.board}`;

export async function withTimeout<T>(db: Db, run: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`set local statement_timeout = ${sql.raw(`'${PUBLIC_PAGE_LIMITS.timeout}'`)}`,
    );
    return run(tx);
  });
}

// What a public page shows of a job, by listing id: 14 of the 30 columns listingRows reads (no post, facts, places or
// skills), so no second query for skill names. Each field is built as candidateOf in records.ts builds it, with the
// same helpers; yc is the board's batch, startup or not, as newestJobs has always read it.
export async function listedRows(
  db: Db | Tx,
  ids: readonly number[],
): Promise<Map<number, ListedJob>> {
  if (ids.length === 0) return new Map();
  const rows = await packedListed(db, ids);
  return new Map(
    rows.map((row) => {
      const company = row.company || row.boardCompany;
      const job: ListedJob = {
        id: publicJobId(row.id),
        title: row.titleText || row.title,
        company: plainName(company),
        companySlug: companySlug(company),
        location: row.location,
        remote: (row.flags & FLAG.remote) !== 0,
        postedAt: Math.min(fromMinutes(row.posted), fromMinutes(row.seen)),
        url: jobUrlOf(row.template, row.ext, row.url),
        source: row.source as JobSourceId,
        yc: row.yc || null,
      };
      return [row.id, job];
    }),
  );
}

// listedRows' rows from the packs: the parts' jobs by id with their boards.
async function packedListed(db: Db | Tx, ids: readonly number[]) {
  const jobs = await jobsByIds(db, ids);
  if (jobs.length === 0) return [];
  const boards = new Map(
    (
      await db
        .select({
          id: jobBoards.id,
          source: jobBoards.source,
          company: jobBoards.company,
          template: jobBoards.urlTemplate,
          yc: jobBoards.yc,
        })
        .from(jobBoards)
        .where(inArray(jobBoards.id, [...new Set(jobs.map((job) => boardOfId(job.id)))]))
    ).map((board) => [board.id, board]),
  );
  return jobs.flatMap((job) => {
    const board = boards.get(boardOfId(job.id));
    if (!board) return [];
    return [
      {
        ...job,
        titleText: "",
        source: board.source,
        boardCompany: board.company,
        template: board.template,
        yc: board.yc,
      },
    ];
  });
}

// The newest jobs matching a condition, with each board's YC batch.
async function newestJobs(tx: Tx, where: SQL, limit: number): Promise<ListedJob[]> {
  const found = rowsOf<{ id: number | string }>(
    await tx.execute(sql`
      select ${packedJobs.id} as id
      ${FROM}
      where ${where}
      order by ${POSTED} desc, ${packedJobs.id}
      limit ${limit}::int
    `),
  );
  const ids = found.map((row) => Number(row.id));
  const byId = await listedRows(tx, ids);
  return ids.flatMap((id) => byId.get(id) ?? []);
}

async function familyTallies(tx: Tx, where: SQL): Promise<Tally<RoleFamily>[]> {
  const rows = rowsOf<{ family: number; n: number }>(
    await tx.execute(sql`
      select ${packedJobs.family} as family, count(*)::int as n
      ${FROM}
      where ${where} and ${packedJobs.family} > 0
      group by 1 order by 2 desc
    `),
  );
  return rows.flatMap((row) => {
    const family = familyOf(Number(row.family));
    return family ? [{ key: family, n: Number(row.n) }] : [];
  });
}

async function cityTallies(tx: Tx, where: SQL, limit: number): Promise<Tally<number>[]> {
  const rows = rowsOf<{ city: number; n: number }>(
    await tx.execute(sql`
      select ${packedJobs.city} as city, count(*)::int as n
      ${FROM}
      where ${where} and ${packedJobs.city} > 0
      group by 1 order by 2 desc, 1
      limit ${limit}::int
    `),
  );
  return rows.map((row) => ({ key: Number(row.city), n: Number(row.n) }));
}

// Startup jobs, all of them or one facet: counts, the biggest groups and the newest jobs.
// The days "new this week" counts back (the hiring report's REPORT_LIMITS.newDays).
export const NEW_DAYS = 7;

export async function startupSlice(
  db: Db,
  facet: FacetKey,
  now: number,
  // Jobs the board lists inside another row (job-files/repeats.ts): counted once here too. A city's own count keeps
  // them, since the board shows the job in each of its cities.
  { repeats = [] }: { repeats?: readonly number[] } = {},
): Promise<StartupSlice> {
  const limit = facet.kind === "all" ? PUBLIC_PAGE_LIMITS.hubJobs : PUBLIC_PAGE_LIMITS.facetJobs;
  const extra = facetCondition(facet);
  const where = and(
    ...publicConditions(now),
    sql`${jobBoards.startup}`,
    ...(extra ? [extra] : []),
  ) as SQL;
  const once =
    repeats.length > 0 && facet.kind !== "city"
      ? sql`${where} and ${packedJobs.id} not in (select unnest(${`{${repeats.join(",")}}`}::bigint[]))`
      : where;
  return withTimeout(db, async (tx) => {
    const fresh = toMinutes(now - NEW_DAYS * 24 * 60 * 60 * 1_000);
    const isYc = sql`coalesce(${jobBoards.yc}, '') <> ''`;
    const [totals] = rowsOf<{
      total: number;
      companies: number;
      remote: number;
      yc: number;
      yc_companies: number;
      new_week: number;
    }>(
      await tx.execute(sql`
        select count(*)::int as total,
          count(distinct ${NAME})::int as companies,
          (count(*) filter (where ${REMOTE}))::int as remote,
          (count(*) filter (where ${isYc}))::int as yc,
          (count(distinct ${NAME}) filter (where ${isYc}))::int as yc_companies,
          (count(*) filter (where ${POSTED} >= ${fresh}))::int as new_week
        ${FROM}
        where ${once}
      `),
    );
    const named = rowsOf<{ name: string; yc: string | null; n: number }>(
      await tx.execute(sql`
        select ${NAME} as name, max(${jobBoards.yc}) as yc, count(*)::int as n
        ${FROM}
        where ${once}
        group by 1 order by 3 desc, 1
        limit ${PUBLIC_PAGE_LIMITS.topCompanies * 3}::int
      `),
    );
    const companies = mergeNamed(named).slice(0, PUBLIC_PAGE_LIMITS.topCompanies);
    return {
      total: Number(totals?.total ?? 0),
      companyCount: Number(totals?.companies ?? 0),
      remote: Number(totals?.remote ?? 0),
      yc: Number(totals?.yc ?? 0),
      newWeek: Number(totals?.new_week ?? 0),
      ycCompanies: Number(totals?.yc_companies ?? 0),
      families: await familyTallies(tx, once),
      cities: await cityTallies(tx, where, PUBLIC_PAGE_LIMITS.cityFacets),
      companies,
      jobs: await newestJobs(tx, where, limit),
    };
  });
}

export function mergeNamed(rows: readonly { name: string; yc: string | null; n: number }[]) {
  const bySlug = new Map<string, { name: string; slug: string; yc: string | null; n: number }>();
  for (const row of rows) {
    const slug = companySlug(row.name);
    if (!slug) continue;
    const found = bySlug.get(slug);
    if (found) {
      found.n += Number(row.n);
      found.yc ??= row.yc || null;
    } else
      bySlug.set(slug, { name: plainName(row.name), slug, yc: row.yc || null, n: Number(row.n) });
  }
  return [...bySlug.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
}

type CompanyGroup = {
  board: number;
  source: string;
  token: string;
  startup: boolean;
  yc: string | null;
  name: string;
  n: number;
  remote: number;
  hybrid: number;
  newest: number;
  city: number | null;
  fp?: string;
};

// Each board's groups of jobs under one name, merged into one entry per company slug, the most jobs first.
export function mergeCompanies(groups: readonly CompanyGroup[]): CompanyEntry[] {
  const bySlug = new Map<string, CompanyEntry>();
  const lead = new Map<string, number>();
  for (const group of groups) {
    const slug = companySlug(group.name);
    if (!slug) continue;
    const n = Number(group.n);
    const source = group.source as JobSourceId;
    let entry = bySlug.get(slug);
    if (!entry) {
      entry = {
        slug,
        name: plainName(group.name),
        jobs: 0,
        remote: 0,
        hybrid: 0,
        city: 0,
        startup: false,
        yc: null,
        sources: [],
        boards: [],
        names: [],
        careers: null,
        newest: 0,
      };
      bySlug.set(slug, entry);
    }
    entry.jobs += n;
    entry.remote += Number(group.remote);
    entry.hybrid += Number(group.hybrid);
    entry.newest = Math.max(entry.newest, fromMinutes(Number(group.newest)));
    if (group.fp !== undefined) (entry.fps ??= []).push(group.fp);
    entry.startup ||= Boolean(group.startup);
    entry.yc ??= group.yc || null;
    if (!entry.sources.includes(source)) entry.sources.push(source);
    if (!entry.boards.includes(group.board)) entry.boards.push(group.board);
    if (!entry.names.includes(group.name)) entry.names.push(group.name);
    // The biggest group names the company and gives its city and careers page.
    if (n > (lead.get(slug) ?? 0)) {
      lead.set(slug, n);
      entry.name = plainName(group.name);
      if (group.city) entry.city = Number(group.city);
      entry.careers = careersUrl(source, group.token) ?? entry.careers;
      entry.sources.sort((a, b) => (a === source ? -1 : b === source ? 1 : 0));
    }
  }
  return [...bySlug.values()].sort((a, b) => b.jobs - a.jobs || a.slug.localeCompare(b.slug));
}

// Every company with an open job any public page may show.
export async function companyEntries(
  db: Db,
  now: number,
  { fingerprints = false }: { fingerprints?: boolean } = {},
): Promise<CompanyEntry[]> {
  const where = and(...publicConditions(now)) as SQL;
  // Order-free, so the database needs no sort: each job's id, content hash, role family and city.
  const fp = fingerprints
    ? sql`, bit_xor(hashtextextended(${packedJobs.id}::text || ':' || ${packedJobs.hash}::text || ':'
        || ${packedJobs.family}::text || ':' || ${packedJobs.city}::text, 0))::text as fp`
    : sql``;
  const groups = await withTimeout(db, async (tx) =>
    rowsOf<CompanyGroup>(
      await tx.execute(sql`
        select ${packedJobs.board} as board, ${jobBoards.source} as source, ${jobBoards.token} as token,
          ${jobBoards.startup} as startup, ${jobBoards.yc} as yc, ${NAME} as name,
          count(*)::int as n,
          (count(*) filter (where ${REMOTE}))::int as remote,
          (count(*) filter (where ${HYBRID}))::int as hybrid,
          max(${POSTED})::int as newest,
          (mode() within group (order by ${packedJobs.city}) filter (where ${packedJobs.city} > 0))::int as city
          ${fp}
        ${FROM}
        where ${where}
        group by 1, 2, 3, 4, 5, 6
      `),
    ),
  );
  if (fingerprints) noteRead(groups);
  return mergeCompanies(groups.map((group) => ({ ...group, board: Number(group.board) })));
}

// One company's newest jobs and where they are, read by its boards' id ranges and names.
export async function companyDetail(
  db: Db,
  entry: Pick<CompanyEntry, "boards" | "names">,
  now: number,
): Promise<CompanyDetail> {
  if (entry.boards.length === 0 || entry.names.length === 0)
    return { jobs: [], families: [], cities: [] };
  const ranges = sql.join(
    entry.boards.map((board) => {
      const [low, high] = boardRange(board);
      return sql`${packedJobs.id} between ${low} and ${high}`;
    }),
    sql` or `,
  );
  const names = sql.join(
    entry.names.map((name) => sql`${name}`),
    sql`, `,
  );
  // The board too, so the packed view reads only those boards' parts.
  const boards = sql.join(
    entry.boards.map((board) => sql`${board}::int`),
    sql`, `,
  );
  const where = and(
    ...publicConditions(now),
    sql`${packedJobs.board} in (${boards})`,
    sql`(${ranges})`,
    sql`${NAME} in (${names})`,
  ) as SQL;
  return withTimeout(db, async (tx) => ({
    jobs: await newestJobs(tx, where, PUBLIC_PAGE_LIMITS.companyJobs),
    families: await familyTallies(tx, where),
    cities: await cityTallies(tx, where, PUBLIC_PAGE_LIMITS.topCities),
  }));
}

// companyDetail for many companies, in their order. Each board is unpacked once for all of them: on a public register
// thousands of employers share one board, which a read a company would unpack thousands of times.
export async function companyDetails(
  db: Db,
  entries: readonly Pick<CompanyEntry, "boards" | "names">[],
  now: number,
): Promise<CompanyDetail[]> {
  const boards = [...new Set(entries.flatMap((entry) => entry.boards))];
  const names = [...new Set(entries.flatMap((entry) => entry.names))];
  if (boards.length === 0 || names.length === 0)
    return entries.map(() => ({ jobs: [], families: [], cities: [] }));
  const list = (values: readonly SQL[]) => sql.join([...values], sql`, `);
  const where = and(
    ...publicConditions(now),
    sql`${packedJobs.board} in (${list(boards.map((board) => sql`${board}::int`))})`,
    sql`${NAME} in (${list(names.map((name) => sql`${name}`))})`,
  ) as SQL;
  return withTimeout(db, async (tx) => {
    const rows = rowsOf<{ kind: string; name: string; key: number | string; n: number }>(
      await tx.execute(sql`
        with open as materialized (
          select ${packedJobs.id} as id, ${NAME} as name, ${POSTED}::int as posted,
            ${packedJobs.family} as family, ${packedJobs.city} as city
          ${FROM}
          where ${where}
        )
        select 'job' as kind, name, id::bigint as key, posted as n from (
          select id, name, posted, row_number() over (partition by name order by posted desc, id) as at from open
        ) newest where at <= ${PUBLIC_PAGE_LIMITS.companyJobs}::int
        union all
        select 'family', name, family::bigint, count(*)::int from open where family > 0 group by name, family
        union all
        select 'city', name, city::bigint, count(*)::int from open where city > 0 group by name, city
      `),
    );
    type Pairs = [key: number, n: number][];
    const byName = new Map<string, { job: Pairs; family: Pairs; city: Pairs }>();
    for (const row of rows) {
      const own = byName.get(row.name) ?? { job: [], family: [], city: [] };
      byName.set(row.name, own);
      own[row.kind as "job" | "family" | "city"].push([Number(row.key), Number(row.n)]);
    }
    // A company's names together: its counts added up, its jobs the newest of them all.
    const of = (entry: Pick<CompanyEntry, "names">, kind: "job" | "family" | "city") =>
      entry.names.flatMap((name) => byName.get(name)?.[kind] ?? []);
    const tallied = (pairs: readonly [number, number][]) => {
      const sums = new Map<number, number>();
      for (const [key, n] of pairs) sums.set(key, (sums.get(key) ?? 0) + n);
      return [...sums].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    };
    const newest = entries.map((entry) =>
      of(entry, "job")
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])
        .slice(0, PUBLIC_PAGE_LIMITS.companyJobs)
        .map(([id]) => id),
    );
    const listed = await listedRows(tx, newest.flat());
    return entries.map((entry, i) => ({
      jobs: newest[i]!.flatMap((id) => listed.get(id) ?? []),
      families: tallied(of(entry, "family")).flatMap(([code, n]) => {
        const family = familyOf(code);
        return family ? [{ key: family, n }] : [];
      }),
      cities: tallied(of(entry, "city"))
        .slice(0, PUBLIC_PAGE_LIMITS.topCities)
        .map(([key, n]) => ({ key, n })),
    }));
  });
}

export const familyBySlug = (slug: string): RoleFamily | null =>
  ROLE_FAMILIES.find((family) => FAMILY_SLUGS[family] === slug) ?? null;

// A share as a whole percent, 0 for nothing to share.
export const percent = (part: number, whole: number): number =>
  whole > 0 ? Math.round((part / whole) * 100) : 0;
