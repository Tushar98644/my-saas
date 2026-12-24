import { and, inArray, sql, type SQL } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { jobBoards, packedJobs } from "@/db/schema";
import {
  familyCode,
  familyOf,
  FLAG,
  fromMinutes,
  jobUrlOf,
  publicJobId,
  seniorityOf,
  toMinutes,
} from "../store/codes";
import { careersUrl } from "../read/careers";
import { noteRead } from "../store/egress";
import { boardOfId, jobsByIds, type PackJob } from "../store/packs";
import { HIDDEN_SOURCE, OPENINGS, remoteOnly } from "./public-search";
import { rowsOf, shownConditions } from "../read/records";
import {
  ROLE_FAMILIES,
  SENIORITIES,
  type JobSourceId,
  type RoleFamily,
  type Seniority,
} from "../types";
import { decodePay, yearlyOf } from "../facts/pay";
import { companyKey } from "../facts/visa";
import { PAY_MIN_N, quantile } from "@/features/board/lib/pay";

// Public pages show a job's title, company, place, level, pay and link, never its post's text.
export const PUBLIC_PAGE_LIMITS = {
  hubJobs: 30,
  facetJobs: 40,
  companyJobs: 20,
  topCompanies: 12,
  topCities: 6,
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
  // Epoch ms: the board's date, or when it was first read if earlier.
  postedAt: number;
  url: string;
  source: JobSourceId;
  yc: string | null;
  // Only when the post says so; pay as encodePay() writes it.
  level?: Seniority;
  pay?: string;
};

export type Tally<K> = { key: K; n: number };

export type StartupSlice = {
  total: number;
  companyCount: number;
  remote: number;
  yc: number;
  newWeek?: number;
  ycCompanies?: number;
  families: Tally<RoleFamily>[];
  cities: Tally<number>[];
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
  names: string[];
  careers: string | null;
  newest: number;
  fps?: string[];
  family?: number;
};

export type CompanyPay = {
  currency: string;
  per: "year" | "hour";
  n: number;
  median: number;
  p25: number;
  p75: number;
  levels: (Tally<Seniority> & { median: number })[];
};

export type CompanyDetail = {
  jobs: ListedJob[];
  families: Tally<RoleFamily>[];
  cities: Tally<number>[];
  levels: Tally<Seniority>[];
  countries: Tally<string>[];
  remoteIn: Tally<string>[];
  newWeek: number;
  pay: CompanyPay | null;
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

// Openings only (no copies, no general applications), and never Himalayas', as its terms ask.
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

export async function withTimeout<T>(db: Db | Tx, run: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`set local statement_timeout = ${sql.raw(`'${PUBLIC_PAGE_LIMITS.timeout}'`)}`,
    );
    return run(tx);
  });
}

export async function listedRows(
  db: Db | Tx,
  ids: readonly number[],
): Promise<Map<number, ListedJob>> {
  return ids.length === 0 ? new Map() : listedOf(db, await jobsByIds(db, ids));
}

async function listedOf(db: Db | Tx, jobs: readonly PackJob[]): Promise<Map<number, ListedJob>> {
  const rows = await packedListed(db, jobs);
  return new Map(
    rows.map((row) => {
      const company = row.company || row.boardCompany;
      const level = seniorityOf(row.level);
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
        ...(level && { level }),
        ...(row.pay && { pay: row.pay }),
      };
      return [row.id, job];
    }),
  );
}

async function packedListed(db: Db | Tx, jobs: readonly PackJob[]) {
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
      group by 1 order by 2 desc, 1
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

export const NEW_DAYS = 7;

export async function startupSlice(
  db: Db | Tx,
  facet: FacetKey,
  now: number,
  // Repeats count once here too; a city's own count keeps them, as the board shows them there.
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
  family?: number | null;
};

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
    if (n > (lead.get(slug) ?? 0)) {
      lead.set(slug, n);
      entry.name = plainName(group.name);
      if (group.city) entry.city = Number(group.city);
      if (group.family !== undefined) entry.family = Number(group.family ?? 0);
      entry.careers = careersUrl(source, group.token) ?? entry.careers;
      entry.sources.sort((a, b) => (a === source ? -1 : b === source ? 1 : 0));
    }
  }
  return [...bySlug.values()].sort((a, b) => b.jobs - a.jobs || a.slug.localeCompare(b.slug));
}

export async function companyEntries(
  db: Db,
  now: number,
  { fingerprints = false }: { fingerprints?: boolean } = {},
): Promise<CompanyEntry[]> {
  const where = and(...publicConditions(now)) as SQL;
  const fp = fingerprints
    ? sql`, bit_xor(hashtextextended(${packedJobs.id}::text || ':' || ${packedJobs.hash}::text || ':'
        || ${packedJobs.family}::text || ':' || ${packedJobs.city}::text, 0))::text as fp,
        (mode() within group (order by ${packedJobs.family}) filter (where ${packedJobs.family} > 0))::int as family`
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

export async function companyDetail(
  db: Db,
  entry: Pick<CompanyEntry, "boards" | "names">,
  now: number,
): Promise<CompanyDetail> {
  return (await companyDetails(db, [entry], now))[0]!;
}

export function companyPay(jobs: readonly { pay: string; level: number }[]): CompanyPay | null {
  const groups = new Map<string, { level: number; amount: number }[]>();
  for (const { pay: text, level } of jobs) {
    const pay = decodePay(text);
    if (!pay || pay.ote || pay.from) continue;
    const middle = (pay.min + pay.max) / 2;
    const [per, amount] =
      pay.period === "hour" ? ["hour", middle] : ["year", yearlyOf(middle, pay.period)];
    const key = `${pay.currency} ${per}`;
    const group = groups.get(key);
    if (group) group.push({ level, amount });
    else groups.set(key, [{ level, amount }]);
  }
  const [main] = [...groups].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1));
  if (!main || main[1].length < PAY_MIN_N) return null;
  const [currency, per] = main[0].split(" ") as [string, CompanyPay["per"]];
  const middleOf = (amounts: Float64Array, q: number) =>
    per === "hour"
      ? Math.round(quantile(amounts, q) * 100) / 100
      : Math.round(quantile(amounts, q));
  const sorted = (rows: (typeof main)[1]) => Float64Array.from(rows, ({ amount }) => amount).sort();
  const all = sorted(main[1]);
  return {
    currency,
    per,
    n: all.length,
    median: middleOf(all, 0.5),
    p25: middleOf(all, 0.25),
    p75: middleOf(all, 0.75),
    levels: SENIORITIES.flatMap((key, code) => {
      const own = sorted(main[1].filter(({ level }) => level === code));
      return own.length < PAY_MIN_N ? [] : [{ key, n: own.length, median: middleOf(own, 0.5) }];
    }),
  };
}

type ReadKind = "job" | "family" | "city" | "level" | "fresh" | "country" | "remoteIn" | "ids";
type Read = Partial<Record<ReadKind, [key: string, n: number][]>>;

// Sorted by id they lie part after part, so a big board's posts are never in memory together.
const PAY_IDS = 10_000;

// Each board is unpacked once for all: on a public register thousands of employers share one.
export async function companyDetails(
  db: Db,
  entries: readonly Pick<CompanyEntry, "boards" | "names">[],
  now: number,
): Promise<CompanyDetail[]> {
  const boards = [...new Set(entries.flatMap((entry) => entry.boards))];
  const names = [...new Set(entries.flatMap((entry) => entry.names))];
  const list = (values: readonly SQL[]) => sql.join([...values], sql`, `);
  const where = and(
    ...publicConditions(now),
    boards.length > 0
      ? sql`${packedJobs.board} in (${list(boards.map((board) => sql`${board}::int`))})`
      : sql`false`,
    names.length > 0 ? sql`${NAME} in (${list(names.map((name) => sql`${name}`))})` : sql`false`,
  ) as SQL;
  const fresh = toMinutes(now - NEW_DAYS * 24 * 60 * 60 * 1_000);
  return withTimeout(db, async (tx) => {
    const rows = rowsOf<{ kind: ReadKind; name: string; key: string; n: number }>(
      await tx.execute(sql`
        with open as materialized (
          select ${packedJobs.id} as id, ${NAME} as name, ${POSTED}::int as posted,
            ${packedJobs.family} as family, ${packedJobs.city} as city, ${packedJobs.level} as level,
            ${packedJobs.places} as places, ${REMOTE} as remote
          ${FROM}
          where ${where}
        ), places as (
          select name, remote, unnest(string_to_array(places, ' ')) as place from open
        )
        select 'job' as kind, name, id::text as key, posted as n from (
          select id, name, posted, row_number() over (partition by name order by posted desc, id) as at from open
        ) newest where at <= ${PUBLIC_PAGE_LIMITS.companyJobs}::int
        union all
        select 'family', name, family::text, count(*)::int from open where family > 0 group by name, family
        union all
        select 'city', name, city::text, count(*)::int from open where city > 0 group by name, city
        union all
        select 'level', name, level::text, count(*)::int from open group by name, level
        union all
        select 'fresh', name, '', count(*)::int from open where posted >= ${fresh} group by name
        union all
        select 'country', name, place, count(*)::int from places where place ~ '^[A-Z]{2}$' group by name, place
        union all
        select 'remoteIn', name, place, count(*)::int from places
          where remote and place ~ '^[A-Z]{2}$' group by name, place
        union all
        select 'ids', name, string_agg(id::text, ' '), count(*)::int from open group by name
      `),
    );
    const byName = new Map<string, Read>();
    for (const { kind, name, key, n } of rows) {
      const own = byName.get(name) ?? {};
      byName.set(name, own);
      (own[kind] ??= []).push([key, Number(n)]);
    }
    const of = (entry: Pick<CompanyEntry, "names">, kind: ReadKind) =>
      entry.names.flatMap((name) => byName.get(name)?.[kind] ?? []);
    const tallied = (entry: Pick<CompanyEntry, "names">, kind: ReadKind) => {
      const sums = new Map<string, number>();
      for (const [key, n] of of(entry, kind)) sums.set(key, (sums.get(key) ?? 0) + n);
      return [...sums]
        .map(([key, n]) => ({ key, n }))
        .sort((a, b) => b.n - a.n || Number(a.key) - Number(b.key) || (a.key < b.key ? -1 : 1));
    };
    const newest = entries.map((entry) =>
      of(entry, "job")
        .map(([id, posted]) => [Number(id), posted] as const)
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])
        .slice(0, PUBLIC_PAGE_LIMITS.companyJobs)
        .map(([id]) => id),
    );
    const every = entries.map((entry) =>
      of(entry, "ids").flatMap(([ids]) => ids.split(" ").map(Number)),
    );
    const shown = new Set(newest.flat());
    const wanted = [
      ...new Set([...shown, ...every.flatMap((ids) => (ids.length < PAY_MIN_N ? [] : ids))]),
    ].sort((a, b) => a - b);
    const listed: PackJob[] = [];
    const paid = new Map<number, { pay: string; level: number }>();
    for (let at = 0; at < wanted.length; at += PAY_IDS)
      for (const job of await jobsByIds(tx, wanted.slice(at, at + PAY_IDS))) {
        if (shown.has(job.id)) listed.push(job);
        if (job.pay) paid.set(job.id, { pay: job.pay, level: job.level });
      }
    const byId = await listedOf(tx, listed);
    return entries.map((entry, i) => ({
      jobs: newest[i]!.flatMap((id) => byId.get(id) ?? []),
      families: tallied(entry, "family").flatMap(({ key, n }) => {
        const family = familyOf(Number(key));
        return family ? [{ key: family, n }] : [];
      }),
      cities: tallied(entry, "city")
        .slice(0, PUBLIC_PAGE_LIMITS.topCities)
        .map(({ key, n }) => ({ key: Number(key), n })),
      levels: tallied(entry, "level")
        .sort((a, b) => Number(a.key) - Number(b.key))
        .flatMap(({ key, n }) => {
          const level = SENIORITIES[Number(key)];
          return level ? [{ key: level, n }] : [];
        }),
      countries: tallied(entry, "country"),
      remoteIn: tallied(entry, "remoteIn"),
      newWeek: tallied(entry, "fresh")[0]?.n ?? 0,
      pay: companyPay(every[i]!.flatMap((id) => paid.get(id) ?? [])),
    }));
  });
}

export const familyBySlug = (slug: string): RoleFamily | null =>
  ROLE_FAMILIES.find((family) => FAMILY_SLUGS[family] === slug) ?? null;

export const percent = (part: number, whole: number): number =>
  whole > 0 ? Math.round((part / whole) * 100) : 0;
