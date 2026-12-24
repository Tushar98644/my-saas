import { randomInt } from "node:crypto";
import { brotliDecompressSync } from "node:zlib";
import { eq, inArray, sql } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { jobPacks, jobPosts } from "@/db/schema";
import { DAY_MS } from "@/lib/time";
import { brotliAside } from "@/features/jobs/lib/files/format";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import {
  BOARD_OF_ID_SQL,
  boardOfId,
  employmentTypeOf,
  FLAG,
  hash32,
  toMinutes,
  unpackOccupation,
} from "./codes";
import { noteRead } from "./egress";
import { titleId, titleVectorKey } from "../match/title-vectors";
import { namesSay } from "../facts/workplace";
import { visaMark } from "../facts/visa";

// A board is written whole, under a lock: read its parts, change its jobs, write them again.
export const PACK_JOBS = 128;
export const MAP_DOCS = 4_096;
// A job its employer still lists is shown whatever its age: ten years only keeps out wrong dates.
export const SHOWN_FOR_MS = 3_650 * DAY_MS;
// A day past SHOWN_FOR_MS, so every page has dropped a job before it leaves the store.
export const OLD_AFTER_MS = SHOWN_FOR_MS + DAY_MS;
export const HOT_HYBRID = 8192;
export const HOT_ONSITE = 1 << 27;
const HYBRID = /(?:^|[^\p{L}\p{N}])hybrid(?:$|[^\p{L}\p{N}])/iu;
export const saysHybrid = (location: string) => HYBRID.test(location);

// flags | family << 14 | level << 19 | min_years << 22 | on-site << 27 | visa << 28.
export const FACTS_SHIFT = { family: 14, level: 19, minYears: 22, visa: 28 } as const;
export const hotFacts = (job: PackJob): number =>
  (job.flags & 8191) |
  HOT_WORKPLACE[namesSay(job) ?? "remote"] |
  (job.family << FACTS_SHIFT.family) |
  (job.level << FACTS_SHIFT.level) |
  (Math.min(job.minYears, 31) << FACTS_SHIFT.minYears) |
  (visaMark({
    title: job.title,
    occupation: unpackOccupation(job.occ),
    places: job.places,
    internship: employmentTypeOf(job.flags) === "internship",
    facts: job.facts,
  }) <<
    FACTS_SHIFT.visa);
const HOT_WORKPLACE = { remote: 0, hybrid: HOT_HYBRID, onsite: HOT_ONSITE } as const;

export type PackJob = {
  id: number;
  ext: string;
  title: string;
  tid: number;
  dedupe: number;
  posted: number;
  seen: number;
  valid: number;
  grp: number;
  hash: number;
  occ: number;
  level: number;
  family: number;
  minYears: number;
  flags: number;
  missed: number;
  location: string;
  places: string;
  oplaces: string;
  company: string;
  url: string;
  facts: string;
  pay: string;
  opening: string;
  skills: number[];
  city: number;
  code: Uint8Array | null;
  search: string;
};

// Not dedupe, hash or the id: the hot arrays hold them, as Brotli can't shrink them.
const NUMBERS = [
  "posted",
  "seen",
  "valid",
  "grp",
  "occ",
  "level",
  "family",
  "minYears",
  "flags",
  "missed",
  "city",
] as const;
const TEXTS = [
  "ext",
  "title",
  "location",
  "places",
  "oplaces",
  "company",
  "url",
  "facts",
  "pay",
  "opening",
] as const;

// v1: times as the change from the job before, codes once. v0: times as they are, codes in base64.
export type Cold = {
  v: 0 | 1;
  skills: string[];
  codes?: string[];
  ci?: number[];
  code?: string[];
} & Record<(typeof NUMBERS)[number], number[]> &
  Record<(typeof TEXTS)[number], string[]>;
const DELTAS = ["posted", "seen", "valid"] as const;
const BROTLI = 1;
const PLAIN = 0;

// Quality 11 takes two and a half times as long for 1.4% less; 9 is 16% bigger.
const COLD_QUALITY = 10;
export async function encodeCold(jobs: readonly PackJob[]): Promise<Buffer> {
  const packed = await brotliAside(JSON.stringify(coldOf(jobs)), COLD_QUALITY, true);
  return Buffer.concat([Buffer.of(BROTLI), packed]);
}

export function coldOf(jobs: readonly PackJob[]): Cold {
  const cold = { v: 1 } as Cold;
  for (const key of NUMBERS) cold[key] = jobs.map((job) => job[key]);
  for (const key of DELTAS)
    cold[key] = cold[key].map((value, i, list) => (i === 0 ? value : value - list[i - 1]!));
  for (const key of TEXTS) cold[key] = jobs.map((job) => job[key]);
  for (const key of ["pay", "opening"] as const)
    if (cold[key].every((text) => !text)) delete (cold as Partial<Cold>)[key];
  cold.skills = jobs.map((job) => job.skills.join(" "));
  const codes = new Map<string, number>();
  cold.ci = jobs.map((job) => {
    if (!job.code || job.code.length === 0) return 0;
    const code = Buffer.from(job.code).toString("base64");
    if (!codes.has(code)) codes.set(code, codes.size + 1);
    return codes.get(code)!;
  });
  cold.codes = [...codes.keys()];
  return cold;
}

export type HotKeys = {
  ids: readonly number[];
  dedupes: readonly number[];
  hashes: readonly number[];
};
export function decodeCold(bytes: Uint8Array, hot: HotKeys): PackJob[] {
  const body = bytes.subarray(1);
  const cold = JSON.parse(
    (bytes[0] === PLAIN ? Buffer.from(body) : brotliDecompressSync(body)).toString("utf8"),
  ) as Cold;
  return jobsOfCold(cold, hot);
}

// Changes cold's times in place.
export function jobsOfCold(cold: Cold, hot: HotKeys): PackJob[] {
  if (cold.v === 1)
    for (const key of DELTAS)
      for (let i = 1; i < cold[key].length; i++) cold[key][i]! += cold[key][i - 1]!;
  return hot.ids.map((id, i) => {
    const job = { id, dedupe: hot.dedupes[i]!, hash: hot.hashes[i]! } as PackJob;
    for (const key of NUMBERS) job[key] = cold[key][i]!;
    for (const key of TEXTS) job[key] = cold[key]?.[i] ?? "";
    job.skills = cold.skills[i] ? cold.skills[i]!.split(" ").map(Number) : [];
    job.tid = titleId(titleVectorKey(job.title));
    const code =
      cold.v === 1 ? (cold.ci?.[i] ? cold.codes?.[cold.ci[i]! - 1] : "") : cold.code?.[i];
    job.code = code ? new Uint8Array(Buffer.from(code, "base64")) : null;
    job.search = "";
    return job;
  });
}

export { boardOfId } from "./codes";

export type PackRow = typeof jobPacks.$inferInsert;

function packBoard(board: number, jobs: readonly PackJob[]) {
  const sorted = [...jobs].sort((a, b) => a.id - b.id);
  const copyCities = new Map<number, number[]>();
  for (const job of sorted)
    if ((job.flags & FLAG.copy) !== 0 && job.city > 0)
      copyCities.set(job.grp, [...(copyCities.get(job.grp) ?? []), job.city]);
  const parts: { hot: Omit<PackRow, "cold">; jobs: PackJob[] }[] = [];
  for (let at = 0; at < sorted.length; at += PACK_JOBS) {
    const ranged = sorted.slice(at, at + PACK_JOBS);
    const isLead = (job: PackJob) => (job.flags & FLAG.lead) !== 0;
    const part = [...ranged.filter(isLead), ...ranged.filter((job) => !isLead(job))];
    const hot = {
      board,
      part: at / PACK_JOBS,
      lo: ranged[0]!.id,
      n: part.length,
      leads: part.filter(isLead).length,
      sig: randomInt(-(2 ** 31), 2 ** 31 - 1),
      dirty: false,
      ids: part.map((job) => job.id),
      dedupes: part.map((job) => job.dedupe),
      hashes: part.map((job) => job.hash),
      posted: part.map((job) => Math.min(job.posted, job.seen)),
      facts: part.map(hotFacts),
      occ: part.map((job) => job.occ),
      city: part.map((job) => job.city),
      places: part.map((job) => job.oplaces || job.places),
      skills: part.map((job) => job.skills.join(" ")),
      company: part.map((job) => job.company),
      location: part.map((job) => (job.city === 0 || saysHybrid(job.location) ? job.location : "")),
      search: part.map((job) => job.search),
      copyCities: part.map((job) =>
        (job.flags & FLAG.hasCopies) !== 0 ? (copyCities.get(job.grp) ?? []).join(" ") : "",
      ),
      titleIds: [
        ...new Set(part.flatMap((job) => (!job.code || job.code.length === 0 ? [job.tid] : []))),
      ],
      expires:
        Math.min(...part.map((job) => (job.valid > 0 ? job.valid : 2 ** 31 - 1))) % (2 ** 31 - 1),
      missed: part.filter((job) => job.missed > 0).length,
      uncoded: part.filter((job) => !job.code || job.code.length === 0).length,
      urlHashes: [...new Set(part.flatMap((job) => (job.url ? [hash32(job.url)] : [])))],
    };
    parts.push({ hot, jobs: part });
  }
  return parts;
}

// postgres.js hands back an array of rows, PGlite an object holding them.
const rowsOf = <T>(result: unknown): T[] =>
  (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[];

const partCache = new Map<string, PackJob[]>();
const PART_CACHE = 400;

export type PartKey = { board: number; part: number; sig: number };
const partName = (key: PartKey) => `${key.board}:${key.part}:${key.sig}`;

// Shared: copy a job before changing it. A part left out would delete its jobs, so it throws.
export async function partJobs(db: Db | Tx, keys: readonly PartKey[]): Promise<PackJob[]> {
  const slot = (part: { board: number; part: number }) => `${part.board}:${part.part}`;
  const found = new Map<string, PackJob[]>();
  for (const key of keys) {
    const jobs = partCache.get(partName(key));
    if (jobs) found.set(slot(key), jobs);
  }
  const missing = keys.filter((key) => !found.has(slot(key)));
  for (let i = 0; i < missing.length; i += 200) {
    const slice = missing.slice(i, i + 200);
    const rows = noteRead(
      await db
        .select({
          board: jobPacks.board,
          part: jobPacks.part,
          sig: jobPacks.sig,
          ids: jobPacks.ids,
          dedupes: jobPacks.dedupes,
          hashes: jobPacks.hashes,
          cold: jobPacks.cold,
        })
        .from(jobPacks)
        .where(
          sql`(${jobPacks.board}, ${jobPacks.part}) in (select * from unnest(${`{${slice
            .map((key) => key.board)
            .join(
              ",",
            )}}`}::integer[], ${`{${slice.map((key) => key.part).join(",")}}`}::smallint[]))`,
        ),
    );
    for (const row of rows) {
      const jobs = decodeCold(row.cold, row);
      found.set(slot(row), jobs);
      if (partCache.size >= PART_CACHE) partCache.delete(partCache.keys().next().value!);
      partCache.set(partName(row), jobs);
    }
  }
  return keys.flatMap((key) => {
    const jobs = found.get(slot(key));
    if (!jobs) throw new Error(`Part ${slot(key)} of the job store is missing.`);
    return jobs;
  });
}

export async function boardHashes(db: Db | Tx, board: number): Promise<Map<number, number>> {
  const parts = noteRead(
    await db
      .select({ ids: jobPacks.ids, hashes: jobPacks.hashes })
      .from(jobPacks)
      .where(eq(jobPacks.board, board)),
  );
  const out = new Map<number, number>();
  for (const { ids, hashes } of parts) ids.forEach((id, i) => out.set(id, hashes[i]!));
  return out;
}

export async function boardJobs(
  db: Db | Tx,
  boards: readonly number[],
): Promise<Map<number, PackJob[]>> {
  const out = new Map<number, PackJob[]>(boards.map((board) => [board, []]));
  if (boards.length === 0) return out;
  const keys = await db
    .select({ board: jobPacks.board, part: jobPacks.part, sig: jobPacks.sig })
    .from(jobPacks)
    .where(inArray(jobPacks.board, [...new Set(boards)]));
  for (const job of await partJobs(db, keys)) out.get(boardOfId(job.id))!.push(job);
  return out;
}

export async function jobsByIds(db: Db | Tx, ids: readonly number[]): Promise<PackJob[]> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];
  if (jobFilesOn()) return (await import("@/features/jobs/lib/files/read")).fileJobsByIds(unique);
  const keys = rowsOf<PartKey>(
    await db.execute(sql`
      select distinct p.board, p.part, p.sig from (
        select distinct on (q.id) p.board, p.part, p.sig
        from unnest(${`{${unique.join(",")}}`}::bigint[]) as q(id)
        join ${jobPacks} p on p.board = ${sql.raw(BOARD_OF_ID_SQL("q.id"))} and p.lo <= q.id
        order by q.id, p.lo desc) p`),
  ).map((key) => ({ board: Number(key.board), part: Number(key.part), sig: Number(key.sig) }));
  const wanted = new Set(unique);
  return (await partJobs(db, keys)).filter((job) => wanted.has(job.id));
}

export async function jobIdsByUrl(db: Db | Tx, url: string): Promise<number[]> {
  if (!url) return [];
  if (jobFilesOn()) {
    const { fileJobsByIds, jobFiles } = await import("@/features/jobs/lib/files/read");
    const { scan } = await jobFiles();
    const hash = hash32(url);
    const ids: number[] = [];
    for (let i = 0; i < scan.n && ids.length < 20; i++)
      if (scan.urlHash[i] === hash) ids.push(scan.id[i]!);
    const jobs = await fileJobsByIds(ids);
    return jobs.every((job) => job.url === "")
      ? ids
      : jobs.filter((job) => job.url === url).map((job) => job.id);
  }
  const keys = rowsOf<PartKey>(
    await db.execute(
      sql`select board, part, sig from ${jobPacks} where ${hash32(url)}::int = any(url_hashes) limit 20`,
    ),
  ).map((key) => ({ board: Number(key.board), part: Number(key.part), sig: Number(key.sig) }));
  return (await partJobs(db, keys)).filter((job) => job.url === url).map((job) => job.id);
}

// hashtext('job_packs'): the advisory locks' first key, apart from any other lock.
const LOCK_SPACE = 1_869_181_557;

// Locks go in board order, so two writes never deadlock; parts are read after, so none is lost.
export async function lockBoards(tx: Tx, boards: readonly number[]): Promise<void> {
  const sorted = [...new Set(boards)].sort((a, b) => a - b);
  if (sorted.length === 0) return;
  await tx.execute(
    sql`select pg_advisory_xact_lock(${LOCK_SPACE}::int, b) from unnest(${`{${sorted.join(",")}}`}::int[]) b order by b`,
  );
}

const PACK_AT_ONCE = 64;

export async function writeBoards(
  tx: Tx,
  boards: ReadonlyMap<number, readonly PackJob[]>,
): Promise<number> {
  if (boards.size === 0) return 0;
  const parts = [...boards].flatMap(([board, jobs]) => packBoard(board, jobs));
  const rows: PackRow[] = [];
  for (let i = 0; i < parts.length; i += PACK_AT_ONCE)
    rows.push(
      ...(await Promise.all(
        parts
          .slice(i, i + PACK_AT_ONCE)
          .map(async ({ hot, jobs }) => ({ ...hot, cold: await encodeCold(jobs) })),
      )),
    );
  await tx.delete(jobPacks).where(inArray(jobPacks.board, [...boards.keys()]));
  for (let i = 0; i < rows.length; i += 50) await tx.insert(jobPacks).values(rows.slice(i, i + 50));
  return rows.length;
}

export async function putPosts(
  tx: Tx,
  posts: readonly { id: number; br: Uint8Array }[],
): Promise<void> {
  const kept = posts.filter((post) => post.br.length > 0);
  for (let i = 0; i < kept.length; i += 200)
    await tx
      .insert(jobPosts)
      .values(kept.slice(i, i + 200).map((post) => ({ id: post.id, br: Buffer.from(post.br) })))
      .onConflictDoUpdate({ target: jobPosts.id, set: { br: sql`excluded.br`, text: "" } });
}

export async function dropPosts(tx: Tx, ids: readonly number[]): Promise<void> {
  for (let i = 0; i < ids.length; i += 1_000)
    await tx.delete(jobPosts).where(inArray(jobPosts.id, ids.slice(i, i + 1_000)));
}

// Built inside the database, so nothing is read out, and copied over in one transaction.
export async function buildWords(db: Db, now: number): Promise<number> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local statement_timeout = '180s'`);
    const [row] = rowsOf<{ n: number }>(
      await tx.execute(
        sql`select public.build_job_words(${toMinutes(now - SHOWN_FOR_MS)}::int) as n`,
      ),
    );
    return Number(row?.n ?? 0);
  });
}

export function readDocs(bytes: Uint8Array): number[] {
  const out: number[] = [];
  let last = -1;
  for (let i = 0; i < bytes.length;) {
    let value = 0;
    let shift = 0;
    for (;;) {
      const byte = bytes[i++]!;
      value += (byte & 127) * 2 ** shift;
      if (byte < 128) break;
      shift += 7;
    }
    last += value + 1;
    out.push(last);
  }
  return out;
}

// 8-byte big-endian ids, number k*MAP_DOCS first.
export function readIds(bytes: Uint8Array): number[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Array.from({ length: bytes.byteLength / 8 }, (_, i) =>
    Number(view.getBigInt64(i * 8, false)),
  );
}

function intersect(a: readonly number[], b: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i]! < b[j]!) i++;
    else if (a[i]! > b[j]!) j++;
    else {
      out.push(a[i]!);
      i++;
      j++;
    }
  }
  return out;
}

// C collation compares bytes, and no code point is above this one.
const LAST = String.fromCodePoint(0x10ffff);

export async function searchDocs(
  db: Db,
  words: readonly string[],
  remote: boolean,
  page: { limit: number; offset: number },
): Promise<{ ids: number[]; total: number }> {
  if (jobFilesOn()) return fileSearchDocs(words, remote, page);
  let docs: number[] | null = null;
  for (const word of words) {
    const rows = rowsOf<{ docs: Uint8Array }>(
      await db.execute(
        sql`select docs from public.job_words where word >= ${word} and word < ${word + LAST}`,
      ),
    );
    const found = [...new Set(rows.flatMap((row) => readDocs(row.docs)))].sort((a, b) => a - b);
    docs = docs === null ? found : intersect(docs, found);
    if (docs.length === 0) return { ids: [], total: 0 };
  }
  if (remote) {
    const [row] = rowsOf<{ docs: Uint8Array }>(
      await db.execute(sql`select docs from public.job_words where word = '#r'`),
    );
    const list = row ? readDocs(row.docs) : [];
    docs = docs === null ? list : intersect(docs, list);
  }
  let total: number;
  let pageDocs: number[];
  if (docs === null) {
    const [row] = rowsOf<{ docs: Uint8Array }>(
      await db.execute(sql`select docs from public.job_words where word = '#n'`),
    );
    total = row ? new DataView(row.docs.buffer, row.docs.byteOffset, 4).getInt32(0, false) : 0;
    pageDocs = Array.from(
      { length: Math.max(0, Math.min(page.limit, total - page.offset)) },
      (_, i) => page.offset + i,
    );
  } else {
    total = docs.length;
    pageDocs = docs.slice(page.offset, page.offset + page.limit);
  }
  if (pageDocs.length === 0) return { ids: [], total };
  const chunks = [...new Set(pageDocs.map((doc) => Math.floor(doc / MAP_DOCS)))];
  const maps = new Map(
    rowsOf<{ word: string; docs: Uint8Array }>(
      await db.execute(
        sql`select word, docs from public.job_words where word in (${sql.join(
          chunks.map((k) => sql`${`#m${k}`}`),
          sql`, `,
        )})`,
      ),
    ).map((row) => [row.word, readIds(row.docs)]),
  );
  const ids = pageDocs.flatMap((doc) => {
    const id = maps.get(`#m${Math.floor(doc / MAP_DOCS)}`)?.[doc % MAP_DOCS];
    return id === undefined ? [] : [id];
  });
  return { ids, total };
}

async function fileSearchDocs(
  words: readonly string[],
  remote: boolean,
  page: { limit: number; offset: number },
): Promise<{ ids: number[]; total: number }> {
  const { jobRun, postingsFor, specialDocs } = await import("@/features/jobs/lib/files/read");
  const run = await jobRun();
  let docs: number[] | null = null;
  for (const word of words) {
    const lists = await postingsFor(run, word);
    const found = [...new Set(lists.flatMap((list) => readDocs(list)))].sort((a, b) => a - b);
    docs = docs === null ? found : intersect(docs, found);
    if (docs.length === 0) return { ids: [], total: 0 };
  }
  if (remote) {
    const bytes = await specialDocs(run, "_r");
    const list = bytes ? readDocs(bytes) : [];
    docs = docs === null ? list : intersect(docs, list);
  }
  let total: number;
  let pageDocs: number[];
  if (docs === null) {
    total = run.meta.docs;
    pageDocs = Array.from(
      { length: Math.max(0, Math.min(page.limit, total - page.offset)) },
      (_, i) => page.offset + i,
    );
  } else {
    total = docs.length;
    pageDocs = docs.slice(page.offset, page.offset + page.limit);
  }
  if (pageDocs.length === 0) return { ids: [], total };
  const chunks = [...new Set(pageDocs.map((doc) => Math.floor(doc / MAP_DOCS)))];
  const maps = new Map(
    await Promise.all(
      chunks.map(async (k) => {
        const bytes = await specialDocs(run, `_m${k}`);
        return [k, bytes ? readIds(bytes) : []] as const;
      }),
    ),
  );
  const ids = pageDocs.flatMap((doc) => {
    const id = maps.get(Math.floor(doc / MAP_DOCS))?.[doc % MAP_DOCS];
    return id === undefined ? [] : [id];
  });
  return { ids, total };
}
