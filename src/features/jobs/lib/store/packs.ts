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

// The job store (docs/database.md, job_packs; it replaced listings on 2026-12-18): a board's jobs in parts of up to
// PACK_JOBS by id, each part one row. Hot arrays hold what SQL reads (packed_jobs unnests them, named as listings'
// columns were) and cold holds every job's fields as Brotli'd columnar JSON. A board is written whole: read its
// parts, change its jobs, write its parts again (writeBoards), under a lock on the board.
export const PACK_JOBS = 128;
// Search numbers per "#m<k>" row of ids.
export const MAP_DOCS = 4_096;
// How old a shown job may be. A job its employer still lists is shown whatever its age (owner, 2026-12-22): ten years
// only keeps out wrong dates. A closed job is deleted, and feeds that can't say a job closed have their own limit
// (store.ts feedMaxAgeMs).
export const SHOWN_FOR_MS = 3_650 * DAY_MS;
// A job this old is shown to nobody (shownConditions), so it leaves the store and the job files.
// A day past SHOWN_FOR_MS, so every page has dropped it before it goes.
export const OLD_AFTER_MS = SHOWN_FOR_MS + DAY_MS;
// Hot only: the location or the title says hybrid (bit 13 is free in codes.ts FLAG), or that the work is on-site. A job
// with neither, and not remote, says nothing of it.
export const HOT_HYBRID = 8192;
export const HOT_ONSITE = 1 << 27;
const HYBRID = /(?:^|[^\p{L}\p{N}])hybrid(?:$|[^\p{L}\p{N}])/iu;
export const saysHybrid = (location: string) => HYBRID.test(location);

// A job's flags (14 bits, with HOT_HYBRID), family, level and least years in one hot int, so a scan unnests one array
// for them (packed_jobs takes them apart again): flags | family << 14 | level << 19 | min_years << 22 | on-site << 27 |
// visa << 28 (visa.ts VISA_MARK).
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

// One job as its part keeps it: the fields listings had, with the title as written in place of its key.
export type PackJob = {
  id: number;
  ext: string;
  title: string;
  // Its title's key (titles.id): not kept in cold, worked out again from the text.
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
  // The pay range (pay.ts encodePay), "" for none; parts written before it have none.
  pay: string;
  // Its post's first lines (paywall.ts keptOpening), "" for none; parts written before 2026-12-22 have none.
  opening: string;
  skills: number[];
  city: number;
  // Its title's 64-byte vector code (titles.code), kept here so titles can let go of a packed job's title; null
  // while the title waits for one.
  code: Uint8Array | null;
  // Its search words (hot only; settle.ts writes them with every write of the board, "" when never searched).
  search: string;
};

// Not dedupe, hash or the id: the hot arrays hold them (8 + 4 + 5 bytes a job that Brotli can't shrink).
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

// v1 (the app): times as the change from the job before, codes each once (codes, ci: a job's place there plus 1, 0 for
// none). v0 (the migration that made the packs): times as they are, each job's code in base64 ("" for none).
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

// A part's cold bytes, in the jobs' id order (the hot ids', so decodeCold pairs them up).
// 11, Brotli's best, takes two and a half times as long for 1.4% less; 9 is 16% bigger (2026-12-22).
const COLD_QUALITY = 10;
export async function encodeCold(jobs: readonly PackJob[]): Promise<Buffer> {
  const packed = await brotliAside(JSON.stringify(coldOf(jobs)), COLD_QUALITY, true);
  return Buffer.concat([Buffer.of(BROTLI), packed]);
}

// The columnar object encodeCold compresses; the job files' cards hold it too (src/features/jobs/lib/files).
export function coldOf(jobs: readonly PackJob[]): Cold {
  const cold = { v: 1 } as Cold;
  for (const key of NUMBERS) cold[key] = jobs.map((job) => job[key]);
  for (const key of DELTAS)
    cold[key] = cold[key].map((value, i, list) => (i === 0 ? value : value - list[i - 1]!));
  for (const key of TEXTS) cold[key] = jobs.map((job) => job[key]);
  // Most parts have no pay at all, and some no first lines: left out, they read back as "".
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

// The hot arrays' ids, dedupe keys and hashes go with it (the migration's v0 bytes hold them too; hot wins).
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

// The jobs of a columnar object (coldOf), paired with the hot keys in the same order. Changes cold's times in place.
export function jobsOfCold(cold: Cold, hot: HotKeys): PackJob[] {
  if (cold.v === 1)
    for (const key of DELTAS)
      for (let i = 1; i < cold[key].length; i++) cold[key][i]! += cold[key][i - 1]!;
  return hot.ids.map((id, i) => {
    const job = { id, dedupe: hot.dedupes[i]!, hash: hot.hashes[i]! } as PackJob;
    for (const key of NUMBERS) job[key] = cold[key][i]!;
    // Parts written before a text field was added have none.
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

// A board's jobs as its parts: by id, PACK_JOBS a part; hot arrays and the jobs cold is made from in the same order.
function packBoard(board: number, jobs: readonly PackJob[]) {
  const sorted = [...jobs].sort((a, b) => a.id - b.id);
  const copyCities = new Map<number, number[]>();
  for (const job of sorted)
    if ((job.flags & FLAG.copy) !== 0 && job.city > 0)
      copyCities.set(job.grp, [...(copyCities.get(job.grp) ?? []), job.city]);
  const parts: { hot: Omit<PackRow, "cold">; jobs: PackJob[] }[] = [];
  for (let at = 0; at < sorted.length; at += PACK_JOBS) {
    // Leads (openings the build marked) first, so the match scan unnests only them (leads); by id within each.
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
      // The soonest a job here says it closes (0: none says), so the daily tidy reads only parts it may close in.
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

// Decoded parts by board, part and sig (new with every write), so a warm instance reads a part's cold bytes once.
const partCache = new Map<string, PackJob[]>();
const PART_CACHE = 400;

export type PartKey = { board: number; part: number; sig: number };
const partName = (key: PartKey) => `${key.board}:${key.part}:${key.sig}`;

// The jobs of these parts, from the cache or the database. Shared: copy a job before changing it. The cache is only a
// shortcut: a call may ask for more parts than it holds, and a part that is gone throws. A board is written again from
// this answer, so a part left out would delete its jobs (over 400 parts, until 2026-12-22).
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

// The content hash of every job a board holds, by id: two columns, no cold bytes, so a register's 460,000 are one read.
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

// Every job of these boards, by board.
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

// The jobs with these ids: each in its board's part with the greatest first id at or below it.
export async function jobsByIds(db: Db | Tx, ids: readonly number[]): Promise<PackJob[]> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];
  // The job files (src/features/jobs/lib/files), when the app reads from them; imported here so ingest never loads them.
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

// The jobs that keep this link as their own (url_hashes), by id.
export async function jobIdsByUrl(db: Db | Tx, url: string): Promise<number[]> {
  if (!url) return [];
  if (jobFilesOn()) {
    const { fileJobsByIds, jobFiles } = await import("@/features/jobs/lib/files/read");
    const { scan } = await jobFiles();
    const hash = hash32(url);
    const ids: number[] = [];
    for (let i = 0; i < scan.n && ids.length < 20; i++)
      if (scan.urlHash[i] === hash) ids.push(scan.id[i]!);
    // Checked against the private links when this server can read them; else the 32-bit hash alone.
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

// Boards are written one transaction at a time each: a write takes its boards' locks (in board order, so two writes
// never wait on each other) and reads their parts after, so no write is lost to another.
export async function lockBoards(tx: Tx, boards: readonly number[]): Promise<void> {
  const sorted = [...new Set(boards)].sort((a, b) => a - b);
  if (sorted.length === 0) return;
  await tx.execute(
    sql`select pg_advisory_xact_lock(${LOCK_SPACE}::int, b) from unnest(${`{${sorted.join(",")}}`}::int[]) b order by b`,
  );
}

// Parts compressed at once: each holds its text in memory until it is done.
const PACK_AT_ONCE = 64;

// These boards' parts replaced by their jobs now (none: the board's parts go).
export async function writeBoards(
  tx: Tx,
  boards: ReadonlyMap<number, readonly PackJob[]>,
): Promise<number> {
  if (boards.size === 0) return 0;
  const parts = [...boards].flatMap(([board, jobs]) => packBoard(board, jobs));
  // Compressed on every core, and all of it before the old parts go.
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

// Feed posts by job id: written with their jobs, gone with them.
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

// The search postings, built in the database from packed_jobs (build_job_words, nothing is read out): the openings
// a search shows, numbered newest first; built in job_words_next and copied over in one transaction.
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

// Ids from a "#m<k>" row: 8-byte big-endian, number k*MAP_DOCS first.
export function readIds(bytes: Uint8Array): number[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Array.from({ length: bytes.byteLength / 8 }, (_, i) =>
    Number(view.getBigInt64(i * 8, false)),
  );
}

// Sorted numbers in both lists.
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

// A word stays under every word it starts (C collation compares bytes, and no code point is above this one).
const LAST = String.fromCodePoint(0x10ffff);

// One page of the newest openings whose words start with every query word (as listings_words_idx answered it), from
// the postings: their ids newest first, and how many there are.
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

// searchDocs over the job files' word postings (src/features/jobs/lib/files): the same answer from the same postings.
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
