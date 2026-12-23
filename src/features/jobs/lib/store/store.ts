import { and, count, eq, gt, inArray, notInArray, sql, type SQL } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { jobBoards, jobPacks, jobPosts, packedJobs, skills, titles } from "@/db/schema";
import { log } from "@/lib/log";
import { DAY_MS } from "@/lib/time";
import {
  boardRange,
  MAX_BOARD_ID,
  levelCode,
  listingId,
  packOccupation,
  readFlags,
  REBUILD_FLAGS,
  toMinutes,
} from "./codes";
import { kindCode } from "@/features/board/lib/kinds";
import { noteNewPosts, pruneHistory, type NewPost } from "./history";
import { noteBytes } from "./egress";
import { jobCity } from "../facts/job-city";
import {
  boilerplateLines,
  contentHash,
  JOB_LIMITS,
  normalizeJob,
  type NormalizedJob,
} from "../read/normalize";
import {
  boardHashes,
  boardJobs,
  boardOfId,
  dropPosts,
  SHOWN_FOR_MS,
  lockBoards,
  OLD_AFTER_MS,
  partJobs,
  putPosts,
  writeBoards,
  type PackJob,
} from "./packs";
import type { RawJob } from "../read/parsers";
import { packPost } from "./post-bytes";
import { rowsOf } from "../read/records";
import { labelsNow } from "./labels";
import { settleBoard, settleContext } from "./settle";
import { SOURCE_INFO } from "../read/sources";
import { jobTitleSeen, titleId } from "../match/title-vectors";
import {
  BOARD_SOURCES,
  FEED_SOURCES,
  REGISTER_SOURCES,
  type BoardSeed,
  type JobSourceId,
} from "../types";

// The daily workflow's own job database (JOB_DB_DIR, set only when the repository variable JOB_DB_IN_CI is 1;
// docs/job-files.md): the jobs no longer count against Supabase's 500 MB, so the caps are sized for the owner's 2.5
// million jobs worldwide (2026-12-22). The limit there is R2's: the job database's 2 archives plus 2 runs of job
// files under the 5 GB bucket guard (sink.ts R2_MAX_BYTES).
const IN_CI_JOB_DB = Boolean(process.env.JOB_DB_DIR?.trim());

const CI_JOB_DB_LIMITS = {
  perBoard: 20_000,
  perOtherBoard: 20_000,
  maxRows: 3_000_000,
  // A Workday list entry adds a job (title, place, date, link) before its post is read; the post fills it in on a
  // later run (WORKDAY_LIMITS.postsPerRead) or live when someone opens the job (full-post.ts).
  listOnlyRows: true,
  // The worldwide round's sources and boards (JazzHR, Zoho, the registers, the new Workday sites): CI only, so the
  // Supabase path keeps today's boards and its 175 MB guard.
  worldwide: true,
  // 1.3M jobs were 599 MB after a vacuum (2026-12-21), so 2.5M are about 1,150 MB; the rest is a day's rewrites.
  maxDatabaseBytes: 1_500 * 1024 * 1024,
} as const;

export const STORE_LIMITS = {
  perBoard: 1_000,
  // Other company boards keep fewer, so startup jobs are most of the list (owner decision 2026-12-10: 200; raised to
  // 1,000 on 2026-12-18 with the packed store, when the owner asked for 500K jobs in 200 MB).
  perOtherBoard: 1_000,
  missedRunsToClose: 2,
  notFoundToClose: 2,
  feedMaxAgeMs: 30 * DAY_MS,
  // 2026-12-18: the owner wants 500K jobs with the whole database under 200 MB. A job costs about 250 bytes in the
  // packed store (job_packs, job_words, job_posts and a share of titles); the guard below
  // holds the real limit.
  maxRows: 550_000,
  // The guard (jobRoom): a run adds jobs only while the whole database stays under this, of Supabase Free's 500 MB:
  // 175 MB keeps 25 MB of the owner's 200 MB free for everything else to grow.
  maxDatabaseBytes: 175 * 1024 * 1024,
  // The least a job is counted at when the tables are too small to measure it.
  minJobBytes: 250,
  writeChunk: 200,
  // A register (JobTech, MPSV) is one board holding a whole country's list; Russia's has about 460,000 jobs.
  perRegister: 600_000,
  listOnlyRows: false,
  worldwide: false,
  ...(IN_CI_JOB_DB ? CI_JOB_DB_LIMITS : {}),
};

const SOURCE_PRIORITY: Record<JobSourceId, number> = {
  greenhouse: 0,
  lever: 0,
  ashby: 0,
  workable: 0,
  recruitee: 0,
  personio: 0,
  workday: 0,
  gem: 0,
  pinpoint: 0,
  jobvite: 0,
  teamtailor: 0,
  homerun: 0,
  jazzhr: 0,
  zoho: 0,
  jobscore: 0,
  levereu: 0,
  successfactors: 0,
  phenom: 0,
  hrmos: 0,
  manatal: 0,
  hirehive: 0,
  softgarden: 0,
  pageup: 0,
  easycruit: 0,
  talentsoft: 0,
  himalayas: 1,
  jobicy: 1,
  remoteok: 2,
  usajobs: 0,
  // Registers repeat posts employers also put on their own boards (Teamtailor, Varbi): the board's copy wins.
  jobtech: 1,
  mpsv: 1,
  teachingvacancies: 1,
  seasonaljobs: 1,
  taiwanjobs: 1,
  nhsjobs: 1,
  trudvsem: 1,
  google: 0,
};

export const FEED_TOKEN = "feed";
const RUSSIAN_REGIONS = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, "0"));
// A feed's or register's boards: one, but one a region for Russia's register, whose 460,000 jobs are too many to
// write, parse and merge as one list. Its regions are read and saved together, so the first one's dates are all's.
export const feedTokens = (source: JobSourceId): readonly string[] =>
  source === "trudvsem" ? RUSSIAN_REGIONS : [FEED_TOKEN];

export type SaveStats = {
  added: number;
  updated: number;
  seen: number;
  duplicates: number;
  closed: number;
  // New jobs left out because the run's room (jobRoom) was used up; a later run adds them once jobs close.
  skipped: number;
};

// How many more jobs one run may add: up to STORE_LIMITS.maxRows, and only as many as fit under maxDatabaseBytes at
// what a job costs now (the job tables with their indexes and free space, per job). Each add
// takes one, each close gives one back, so the jobs never grow past it mid-run. 0 once the database is full.
export type JobRoom = { left: number; cap: number };

export type RoomFacts = { rows: number; databaseBytes: number; jobTablesBytes: number };

export function roomFor({ rows, databaseBytes, jobTablesBytes }: RoomFacts): JobRoom {
  const perJob = Math.max(STORE_LIMITS.minJobBytes, rows > 0 ? jobTablesBytes / rows : 0);
  const spare = STORE_LIMITS.maxDatabaseBytes - databaseBytes;
  const fits = spare > 0 ? Math.floor(spare / perJob) : 0;
  // Never below today's jobs (a full database keeps them, it just stops growing) unless they pass maxRows.
  const cap = Math.min(STORE_LIMITS.maxRows, rows + fits);
  return { left: Math.max(0, cap - rows), cap };
}

// Every table the jobs fill, with indexes, TOAST and free space.
const JOB_TABLES_BYTES = sql.raw(
  ["job_packs", "job_words", "job_words_next", "job_posts", "titles", "job_history_packs"]
    .map((table) => `pg_total_relation_size('public.${table}'::regclass)`)
    .join(" + "),
);

export async function jobRoom(db: Db): Promise<JobRoom> {
  const [row] = rowsOf<{ rows: number; db: number; jobs: number }>(
    await db.execute(sql`
      select (select coalesce(sum(n), 0) from ${jobPacks})::int as rows,
        pg_database_size(current_database())::float8 as db,
        (${JOB_TABLES_BYTES})::float8 as jobs`),
  );
  return roomFor({
    rows: Number(row?.rows ?? 0),
    databaseBytes: Number(row?.db ?? 0),
    jobTablesBytes: Number(row?.jobs ?? 0),
  });
}

function chunks<T>(items: readonly T[], size: number = STORE_LIMITS.writeChunk): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export type Board = {
  id: number;
  source: JobSourceId;
  token: string;
  company: string;
  urlTemplate: string;
  startup: boolean;
};

const BOARD_COLUMNS = {
  id: jobBoards.id,
  source: jobBoards.source,
  token: jobBoards.token,
  company: jobBoards.company,
  urlTemplate: jobBoards.urlTemplate,
  startup: jobBoards.startup,
};

// The board's row, made when a read comes before the seed list has it.
export async function boardOf(db: Db | Tx, source: JobSourceId, token: string): Promise<Board> {
  const [found] = await db
    .select(BOARD_COLUMNS)
    .from(jobBoards)
    .where(and(eq(jobBoards.source, source), eq(jobBoards.token, token)))
    .limit(1);
  if (found) return found;
  // A number another run takes first fails the id's unique index, and the next free one is tried.
  for (let attempt = 0; attempt < BOARD_ID_TRIES; attempt += 1) {
    const [id] = await freeBoardIds(db, 1);
    if (id === undefined) throw new Error("Every board id is taken.");
    await db.insert(jobBoards).values({ source, token, id }).onConflictDoNothing();
    const [made] = await db
      .select(BOARD_COLUMNS)
      .from(jobBoards)
      .where(and(eq(jobBoards.source, source), eq(jobBoards.token, token)))
      .limit(1);
    if (made) return made;
  }
  throw new Error(`No board id for ${source}/${token}.`);
}

const BOARD_ID_TRIES = 5;
// Board numbers run 1 to MAX_BOARD_ID (65,534, codes.ts), and a job's id carries its board, so a board keeps its number
// for life.

// Numbers no board holds, from the one after the last number given out, wrapping round at the end:
// a dropped board's number isn't given again until the rest have been, since a listing's id (and
// what people saved or dismissed by it) carries its board. The sequence only remembers the last
// number given: boards never draw from it, because an upsert draws for every row it writes, even
// rows that already exist, and the daily sync ran it dry (2026-12-10).
async function freeBoardIds(db: Db | Tx, wanted: number): Promise<number[]> {
  if (wanted === 0) return [];
  const result = await db.execute(sql`
    with seq as (
      select case when is_called then last_value else 0 end as last from public.job_boards_id_seq
    )
    select g.id from generate_series(1, ${MAX_BOARD_ID}) as g(id), seq
    where not exists (select 1 from ${jobBoards} b where b.id = g.id)
    order by (g.id <= seq.last), g.id
    limit ${wanted}`);
  const ids = rowsOf<{ id: number }>(result).map((row) => Number(row.id));
  const last = ids.at(-1);
  if (last !== undefined) await db.execute(sql`select setval('public.job_boards_id_seq', ${last})`);
  return ids;
}

// A Workday id is "{tenant}/{site}{path}", and its board is that site: the listing keeps the path.
export function listingExt(source: JobSourceId, token: string, externalId: string): string {
  if (source !== "workday") return externalId;
  const [host = "", site = ""] = token.split("/");
  const prefix = `${host.split(".")[0]}/${site}`;
  return externalId.startsWith(prefix) ? externalId.slice(prefix.length) : externalId;
}

// The board's links as one pattern, kept once found, so a listing stores its link only when it differs.
function templateOf(board: Board, pairs: readonly { ext: string; url: string }[]): string {
  if (board.urlTemplate) return board.urlTemplate;
  const counts = new Map<string, number>();
  for (const { ext, url } of pairs) {
    if (!ext || !url.includes(ext)) continue;
    const template = url.replaceAll(ext, "{id}");
    counts.set(template, (counts.get(template) ?? 0) + 1);
  }
  let best = "";
  let most = 0;
  for (const [template, n] of counts) {
    if (n > most || (n === most && template < best)) [best, most] = [template, n];
  }
  return best.length <= 2_048 ? best : "";
}

// Ids stay small (ranking sends one weight per id) and never change, since the packs' skills hold them.
export async function skillIds(
  db: Db,
  named: Iterable<string>,
  now: number,
): Promise<Map<string, number>> {
  const read = async (from: Db | Tx) =>
    new Map(
      (
        await from
          .select({ skill: skills.skill, sid: skills.sid })
          .from(skills)
          .where(sql`${skills.sid} is not null`)
      ).map((row) => [row.skill, row.sid!]),
    );
  const ids = await read(db);
  const missing = [...new Set(named)].filter((skill) => !ids.has(skill));
  if (missing.length === 0) return ids;
  return db.transaction(async (tx) => {
    await lockSkills(tx);
    const settled = await read(tx);
    let next = Math.max(0, ...settled.values()) + 1;
    const added = missing
      .filter((skill) => !settled.has(skill))
      .map((skill) => ({ skill, sid: next++, updatedAt: now }));
    for (const part of chunks(added, 1_000)) {
      await tx
        .insert(skills)
        .values(part)
        .onConflictDoUpdate({
          target: skills.skill,
          set: { sid: sql.raw(`excluded.${skills.sid.name}`) },
        });
    }
    for (const { skill, sid } of added) settled.set(skill, sid);
    return settled;
  });
}

// The open duplicate keys, read once a run and kept in memory: an index over them would cost ~25 bytes a job.
export type DedupeKeys = Map<number, { id: number; priority: number }>;

export async function openDedupeKeys(db: Db, keys?: readonly number[]): Promise<DedupeKeys> {
  if (!keys) return allDedupeKeys(db);
  const out: DedupeKeys = new Map();
  const read = async (where: SQL | undefined) => {
    const rows = await db
      .select({ id: packedJobs.id, dedupe: packedJobs.dedupe, source: jobBoards.source })
      .from(packedJobs)
      .innerJoin(jobBoards, eq(jobBoards.id, packedJobs.board))
      .where(where);
    for (const row of rows)
      out.set(row.dedupe, { id: row.id, priority: SOURCE_PRIORITY[row.source] });
  };
  for (const part of chunks(keys, 500)) await read(inArray(packedJobs.dedupe, part));
  return out;
}

// Every open key, packed by the database as 16 bytes a job (its key and id) in base64: about 21 bytes a job sent,
// not the 60 three text columns a row took (at 600K jobs, 13 MB a run instead of 36). The board, and so the
// source's priority, is the id's top bits (codes.ts listingId).
async function allDedupeKeys(db: Db): Promise<DedupeKeys> {
  const sources = new Map(
    (await db.select({ id: jobBoards.id, source: jobBoards.source }).from(jobBoards)).map(
      (board) => [board.id, board.source],
    ),
  );
  const [row] = await db.transaction(async (tx) => {
    await tx.execute(sql`set local statement_timeout = '120s'`);
    return rowsOf<{ packed: string | null }>(
      await tx.execute(
        sql`select encode(string_agg(int8send(d) || int8send(i), ''), 'base64') as packed
          from ${jobPacks} p cross join lateral unnest(p.dedupes, p.ids) as k(d, i)`,
      ),
    );
  });
  const out: DedupeKeys = new Map();
  if (!row?.packed) return out;
  noteBytes(row.packed.length + 11);
  const bytes = Buffer.from(row.packed, "base64");
  for (let at = 0; at + 16 <= bytes.length; at += 16) {
    const id = Number(bytes.readBigInt64BE(at + 8));
    // As the join to the boards did: a job whose board is gone is no one's duplicate.
    const source = sources.get(boardOfId(id));
    if (source)
      out.set(Number(bytes.readBigInt64BE(at)), { id, priority: SOURCE_PRIORITY[source] });
  }
  return out;
}

type Prepared = { id: number; ext: string; job: NonNullable<ReadyJob["done"]> };

// A job's fields from its post; the store adds its id, ext, times seen and missed, and the build its opening's.
type Row = Omit<PackJob, "id" | "ext" | "seen" | "missed" | "oplaces" | "search"> & {
  postBr: Buffer;
};

function rowOf(
  job: Prepared["job"],
  board: Board,
  ext: string,
  template: string,
  sids: ReadonlyMap<string, number>,
  codes: ReadonlyMap<number, Uint8Array | null>,
): Row {
  const tid = titleId(job.titleKey);
  const minYears = job.minYears ?? 0;
  return {
    tid,
    title: job.title,
    code: codes.get(tid) ?? null,
    dedupe: job.dedupeKey,
    posted: toMinutes(job.postedAt),
    valid: job.validThrough === null ? 0 : Math.max(0, toMinutes(job.validThrough)),
    grp: job.groupKey,
    hash: job.contentHash,
    occ: packOccupation(job.occupation),
    family: job.family ? kindCode(job.family) : 0,
    minYears,
    ...labelsNow({
      ext,
      title: job.title,
      level: levelCode(job.seniority),
      flags: readFlags(job),
      minYears,
    }),
    location: job.location,
    places: job.places,
    company: job.company === board.company ? "" : job.company,
    url: template && template.replaceAll("{id}", ext) === job.url ? "" : job.url,
    facts: job.facts,
    pay: job.pay,
    opening: job.opening,
    skills: job.keywords.flatMap((skill) => sids.get(skill) ?? []),
    postBr: job.post ? Buffer.from(job.post, "base64") : packPost(job.description),
    city: jobCity(job.location, job.places),
  };
}

function jobOf(id: number, ext: string, row: Row, seen: number): PackJob {
  const fields: Omit<Row, "postBr"> & { postBr?: Buffer } = { ...row };
  delete fields.postBr;
  return { ...fields, id, ext, seen, missed: 0, oplaces: "", search: "" };
}

export async function syncBoards(
  db: Db,
  seeds: readonly BoardSeed[],
): Promise<{ dropped: number; changed: number }> {
  const rows = [
    ...seeds.map((seed) => ({
      source: seed.ats,
      token: seed.token,
      company: seed.company,
      startup: seed.startup === true,
      yc: seed.yc ?? null,
    })),
    ...[...FEED_SOURCES, ...(STORE_LIMITS.worldwide ? REGISTER_SOURCES : [])].flatMap((source) =>
      feedTokens(source).map((token) => ({ source, token, company: "", startup: false, yc: null })),
    ),
  ];
  const held = new Map(
    (
      await db
        .select({ source: jobBoards.source, token: jobBoards.token, id: jobBoards.id })
        .from(jobBoards)
    ).map((board) => [`${board.source}\t${board.token}`, board.id]),
  );
  const fresh = rows.filter((row) => !held.has(`${row.source}\t${row.token}`));
  const free = await freeBoardIds(db, fresh.length);
  if (free.length < fresh.length) throw new Error("Every board id is taken.");
  fresh.forEach((row, index) => held.set(`${row.source}\t${row.token}`, free[index]!));
  const numbered = rows.map((row) => ({ ...row, id: held.get(`${row.source}\t${row.token}`)! }));
  let changed = 0;
  const touched: number[] = [];
  for (const part of chunks(numbered, 500)) {
    const written = await db
      .insert(jobBoards)
      .values(part)
      .onConflictDoUpdate({
        target: [jobBoards.source, jobBoards.token],
        set: {
          company: sql`excluded.company`,
          startup: sql`excluded.startup`,
          yc: sql`excluded.yc`,
        },
        setWhere: sql`(${jobBoards.company}, ${jobBoards.startup}, ${jobBoards.yc}) is distinct from (excluded.company, excluded.startup, excluded.yc)`,
      })
      .returning({ id: jobBoards.id });
    changed += written.length;
    touched.push(...written.map((board) => board.id));
  }
  // A renamed board's jobs carry its name in their search words: the next index build settles them again.
  if (touched.length > 0)
    await db
      .update(jobPacks)
      .set({ dirty: true })
      .where(and(inArray(jobPacks.board, touched), sql`not ${jobPacks.dirty}`));
  let dropped = 0;
  for (const source of BOARD_SOURCES) {
    const tokens = seeds.filter((seed) => seed.ats === source).map((seed) => seed.token);
    const gone = await db
      .select({ id: jobBoards.id })
      .from(jobBoards)
      .where(
        tokens.length > 0
          ? and(eq(jobBoards.source, source), notInArray(jobBoards.token, tokens))
          : eq(jobBoards.source, source),
      );
    for (const board of gone) {
      dropped += await closeBoard(db, board.id);
      await db.delete(jobBoards).where(eq(jobBoards.id, board.id));
    }
  }
  return { dropped, changed };
}

// How many jobs the store holds, shown or not.
export async function jobRows(db: Db): Promise<number> {
  const [total] = await db
    .select({ n: sql<number>`coalesce(sum(${jobPacks.n}), 0)::int` })
    .from(jobPacks);
  return Number(total?.n ?? 0);
}

// A closed job is deleted at once: saved jobs and applications keep their own snapshot of it.
async function closeBoard(db: Db, board: number): Promise<number> {
  const [low, high] = boardRange(board);
  return db.transaction(async (tx) => {
    await lockBoards(tx, [board]);
    const [held] = await tx
      .select({ n: sql<number>`coalesce(sum(${jobPacks.n}), 0)::int` })
      .from(jobPacks)
      .where(eq(jobPacks.board, board));
    await writeBoards(tx, new Map([[board, []]]));
    await tx.delete(jobPosts).where(sql`${jobPosts.id} between ${low} and ${high}`);
    return Number(held?.n ?? 0);
  });
}

// These jobs closed (any boards): each board's parts written again without them, its jobs settled again.
export async function removeJobs(db: Db, ids: readonly number[], now: number): Promise<number> {
  const byBoard = new Map<number, Set<number>>();
  for (const id of ids) {
    const board = boardOfId(id);
    byBoard.set(board, (byBoard.get(board) ?? new Set()).add(id));
  }
  const boards = [...byBoard.keys()];
  let removed = 0;
  for (let at = 0; at < boards.length; at += REMOVE_BOARDS) {
    const batch = boards.slice(at, at + REMOVE_BOARDS);
    removed += await db.transaction(async (tx) => {
      await tx.execute(sql`set local statement_timeout = '120s'`);
      await lockBoards(tx, batch);
      const held = await boardJobs(tx, batch);
      const kept = new Map<number, PackJob[]>();
      const gone: number[] = [];
      for (const [board, jobs] of held) {
        const drop = byBoard.get(board)!;
        const left = jobs.filter((job) => !drop.has(job.id)).map((job) => ({ ...job }));
        if (left.length === jobs.length) continue;
        for (const job of jobs) if (drop.has(job.id)) gone.push(job.id);
        kept.set(board, left);
      }
      const ctx = await settleContext(tx, [...kept.values()].flat());
      for (const jobs of kept.values()) settleBoard(jobs, ctx, now);
      await writeBoards(tx, kept);
      await dropPosts(tx, gone);
      return gone.length;
    });
  }
  return removed;
}
// Boards written again in one transaction by removeJobs.
const REMOVE_BOARDS = 40;

export type SaveOptions = {
  snapshot: boolean;
  dedupe?: DedupeKeys;
  room?: JobRoom;
  // The read listed only the board's newest jobs (a Workday day read): what it lists is seen or added, and nothing
  // it left out is missed or over the cap. The weekly full read closes jobs as a snapshot does.
  incremental?: boolean;
  // The read listed every job posted between these two times (Himalayas): one we hold from then that it left out has
  // closed.
  within?: readonly [number, number];
  // A merge's buffer (collect.ts applyCollected): the jobs this save added go here, and the merge writes their history
  // once a file. Without it the save writes them itself.
  history?: NewPost[];
};

const isRegister = (source: JobSourceId) =>
  (REGISTER_SOURCES as readonly string[]).includes(source);

// A read job whose fields a collector already worked out (collect.ts), so the merge, one process for every collector's
// jobs, doesn't: reading a post's words is most of what saving it costs.
// post: what is kept of its text, packed (post-bytes.ts), in base64.
export type ReadyJob = RawJob & { done?: NormalizedJob & { post?: string } };

// How many characters of a post are kept: all a feed's readers need, none where the app reads the post live.
export const postChars = (source: JobSourceId) =>
  SOURCE_INFO[source].liveText ? 0 : JOB_LIMITS.feedDescriptionChars;

// A list entry stored without its post has a hash no read can give, so the next read of its board fetches the post.
export const listedOnlyHash = (raw: RawJob): number => (contentHash(raw) ^ 0x5a5a5a5a) | 0;

export async function saveJobs(
  db: Db,
  scope: { source: JobSourceId; board: string },
  raws: readonly ReadyJob[],
  now: number,
  { snapshot, dedupe, room, incremental = false, within, history }: SaveOptions,
): Promise<SaveStats> {
  const stats: SaveStats = {
    added: 0,
    updated: 0,
    seen: 0,
    duplicates: 0,
    closed: 0,
    skipped: 0,
  };
  const board = await boardOf(db, scope.source, scope.board || FEED_TOKEN);
  const byId = new Map<string, ReadyJob>();
  for (const raw of [...raws].sort((a, b) => (b.postedAt ?? now) - (a.postedAt ?? now))) {
    if (raw.title.trim() && !byId.has(raw.externalId)) byId.set(raw.externalId, raw);
  }
  const cap = isRegister(scope.source)
    ? STORE_LIMITS.perRegister
    : board.startup
      ? STORE_LIMITS.perBoard
      : STORE_LIMITS.perOtherBoard;
  const newest = [...byId.values()];
  const batch = newest.slice(0, snapshot ? cap : newest.length);
  // Jobs the board still lists but the cap leaves out: deleted at once, never counted as missed.
  // Counting them rewrote hundreds of rows a board a run, and the daily read timed out (2026-12-11).
  const overCap = (snapshot && !incremental ? newest.slice(cap) : []).map((raw) =>
    listingId(board.id, listingExt(scope.source, board.token, raw.externalId)),
  );
  if (overCap.length > 0)
    log.warn("jobs.over_cap", {
      source: scope.source,
      board: board.token,
      cap,
      leftOut: overCap.length,
    });
  // Himalayas keeps a job up to 60 days, and says when it ends.
  const feedCutoff = now - (scope.source === "himalayas" ? 90 * DAY_MS : STORE_LIMITS.feedMaxAgeMs);
  const fresh = (
    snapshot
      ? batch
      : batch.filter(
          (raw) => (raw.postedAt ?? now) >= feedCutoff && (raw.validThrough ?? now) >= now,
        )
  ).map((raw) => {
    const ext = listingExt(scope.source, board.token, raw.externalId);
    return { raw, ext, id: listingId(board.id, ext) };
  });

  const read = fresh.flatMap(({ raw }) => (raw.listingOnly || raw.done ? [] : raw.text));
  const boilerplate = snapshot ? boilerplateLines(read) : new Set<string>();
  const textChars = postChars(scope.source);
  const jobOfPost = (raw: ReadyJob) => raw.done ?? normalizeJob(raw, now, boilerplate, textChars);
  const template = templateOf(
    board,
    fresh.map(({ raw, ext }) => ({ ext, url: raw.url })),
  );
  if (template !== board.urlTemplate) {
    await db.update(jobBoards).set({ urlTemplate: template }).where(eq(jobBoards.id, board.id));
  }

  const hashes = await boardHashes(db, board.id);
  const seenIds: number[] = [];
  const additions: Prepared[] = [];
  const changed: Prepared[] = [];
  for (const { raw, ext, id } of fresh) {
    const stored = hashes.get(id);
    if (stored === undefined) {
      // Too old to show. A Workday job is kept all the same (tidyJobs says why).
      if (scope.source !== "workday" && raw.postedAt !== null && raw.postedAt < now - SHOWN_FOR_MS)
        continue;
      if (!raw.listingOnly) {
        additions.push({ id, ext, job: jobOfPost(raw) });
      } else if (STORE_LIMITS.listOnlyRows) {
        const job = jobOfPost(raw);
        additions.push({ id, ext, job: { ...job, contentHash: listedOnlyHash(raw) } });
      }
      continue;
    }
    seenIds.push(id);
    if (raw.listingOnly || stored === (raw.done?.contentHash ?? contentHash(raw))) continue;
    changed.push({ id, ext, job: jobOfPost(raw) });
  }
  const written = [...additions, ...changed];
  const sids = await skillIds(
    db,
    written.flatMap(({ job }) => job.keywords),
    now,
  );
  const codes = await noteJobTitles(db, written, now);

  // Earlier boards and feeds win a tie; a feed's copy of a board's job is dropped either way.
  const keys =
    dedupe ?? (await openDedupeKeys(db, [...new Set(additions.map(({ job }) => job.dedupeKey))]));
  const mine = SOURCE_PRIORITY[scope.source];
  const inserts: { job: PackJob; postBr: Buffer }[] = [];
  const displaced: number[] = [];
  for (const { id, ext, job } of additions) {
    const other = keys.get(job.dedupeKey);
    if (other && other.id !== id && other.priority <= mine) {
      stats.duplicates += 1;
      continue;
    }
    // Taken in this synchronous loop, so boards saving at once never share the same room. Newest first.
    if (room) {
      if (room.left <= 0) {
        stats.skipped += 1;
        continue;
      }
      room.left -= 1;
    }
    if (other && other.id !== id) displaced.push(other.id);
    keys.set(job.dedupeKey, { id, priority: mine });
    const row = rowOf(job, board, ext, template, sids, codes);
    inserts.push({ job: jobOf(id, ext, row, toMinutes(now)), postBr: row.postBr });
  }

  const rewritten = changed.map(({ id, ext, job }) => ({
    id,
    ext,
    row: rowOf(job, board, ext, template, sids, codes),
  }));
  // A source without a day of posting: a changed text doesn't make the job new again.
  const undated = new Set(fresh.flatMap(({ raw, id }) => (raw.postedAt === null ? id : [])));

  // Whether the board's parts change at all: most boards most days only confirm what they hold.
  const [held] = rowsOf<{ n: number; missed: number }>(
    await db.execute(sql`
      select coalesce(sum(n), 0)::int as n, coalesce(sum(missed), 0)::int as missed
      from ${jobPacks} where board = ${board.id}::integer`),
  );
  const heldJobs = Number(held?.n ?? 0);
  const rewrite =
    inserts.length > 0 ||
    changed.length > 0 ||
    displaced.length > 0 ||
    overCap.length > 0 ||
    Number(held?.missed ?? 0) > 0 ||
    within !== undefined ||
    (snapshot && !incremental && heldJobs > seenIds.length);

  const taken = room ? inserts.length : 0;
  try {
    await db.transaction(async (tx) => {
      await tx.execute(sql`set local statement_timeout = '120s'`);
      let open = heldJobs;
      if (rewrite) {
        const others = [...new Set(displaced.map(boardOfId))].filter((id) => id !== board.id);
        await lockBoards(tx, [board.id, ...others]);
        const boards = await boardJobs(tx, [board.id, ...others]);
        const jobs = new Map((boards.get(board.id) ?? []).map((job) => [job.id, { ...job }]));
        const closed: number[] = [];

        for (const { id, ext, row } of rewritten) {
          const old = jobs.get(id);
          if (!old) continue;
          jobs.set(id, {
            ...jobOf(id, ext, row, old.seen),
            posted: undated.has(id) ? old.posted : row.posted,
            missed: old.missed,
            oplaces: old.oplaces,
            flags: (old.flags & REBUILD_FLAGS) | row.flags,
          });
          stats.updated += 1;
        }
        for (const id of seenIds) {
          const job = jobs.get(id);
          if (job && job.missed > 0) job.missed = 0;
        }
        stats.seen = seenIds.length;

        const touched = new Map<number, PackJob[]>();
        for (const board of others) {
          const drop = new Set(displaced);
          const list = boards.get(board) ?? [];
          const left = list.filter((job) => !drop.has(job.id)).map((job) => ({ ...job }));
          for (const job of list) if (drop.has(job.id)) closed.push(job.id);
          touched.set(board, left);
        }
        for (const id of displaced) if (jobs.delete(id)) closed.push(id);

        const added: PackJob[] = [];
        for (const { job } of inserts) {
          // A racing run with the same job already stored it.
          if (jobs.has(job.id)) continue;
          jobs.set(job.id, { ...job });
          added.push(job);
          seenIds.push(job.id);
        }
        stats.added = added.length;

        for (const id of overCap) if (jobs.delete(id)) closed.push(id);

        if ((snapshot && !incremental) || within) {
          const seen = new Set(seenIds);
          const [from, to] = within?.map(toMinutes) ?? [];
          for (const job of [...jobs.values()]) {
            if (seen.has(job.id)) continue;
            if (within && (job.posted <= from! || job.posted >= to!)) continue;
            if (within || job.missed + 1 >= STORE_LIMITS.missedRunsToClose) {
              jobs.delete(job.id);
              closed.push(job.id);
            } else job.missed += 1;
          }
        }
        stats.closed += closed.length;

        touched.set(board.id, [...jobs.values()]);
        const ctx = await settleContext(tx, [...touched.values()].flat());
        for (const list of touched.values()) settleBoard(list, ctx, now);
        await writeBoards(tx, touched);
        const addedIds = new Set(added.map((job) => job.id));
        await putPosts(tx, [
          ...inserts
            .filter(({ job }) => addedIds.has(job.id))
            .map(({ job, postBr }) => ({ id: job.id, br: postBr })),
          ...rewritten.flatMap(({ id, row }) => (jobs.has(id) ? [{ id, br: row.postBr }] : [])),
        ]);
        await dropPosts(tx, [
          ...closed,
          ...rewritten.flatMap(({ id, row }) =>
            jobs.has(id) && row.postBr.length === 0 ? [id] : [],
          ),
        ]);
        const posts = added.map((job) => ({
          dedupe: job.dedupe,
          listing: job.id,
          posted: job.posted,
          seen: job.seen,
        }));
        // One by one: a register's 460,000 are too many to pass as arguments.
        if (history) for (const post of posts) history.push(post);
        else await noteNewPosts(tx, posts);
        open = jobs.size;
      } else stats.seen = seenIds.length;

      await tx
        .update(jobBoards)
        .set({ lastFetchedAt: now, lastStatus: "ok", failures: 0, openJobs: open })
        .where(eq(jobBoards.id, board.id));
    });
  } catch (error) {
    if (room) room.left += taken;
    throw error;
  }
  // Room a racing run took first, and jobs this save closed, go back for the next board.
  if (room) room.left += taken - stats.added + stats.closed;
  return stats;
}

// Each title is noted once (title-vectors.ts embeds it); the jobs keep its vector code once it has one.
async function noteJobTitles(
  db: Db,
  jobs: readonly Prepared[],
  now: number,
): Promise<Map<number, Uint8Array | null>> {
  const first = new Map<number, string>();
  for (const { job } of jobs) {
    const id = titleId(job.titleKey);
    if (!first.has(id)) first.set(id, job.titleKey);
  }
  const codes = new Map<number, Uint8Array | null>();
  for (const part of chunks([...first], 500)) {
    await db
      .insert(titles)
      .values(part.map(([id, text]) => ({ id, text, seen: jobTitleSeen(now) })))
      .onConflictDoNothing({ target: titles.id });
    const rows = await db
      .select({ id: titles.id, code: titles.code })
      .from(titles)
      .where(
        inArray(
          titles.id,
          part.map(([id]) => id),
        ),
      );
    for (const row of rows) codes.set(row.id, row.code);
  }
  return codes;
}

// The content hashes of a board's stored jobs, by the ids its list gives.
export async function storedHashes(
  db: Db,
  scope: { source: JobSourceId; board: string },
  externalIds: readonly string[],
): Promise<Map<string, number>> {
  const board = await boardOf(db, scope.source, scope.board);
  const hashes = await boardHashes(db, board.id);
  const out = new Map<string, number>();
  for (const externalId of externalIds) {
    const hash = hashes.get(listingId(board.id, listingExt(scope.source, board.token, externalId)));
    if (hash !== undefined) out.set(externalId, hash);
  }
  return out;
}

export async function dueAgain(
  db: Db,
  source: JobSourceId,
  token: string,
  at: number,
): Promise<void> {
  await db
    .update(jobBoards)
    .set({ lastFetchedAt: at })
    .where(and(eq(jobBoards.source, source), eq(jobBoards.token, token)));
}

export async function boardFailed(
  db: Db,
  source: JobSourceId,
  token: string,
  status: "not_found" | "failed",
  now: number,
): Promise<number> {
  const [row] = await db
    .update(jobBoards)
    .set({
      lastFetchedAt: now,
      lastStatus: status,
      failures: sql`case when ${jobBoards.lastStatus} = ${status} then ${jobBoards.failures} + 1 else 1 end`,
    })
    .where(and(eq(jobBoards.source, source), eq(jobBoards.token, token)))
    .returning({ id: jobBoards.id, failures: jobBoards.failures });
  if (row && status === "not_found" && row.failures >= STORE_LIMITS.notFoundToClose) {
    return closeBoard(db, row.id);
  }
  return 0;
}

export type TidyStats = {
  expired: number;
  aged: number;
  trimmed: number;
  history: number;
  // Posts dropped from jobs too old to show.
  texts: number;
};

// cap: the run's jobRoom cap, so a database at its size limit trims back to it; STORE_LIMITS.maxRows by default.
export async function tidyJobs(
  db: Db,
  now: number,
  cap: number = STORE_LIMITS.maxRows,
): Promise<TidyStats> {
  const ids = async (where: SQL, limit?: number) =>
    (
      await db
        .select({ id: packedJobs.id })
        .from(packedJobs)
        .where(where)
        .orderBy(packedJobs.posted)
        .limit(limit ?? Math.max(1_000_000, STORE_LIMITS.maxRows))
    ).map((row) => row.id);
  // Valid-through is in cold: only the parts whose soonest one has passed are read.
  const due = await db
    .select({ board: jobPacks.board, part: jobPacks.part, sig: jobPacks.sig })
    .from(jobPacks)
    .where(sql`${jobPacks.expires} > 0 and ${jobPacks.expires} < ${toMinutes(now)}`);
  const closing: number[] = [];
  for (const slice of chunks(due, 200))
    for (const job of await partJobs(db, slice))
      if (job.valid > 0 && job.valid < toMinutes(now)) closing.push(job.id);
  const expired = await removeJobs(db, closing, now);
  const feeds = (
    await db
      .select({ id: jobBoards.id })
      .from(jobBoards)
      .where(
        and(
          inArray(
            jobBoards.source,
            FEED_SOURCES.filter((source) => source !== "himalayas"),
          ),
          eq(jobBoards.token, FEED_TOKEN),
        ),
      )
  ).map((feed) => feed.id);
  const aged =
    feeds.length === 0
      ? 0
      : await removeJobs(
          db,
          await ids(
            and(
              inArray(packedJobs.board, feeds),
              sql`${packedJobs.posted} < ${toMinutes(now - STORE_LIMITS.feedMaxAgeMs)}`,
            )!,
          ),
          now,
        );
  // Jobs nobody is shown any more go. Two kinds stay, without their post and out of the job files (export.ts), because
  // deleting them would bring them back as new on the next read: Workday's, whose list says only "30+ days ago", and
  // the undated, which count from the day they were first seen (posted = seen).
  const old = toMinutes(now - OLD_AFTER_MS);
  // packed_jobs holds only the earlier of the two dates, so the parts with an old job are read whole.
  const parts = await db
    .select({ board: jobPacks.board, part: jobPacks.part, sig: jobPacks.sig })
    .from(jobPacks)
    .where(
      sql`${old} > any(${jobPacks.posted}) and ${jobPacks.board} not in (select id from public.job_boards where source = 'workday')`,
    );
  const tooOld: number[] = [];
  for (const slice of chunks(parts, 200))
    for (const job of await partJobs(db, slice))
      if (job.posted < old && job.posted < job.seen) tooOld.push(job.id);
  const gone = await removeJobs(db, tooOld, now);
  const texts = rowsOf<{ n: number }>(
    await db.execute(sql`
      with dropped as (
        delete from public.job_posts p using public.packed_jobs j
        where j.id = p.id and least(j.posted, j.seen) < ${old} returning 1
      )
      select count(*)::int as n from dropped`),
  );

  const excess = (await jobRows(db)) - Math.min(cap, STORE_LIMITS.maxRows);
  const trimmed = excess > 0 ? await removeJobs(db, await ids(sql`true`, excess), now) : 0;
  return {
    expired,
    aged: aged + gone,
    trimmed,
    history: await pruneHistory(db, now),
    texts: Number(texts[0]?.n ?? 0),
  };
}

export type JobsFileStats = {
  jobsFileMb: number;
  jobsDeadRows: number;
  // Everything a job costs (the job tables with their indexes and TOAST), per job, and the whole database: jobRoom
  // counts jobs by it. jobsFileMb and jobsDeadRows are job_packs'.
  jobBytes: number;
  databaseMb: number;
  historyRows: number;
};

const NO_STATS: JobsFileStats = {
  jobsFileMb: -1,
  jobsDeadRows: -1,
  jobBytes: -1,
  databaseMb: -1,
  historyRows: -1,
};

// Rewritten rows leave space the file keeps until a vacuum full, and the 500 MB database cap counts it.
export async function jobsFileStats(db: Db): Promise<JobsFileStats> {
  try {
    const [row] = rowsOf<{ mb: number; dead: number; bytes: number; db: number; history: number }>(
      await db.execute(sql`
        select round(pg_table_size('public.job_packs'::regclass) / 1048576.0, 1)::float8 as mb,
          coalesce((select n_dead_tup from pg_stat_user_tables where relid = 'public.job_packs'::regclass), 0)::int as dead,
          round((${JOB_TABLES_BYTES}) / greatest((select sum(n) from public.job_packs), 1))::float8 as bytes,
          round(pg_database_size(current_database()) / 1048576.0, 1)::float8 as db,
          (select coalesce(sum(cardinality(keys)), 0) from public.job_history_packs)::int as history`),
    );
    if (!row) return NO_STATS;
    return {
      jobsFileMb: row.mb,
      jobsDeadRows: row.dead,
      jobBytes: row.bytes,
      databaseMb: row.db,
      historyRows: row.history,
    };
  } catch {
    return NO_STATS;
  }
}

const MIN_SKILL_WEIGHT = 0.05;

export async function refreshSkillWeights(db: Db, now: number): Promise<number> {
  // Two full reads of the table; right after a big import (2026-12-16: 33K added, 30K trimmed) the count alone ran
  // past the connection's statement timeout, so they get two minutes, like the match index build.
  const { counts, open } = await db.transaction(async (tx) => {
    await tx.execute(sql`set local statement_timeout = '120s'`);
    const counts = await tx
      .select({ sid: sql<number>`k.sid`, n: sql<number>`count(*)::int` })
      .from(sql`${packedJobs} cross join lateral unnest(${packedJobs.skills}) as k(sid)`)
      .groupBy(sql`k.sid`);
    const [open] = await tx.select({ n: count() }).from(packedJobs);
    return { counts, open };
  });
  const total = open?.n ?? 0;
  const names = new Map(
    (
      await db
        .select({ skill: skills.skill, sid: skills.sid })
        .from(skills)
        .where(sql`${skills.sid} is not null`)
    ).map((row) => [row.sid!, row.skill]),
  );
  const rows = counts.flatMap((row) => {
    const skill = names.get(row.sid);
    return skill
      ? [
          {
            skill,
            openJobs: row.n,
            weight: Math.max(MIN_SKILL_WEIGHT, Math.log(total / row.n)),
            updatedAt: now,
          },
        ]
      : [];
  });
  await db.transaction(async (tx) => {
    await lockSkills(tx);
    // A skill no open post names keeps its id and loses its weight.
    await tx
      .update(skills)
      .set({ openJobs: 0, weight: null, updatedAt: now })
      .where(
        and(
          gt(skills.openJobs, 0),
          notInArray(
            skills.skill,
            rows.map((row) => row.skill),
          ),
        ),
      );
    for (const part of chunks(rows, 500)) {
      await tx
        .insert(skills)
        .values(part)
        .onConflictDoUpdate({
          target: skills.skill,
          set: {
            openJobs: sql.raw(`excluded.${skills.openJobs.name}`),
            weight: sql.raw(`excluded.${skills.weight.name}`),
            updatedAt: now,
          },
        });
    }
  });
  return rows.length;
}

// Weights and new skill ids are written one run at a time, so two runs never give out one id twice.
export async function lockSkills(tx: Tx): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('job-feed:skills'))`);
}
