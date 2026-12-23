import { and, desc, eq, inArray, max, sql, type SQL } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { SAVED_JOB_LIMITS } from "@/config/plans";
import { roomPart } from "@/db/locks";
import {
  applications,
  jobBoards,
  jobPosts,
  packedJobs,
  savedJobs,
  skills,
  titles,
} from "@/db/schema";
import { insertFrom, part, resultRows, selecting, together } from "@/db/together";
import type { AccountId } from "@/features/auth/lib/session";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import {
  employmentTypeOf,
  familyOf,
  FLAG,
  fromMinutes,
  jobUrlOf,
  listingIdOf,
  publicJobId,
  seniorityOf,
  toMinutes,
  unpackOccupation,
} from "../store/codes";
import { searchWords } from "../match/search-words";
import { readJob } from "../job-titles";
import { unpackPost } from "../store/post-bytes";
import { boardJobs, boardOfId, SHOWN_FOR_MS, jobsByIds, type PackJob } from "../store/packs";
import { titleCodeFrom, type TitleCode } from "../match/title-code";
import { titleId, titleVectorKey } from "../match/title-vectors";
import type { FeedJob, JobSnapshot, JobSourceId, RoleFamily, SavedJob } from "../types";

export const CANDIDATE_POOL = 300;
// A job counts as posted when the board says, or when first read if that's earlier or the date is missing.
export { SHOWN_FOR_MS };
export const DEFAULT_SKILL_WEIGHT = 1;

// A job as ranking and the pages read it: a listing with its title and board, or a saved snapshot.
export type CandidateRow = FeedJob & {
  // The listing's own id; 0 for a job that's gone.
  listing: number;
  board: number;
  ext: string;
  token: string;
  grp: number;
  flags: number;
  family: RoleFamily | null;
  occupation: string | null;
  minYears: number | null;
  facts: string;
  places: string;
  oplaces: string;
  firstSeenAt: number;
  validThrough: number | null;
  code: TitleCode | null;
  post: string;
  // A GeoNames id, 0 for none (job-city.ts).
  city: number;
};

export function toFeedJob(row: FeedJob): FeedJob {
  return {
    id: row.id,
    source: row.source,
    company: row.company,
    title: row.title,
    location: row.location,
    remote: row.remote,
    employmentType: row.employmentType,
    seniority: row.seniority,
    postedAt: row.postedAt,
    url: row.url,
    keywords: row.keywords,
    closed: row.closed,
    ...(row.startup ? { startup: true as const, ...(row.yc ? { yc: row.yc } : {}) } : {}),
  };
}

// Only letters and digits are matched, as the search box always did.
export function queryWords(input: string): string[] {
  return searchWords(input).split(" ").filter(Boolean).slice(0, 6);
}

// Every word starts a word of the job's title, company, place or skills.
export function matchesWords(
  row: Pick<FeedJob, "title" | "company" | "location" | "keywords">,
  words: readonly string[],
): boolean {
  if (words.length === 0) return true;
  const tokens = searchWords(
    `${row.title} ${row.company} ${row.location} ${row.keywords.join(" ")}`,
  ).split(" ");
  return words.every((word) => tokens.some((token) => token.startsWith(word)));
}

// Skill names by id; a new id the cache hasn't seen reads the table again.
let skillCache: { at: number; names: Map<number, string> } | null = null;
const SKILL_CACHE_MS = 10 * 60_000;

export async function skillNames(
  db: Db | Tx,
  needed: Iterable<number> = [],
): Promise<Map<number, string>> {
  const now = Date.now();
  const cached = skillCache;
  if (
    cached &&
    now - cached.at < SKILL_CACHE_MS &&
    [...needed].every((sid) => cached.names.has(sid))
  )
    return cached.names;
  if (jobFilesOn())
    return (await (await import("@/features/jobs/lib/files/read")).jobRun()).skillNames;
  const rows = await db
    .select({ skill: skills.skill, sid: skills.sid })
    .from(skills)
    .where(sql`${skills.sid} is not null`);
  const names = new Map(rows.map((row) => [row.sid!, row.skill]));
  skillCache = { at: now, names };
  return names;
}

// Tests: an emptied database hands the same ids out again, to other skills.
export function forgetSkillNames(): void {
  skillCache = null;
}

// A packed job with its board's fields, its title code and its post, as candidateOf reads it.
type Stored = Omit<PackJob, "code" | "search"> & {
  board: number;
  code: Uint8Array | null;
  postBr: Uint8Array;
  post: string;
  titleText: string;
  source: string;
  token: string;
  boardCompany: string;
  template: string;
  startup: boolean;
  yc: string | null;
};

function candidateOf(row: Stored, names: ReadonlyMap<number, string>): CandidateRow {
  return {
    id: publicJobId(row.id),
    listing: row.id,
    board: row.board,
    ext: row.ext,
    token: row.token,
    source: row.source as JobSourceId,
    company: row.company || row.boardCompany,
    title: row.titleText || row.title,
    location: row.location,
    remote: (row.flags & FLAG.remote) !== 0,
    employmentType: employmentTypeOf(row.flags),
    seniority: seniorityOf(row.level),
    postedAt: fromMinutes(row.posted),
    url: jobUrlOf(row.template, row.ext, row.url),
    keywords: row.skills.flatMap((sid) => names.get(sid) ?? []),
    closed: false,
    grp: row.grp,
    flags: row.flags,
    family: familyOf(row.family),
    occupation: unpackOccupation(row.occ),
    minYears: row.minYears || null,
    facts: row.facts,
    places: row.places,
    oplaces: row.oplaces,
    firstSeenAt: fromMinutes(row.seen),
    validThrough: row.valid ? fromMinutes(row.valid) : null,
    code: titleCodeFrom(row.code),
    post: unpackPost(row.postBr, row.post),
    city: row.city,
    ...(row.startup ? { startup: true as const, ...(row.yc ? { yc: row.yc } : {}) } : {}),
  };
}

// What the search box reads of a job: its words and its group, not the whole row.
export type SearchRow = Pick<
  CandidateRow,
  "listing" | "board" | "grp" | "flags" | "title" | "company" | "location" | "keywords"
>;

// The open jobs with these ids, from their parts (a warm instance keeps decoded parts: packs.ts partJobs).
// posts, links: false for readers that never show one: the job files keep each in files of its own.
export async function listingRows(
  db: Db | Tx,
  ids: readonly number[],
  { posts = true, links = true }: { posts?: boolean; links?: boolean } = {},
): Promise<CandidateRow[]> {
  if (!jobFilesOn()) return packRows(db, await jobsByIds(db, ids));
  const { fileJobsByIds } = await import("@/features/jobs/lib/files/read");
  // Side by side: a job's id alone says which files hold its card, link and post.
  const [jobs, texts] = await Promise.all([
    fileJobsByIds(ids, { withLinks: links }),
    posts ? postsOf(ids) : NO_POSTS,
  ]);
  return fileRows(jobs, texts);
}

const CARD_ONLY = { posts: false, links: false };
// The rows of a pool: linksOf brings the links of the few a page shows.
export const poolRows = (db: Db | Tx, ids: readonly number[]) => listingRows(db, ids, CARD_ONLY);

// These jobs' apply links by public id, for rows read without them. None from the database, whose rows have theirs.
export async function linksOf(ids: readonly string[]): Promise<ReadonlyMap<string, string>> {
  if (!jobFilesOn()) return new Map();
  const { fileLinks } = await import("@/features/jobs/lib/files/read");
  const links = await fileLinks(ids.flatMap((id) => listingIdOf(id) ?? []));
  return new Map([...links].map(([id, [, url]]) => [publicJobId(id), url]));
}

export async function searchRows(db: Db | Tx, ids: readonly number[]): Promise<SearchRow[]> {
  return (await poolRows(db, ids)).map(searchRowOf);
}

const searchRowOf = (row: CandidateRow): SearchRow => ({
  listing: row.listing,
  board: row.board,
  grp: row.grp,
  flags: row.flags,
  title: row.title,
  company: row.company,
  location: row.location,
  keywords: row.keywords,
});

// Packed jobs as candidate rows: with their boards, title codes, posts and skill names.
async function packRows(db: Db | Tx, jobs: readonly PackJob[]): Promise<CandidateRow[]> {
  if (jobs.length === 0) return [];
  if (jobFilesOn()) return fileRows(jobs);
  const boardIds = [...new Set(jobs.map((job) => boardOfId(job.id)))];
  const boards = new Map(
    (
      await db
        .select({
          id: jobBoards.id,
          source: jobBoards.source,
          token: jobBoards.token,
          company: jobBoards.company,
          template: jobBoards.urlTemplate,
          startup: jobBoards.startup,
          yc: jobBoards.yc,
        })
        .from(jobBoards)
        .where(inArray(jobBoards.id, boardIds))
    ).map((board) => [board.id, board]),
  );
  // A job packed before its title had a code reads the code from titles.
  const titleIds = new Map(
    jobs.flatMap((job): [number, number][] =>
      job.code ? [] : [[job.id, titleId(titleVectorKey(job.title))]],
    ),
  );
  const codes = new Map(
    titleIds.size === 0
      ? []
      : (
          await db
            .select({ id: titles.id, code: titles.code })
            .from(titles)
            .where(inArray(titles.id, [...new Set(titleIds.values())]))
        ).map((row) => [row.id, row.code]),
  );
  const posts = new Map(
    (
      await db
        .select({ id: jobPosts.id, br: jobPosts.br, text: jobPosts.text })
        .from(jobPosts)
        .where(
          inArray(
            jobPosts.id,
            jobs.map((job) => job.id),
          ),
        )
    ).map((row) => [row.id, row]),
  );
  const names = await skillNames(
    db,
    jobs.flatMap((job) => job.skills),
  );
  return jobs.flatMap((job) => {
    const board = boards.get(boardOfId(job.id));
    if (!board) return [];
    const stored: Stored = {
      ...job,
      board: board.id,
      titleText: "",
      code: job.code ?? codes.get(titleIds.get(job.id)!) ?? null,
      post: posts.get(job.id)?.text ?? "",
      postBr: posts.get(job.id)?.br ?? new Uint8Array(0),
      source: board.source,
      token: board.token,
      boardCompany: board.company,
      template: board.template,
      startup: board.startup,
      yc: board.yc,
    };
    return [candidateOf(stored, names)];
  });
}

// packRows from the job files: boards and skill names from their meta, posts from the private bucket. Their jobs
// already hold their title codes, links and board ids (job-files/read.ts fileJobsByIds).
const NO_POSTS: ReadonlyMap<number, Uint8Array> = new Map();
const postsOf = async (ids: readonly number[]) =>
  (await import("@/features/jobs/lib/files/read")).filePosts(ids);
async function fileRows(
  jobs: readonly PackJob[],
  texts?: ReadonlyMap<number, Uint8Array>,
): Promise<CandidateRow[]> {
  const { jobRun } = await import("@/features/jobs/lib/files/read");
  const [run, posts] = await Promise.all([jobRun(), texts ?? postsOf(jobs.map((job) => job.id))]);
  return jobs.flatMap((job) => {
    const board = run.boards.get(boardOfId(job.id));
    if (!board) return [];
    const stored: Stored = {
      ...job,
      board: board.id,
      titleText: "",
      code: job.code,
      post: "",
      postBr: posts.get(job.id) ?? new Uint8Array(0),
      source: board.source,
      token: board.token,
      boardCompany: board.company,
      template: "",
      startup: board.startup,
      yc: board.yc,
    };
    return [candidateOf(stored, run.skillNames)];
  });
}

// places: the place list the openings were ranked for (match-index.ts), so the job files read only its regions
// (job-files/regions.ts keeps an opening's copies in its file); undefined reads every job. Without links or posts.
async function packCopies(
  db: Db | Tx,
  groups: readonly Group[],
  places?: readonly string[] | null,
): Promise<CandidateRow[]> {
  if (jobFilesOn()) {
    const { jobFiles, regionFiles } = await import("@/features/jobs/lib/files/read");
    const run = places === undefined ? await jobFiles() : await regionFiles(places);
    const ids = groups.flatMap((group) =>
      run.copiesOf(group.board, group.grp).map((row) => run.scan.id[row]!),
    );
    // In id order, as the whole scan gives them (a merged region scan is not in id order).
    return poolRows(
      db,
      ids.sort((a, b) => a - b),
    );
  }
  const wanted = new Set(groups.map((group) => `${group.board}:${group.grp}`));
  const jobs = [...(await boardJobs(db, [...new Set(groups.map((group) => group.board))])).values()]
    .flat()
    .filter(
      (job) => (job.flags & FLAG.copy) !== 0 && wanted.has(`${boardOfId(job.id)}:${job.grp}`),
    );
  return packRows(db, jobs);
}

type Group = { board: number; grp: number };

// The copies of the given openings that the last rebuild found, by board and group.
export async function copyRows(
  db: Db,
  groups: readonly Group[],
  places?: readonly string[] | null,
): Promise<CandidateRow[]> {
  if (groups.length === 0) return [];
  return packCopies(db, groups, places);
}

export async function searchCopyRows(
  db: Db,
  groups: readonly Group[],
  places?: readonly string[] | null,
): Promise<SearchRow[]> {
  if (groups.length === 0) return [];
  return (await packCopies(db, groups, places)).map(searchRowOf);
}

// A gone job, from what a saved job or application kept of it.
export function snapshotRow(id: string, job: JobSnapshot): CandidateRow {
  const read = readJob(job.title, job.keywords ?? []);
  return {
    ...job,
    keywords: job.keywords ?? [],
    id,
    closed: true,
    listing: 0,
    board: 0,
    ext: "",
    token: "",
    grp: 0,
    flags: 0,
    family: read.family,
    occupation: read.occupation,
    minYears: null,
    facts: "",
    places: "",
    oplaces: "",
    firstSeenAt: job.postedAt,
    validThrough: null,
    code: null,
    post: "",
    city: 0,
  };
}

export function snapshotOf(row: FeedJob): JobSnapshot {
  return {
    source: row.source,
    company: row.company,
    title: row.title,
    location: row.location,
    remote: row.remote,
    employmentType: row.employmentType,
    seniority: row.seniority,
    postedAt: row.postedAt,
    url: row.url,
    keywords: row.keywords,
  };
}

export async function readSkills(
  db: Db,
): Promise<{ ids: Map<string, number>; weights: Map<string, number> }> {
  if (jobFilesOn()) {
    const run = await (await import("@/features/jobs/lib/files/read")).jobRun();
    return { ids: new Map(run.skillIds), weights: new Map(run.skillWeights) };
  }
  const rows = await db
    .select({ skill: skills.skill, sid: skills.sid, weight: skills.weight })
    .from(skills);
  const ids = new Map<string, number>();
  const weights = new Map<string, number>();
  for (const row of rows) {
    if (row.sid !== null) ids.set(row.skill, row.sid);
    if (row.weight !== null) weights.set(row.skill, row.weight);
  }
  return { ids, weights };
}

export async function skillWeights(db: Db): Promise<Map<string, number>> {
  return (await readSkills(db)).weights;
}

export const rowsOf = resultRows;

// Listings anyone could be shown: not a general application, nor older than `maxAgeMs`.
export function shownConditions(now: number, maxAgeMs = SHOWN_FOR_MS): SQL {
  return sql`(${packedJobs.flags} & ${FLAG.evergreen}) = 0 and least(${packedJobs.posted}, ${packedJobs.seen}) >= ${toMinutes(now - maxAgeMs)}`;
}

export const savedJobsPart = (id: AccountId) =>
  part({ jobId: savedJobs.jobId, savedAt: savedJobs.savedAt, job: savedJobs.job }, (row) =>
    selecting
      .select(row)
      .from(savedJobs)
      .where(eq(savedJobs.userId, id))
      .orderBy(...SAVED_JOBS_ORDER)
      .limit(SAVED_JOB_LIMITS.pro),
  );

export const SAVED_JOBS_ORDER = [desc(savedJobs.savedAt), desc(savedJobs.jobId)];
export type SavedJobRow = Pick<typeof savedJobs.$inferSelect, "jobId" | "savedAt" | "job">;

// The saved jobs' rows, newest first: the listing while it's open, the snapshot once it's gone. An open job's link is
// the one saved with it, which costs no read; liveLinks: the one it has now.
export async function candidatesOf(
  db: Db,
  saved: readonly SavedJobRow[],
  { liveLinks = false } = {},
): Promise<(CandidateRow & { savedAt: number })[]> {
  // Nothing saved needs no job file, which a server that just started has yet to fetch.
  if (saved.length === 0) return [];
  const [rows, links] = await Promise.all([
    poolRows(
      db,
      saved.flatMap((row) => listingIdOf(row.jobId) ?? []),
    ),
    linksOf(saved.filter(({ job }) => liveLinks || !job?.url).map(({ jobId }) => jobId)),
  ]);
  const live = new Map(rows.map((row) => [row.id, row]));
  return saved.flatMap(({ jobId, job, savedAt }) => {
    const open = live.get(jobId);
    if (open) return [{ ...open, url: links.get(jobId) || open.url || (job?.url ?? ""), savedAt }];
    return job ? [{ ...snapshotRow(jobId, job), savedAt }] : [];
  });
}

export async function listSavedJobs(
  db: Db,
  userId: string,
  known?: readonly SavedJobRow[],
): Promise<SavedJob[]> {
  const saved = known ?? (await together(db, { saved: savedJobsPart(userId) })).saved;
  const rows = await candidatesOf(db, saved);
  return rows.map((row) => ({
    ...toFeedJob(row),
    savedAt: row.savedAt,
  }));
}

// Open jobs anyone could be shown: the public count says no more than that.
export async function countShownJobs(db: Db, now: number): Promise<number> {
  return (await jobCounts(db, now)).open;
}

export async function jobCounts(
  db: Db,
  now = Date.now(),
): Promise<{ open: number; matchable: number }> {
  if (jobFilesOn()) {
    const { scan } = await (await import("@/features/jobs/lib/files/read")).jobFiles();
    const fresh = toMinutes(now - SHOWN_FOR_MS);
    let open = 0;
    let matchable = 0;
    for (let i = 0; i < scan.n; i++) {
      if ((scan.facts[i]! & FLAG.evergreen) !== 0 || scan.posted[i]! < fresh) continue;
      open++;
      if ((scan.facts[i]! & FLAG.lead) !== 0) matchable++;
    }
    return { open, matchable };
  }
  const [row] = resultRows<{ open: number; matchable: number }>(
    await db.execute(sql`
      select count(*)::int as open,
        (count(*) filter (where (${packedJobs.flags} & ${FLAG.lead}) <> 0))::int as matchable
      from ${packedJobs} where ${shownConditions(now)}`),
  );
  return { open: Number(row?.open ?? 0), matchable: Number(row?.matchable ?? 0) };
}

export async function jobStats(
  db: Db,
  now = Date.now(),
): Promise<{ openJobs: number; checkedAt: number | null }> {
  if (jobFilesOn()) {
    const run = await (await import("@/features/jobs/lib/files/read")).jobRun();
    const at = run.meta.boards.reduce((most, board) => Math.max(most, board[6] ?? 0), 0);
    return { openJobs: await countShownJobs(db, now), checkedAt: at > 0 ? at : null };
  }
  const [open, [read]] = await Promise.all([
    countShownJobs(db, now),
    db.select({ at: max(jobBoards.lastFetchedAt) }).from(jobBoards),
  ]);
  return { openJobs: open, checkedAt: read?.at ?? null };
}

export type SaveJobResult = "saved" | "already_saved" | "not_found" | "limit_reached" | "no_user";

// `limit`: the plan's number (SAVED_JOB_LIMITS). An account past it keeps them all; one more is refused.
export async function saveJob(
  db: Db,
  userId: string,
  jobId: string,
  limit: number,
  now = Date.now(),
): Promise<{ status: SaveJobResult; savedCount: number }> {
  const listing = listingIdOf(jobId);
  // Before the lock: the job files can take a while to answer.
  const [job] = listing === null ? [] : await listingRows(db, [listing]);
  const { room, saved } = await together(db, {
    room: roomPart(userId, "saved_jobs", jobId),
    saved: insertFrom(savedJobs, {
      values: { userId, jobId, savedAt: now, job: job ? snapshotOf(job) : null },
      from: sql`from "room" where not "mine" and "held" < ${limit} and ${job !== undefined}`,
      conflict: { on: [savedJobs.userId, savedJobs.jobId], set: null },
      returning: { jobId: savedJobs.jobId },
    }),
  });
  const [{ held, mine } = { held: 0, mine: false }] = room;
  if (room.length === 0) return { status: "no_user", savedCount: 0 };
  if (!job) return { status: "not_found", savedCount: 0 };
  if (mine) return { status: "already_saved", savedCount: held };
  return saved.length > 0
    ? { status: "saved", savedCount: held + 1 }
    : { status: "limit_reached", savedCount: held };
}

// How many are left; no job id only counts them.
export async function unsaveJob(db: Db, userId: string, jobId: string | null): Promise<number> {
  const own = eq(savedJobs.userId, userId);
  // The outer count still sees the row the statement deletes.
  const [row] = resultRows<{ left: number }>(
    await db.execute(sql`
      with gone as (
        delete from ${savedJobs} where ${own} and ${savedJobs.jobId} = ${jobId}::uuid returning 1
      )
      select (count(*) - (select count(*) from gone))::int as left from ${savedJobs} where ${own}`),
  );
  return row?.left ?? 0;
}

export type JobDetail = FeedJob & {
  description: string;
  validThrough: number | null;
  employmentType: FeedJob["employmentType"];
  board: string;
  externalId: string;
};

export function detailOf(row: CandidateRow): JobDetail {
  return {
    ...toFeedJob(row),
    description: row.post,
    validThrough: row.validThrough,
    board: row.token === "feed" ? "" : row.token,
    externalId: row.ext,
  };
}

export async function jobById(db: Db, id: string): Promise<JobDetail | null> {
  const listing = listingIdOf(id);
  const [row] = listing === null ? [] : await listingRows(db, [listing]);
  return row ? detailOf(row) : null;
}

// A job that's gone, as the account's saved job or application kept it.
export async function keptJob(db: Db, userId: string, id: string): Promise<JobDetail | null> {
  const { saved, applied } = await together(db, {
    saved: part({ job: savedJobs.job }, (row) =>
      selecting
        .select(row)
        .from(savedJobs)
        .where(and(eq(savedJobs.userId, userId), eq(savedJobs.jobId, id)))
        .limit(1),
    ),
    applied: part({ job: applications.job }, (row) =>
      selecting
        .select(row)
        .from(applications)
        .where(and(eq(applications.userId, userId), eq(applications.jobId, id)))
        .limit(1),
    ),
  });
  const job = saved[0]?.job ?? applied[0]?.job;
  return job ? detailOf(snapshotRow(id, job)) : null;
}
