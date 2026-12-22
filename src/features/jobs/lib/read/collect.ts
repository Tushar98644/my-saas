import { appendFileSync, createReadStream, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import type { Db } from "@/db/client";
import { log } from "@/lib/log";
import { noteNewPosts, type NewPost } from "../store/history";
import { databaseSink, refreshVisaIfDue, type IngestSink } from "./ingest";
import { onItsDay } from "./workday";
import { workdayBoard } from "./careers";
import { noteBoardsRead } from "../match/match-index";
import { boilerplateLines, contentHash, normalizeJob } from "./normalize";
import {
  FEED_TOKEN,
  jobRoom,
  jobRows,
  openDedupeKeys,
  postChars,
  refreshSkillWeights,
  storedHashes,
  syncBoards,
  tidyJobs,
  type ReadyJob,
  type SaveStats,
} from "../store/store";
import { packPost } from "../store/post-bytes";
import type { BoardSeed, JobSourceId } from "../types";

// The daily read split over a GitHub Actions matrix (docs/job-files.md, "Collectors"; CI job database only). Each
// collector owns its hosts, so every host's pace holds inside one process, reads its due boards against a read-only
// copy of the job database, and writes what it read to a JSON-lines file. The merge job then saves every file through
// saveJobs, the same path a single run takes, and does the run's closing work once.

export const COLLECTORS = [1, 2, 3, 4, 5, 6] as const;
export type CollectorId = (typeof COLLECTORS)[number];

// The big Workday shards that get collector 5; wd1 and the small ones get 4. Each shard runs side by side with the
// others in its collector, one request at a time.
const BIG_SHARDS = new Set(["wd5", "wd3", "wd12", "wd103", "wd108"]);

const COLLECTOR_SOURCES: Record<JobSourceId, CollectorId> = {
  workable: 1,
  greenhouse: 2,
  ashby: 2,
  lever: 2,
  levereu: 2,
  gem: 2,
  pinpoint: 2,
  jobvite: 2,
  recruitee: 3,
  personio: 3,
  teamtailor: 3,
  homerun: 3,
  jazzhr: 3,
  zoho: 3,
  jobscore: 3,
  manatal: 3,
  hirehive: 3,
  softgarden: 3,
  pageup: 3,
  easycruit: 3,
  workday: 4,
  successfactors: 6,
  phenom: 6,
  hrmos: 6,
  talentsoft: 6,
  himalayas: 6,
  remoteok: 6,
  jobicy: 6,
  usajobs: 6,
  jobtech: 6,
  mpsv: 6,
  teachingvacancies: 6,
  seasonaljobs: 6,
  taiwanjobs: 6,
  nhsjobs: 6,
  trudvsem: 6,
};

export function collectorOf(source: JobSourceId, token: string): CollectorId {
  if (source !== "workday") return COLLECTOR_SOURCES[source];
  try {
    const shard = workdayBoard(token).host.split(".")[1]!.toLowerCase();
    return BIG_SHARDS.has(shard) ? 5 : 4;
  } catch {
    return 4;
  }
}

// Whether this collector reads the board today. Workable is one host at 3 s a request: half its boards a day,
// alternating (each board every other day).
export function collects(id: CollectorId, now: number) {
  return (source: JobSourceId, token: string): boolean =>
    collectorOf(source, token) === id &&
    (source !== "workable" || token === FEED_TOKEN || onItsDay(token, now));
}

type SaveRecord = {
  k: "save";
  s: JobSourceId;
  t: string;
  at: number;
  snap: boolean;
  inc?: boolean;
  r: ReadyJob[];
};
type FailRecord = { k: "fail"; s: JobSourceId; t: string; st: "not_found" | "failed"; at: number };
type DueRecord = { k: "due"; s: JobSourceId; t: string; at: number };
type EndRecord = { k: "end"; c: number; at: number; stats: Record<string, number> };
export type CollectRecord = SaveRecord | FailRecord | DueRecord | EndRecord;

const NO_STATS: SaveStats = { added: 0, updated: 0, seen: 0, duplicates: 0, closed: 0, skipped: 0 };

// Bun lets garbage grow with the machine's memory: a long list first clears what the lists before it left. With
// Russia's 460,000 jobs a collector needed 4 GB without it, 1.8 GB with it (2026-12-22).
const LONG_LIST = 5_000;
const clearGarbage = () => (globalThis as { Bun?: { gc: (now: boolean) => void } }).Bun?.gc(true);

// A collector's sink: one line a read. A post the copy already holds with the same hash goes without its text (the
// merge only marks it seen), so the file carries the list and what was worked out from the new and changed posts
// (normalize.ts), never their text: that was two thirds of the merge's time and most of the files (2026-12-21).
export function fileSink(db: Db, file: string): IngestSink {
  const write = (record: CollectRecord) => appendFileSync(file, `${JSON.stringify(record)}\n`);
  return {
    async save(scope, raws, now, { snapshot, incremental }) {
      if (raws.length >= LONG_LIST) clearGarbage();
      const board = scope.board || FEED_TOKEN;
      const stored = await storedHashes(
        db,
        { source: scope.source, board },
        raws.map((raw) => raw.externalId),
      );
      const texts = raws.filter((raw) => !raw.listingOnly).map((raw) => raw.text);
      const shared = snapshot ? boilerplateLines(texts) : new Set<string>();
      const chars = postChars(scope.source);
      const r = raws.map((raw): ReadyJob => {
        const held = stored.get(raw.externalId);
        if (raw.listingOnly ? held !== undefined : held === contentHash(raw))
          return { ...raw, text: "", listingOnly: true };
        if (!raw.title.trim()) return { ...raw, text: "" };
        const { description, ...job } = normalizeJob(raw, now, shared, chars);
        const post = description ? packPost(description).toString("base64") : undefined;
        return { ...raw, text: "", done: { ...job, description: "", post } };
      });
      write({
        k: "save",
        s: scope.source,
        t: scope.board,
        at: now,
        snap: snapshot,
        ...(incremental ? { inc: true } : {}),
        r,
      });
      return { ...NO_STATS, seen: raws.length };
    },
    async failed(source, token, status, now) {
      write({ k: "fail", s: source, t: token, st: status, at: now });
      return 0;
    },
    async dueAgain(source, token, at) {
      write({ k: "due", s: source, t: token, at });
    },
  };
}

export function endRecord(file: string, collector: number, stats: Record<string, number>) {
  appendFileSync(
    file,
    `${JSON.stringify({ k: "end", c: collector, at: Date.now(), stats } satisfies EndRecord)}\n`,
  );
}

async function* recordsOf(file: string): AsyncGenerator<CollectRecord> {
  const lines = createInterface({ input: createReadStream(file), crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.trim()) continue;
    try {
      yield JSON.parse(line) as CollectRecord;
    } catch {
      // A collector cut off mid-line: everything before it still counts.
      log.warn("jobs.collect_bad_line", { file: path.basename(file) });
    }
  }
}

// The title keys (title-vectors.ts) of the jobs the collectors found new or changed, those of the most jobs first.
export async function collectedTitles(files: readonly string[]): Promise<string[]> {
  const jobs = new Map<string, number>();
  for (const file of files)
    for await (const record of recordsOf(file))
      if (record.k === "save")
        for (const { done } of record.r)
          if (done?.titleKey) jobs.set(done.titleKey, (jobs.get(done.titleKey) ?? 0) + 1);
  return [...jobs].sort((a, b) => b[1] - a[1]).map(([key]) => key);
}

export function collectFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const walk = (folder: string): string[] =>
    readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? walk(path.join(folder, entry.name))
        : entry.name.endsWith(".jsonl")
          ? [path.join(folder, entry.name)]
          : [],
    );
  return walk(dir).sort();
}

export type MergeStats = SaveStats & {
  files: number;
  // Files without their end line: the collector was stopped; what it wrote is still saved.
  cutShort: number;
  boards: number;
  boardsFailed: number;
  dueAgain: number;
  errors: number;
  expired: number;
  aged: number;
  trimmed: number;
  skills: number;
  visa: number;
  // Jobs stored before the merge and after it.
  before: number;
  after: number;
};

// The merge's own sums don't meet the jobs it left: some were lost (or made) on the way, so what it left must be
// neither saved nor exported (src/db/job-db.ts refuseJobDb).
export class RowsLostError extends Error {
  constructor({ before, added, closed, expired, aged, trimmed, after }: MergeStats) {
    const tidied = expired + aged + trimmed;
    super(
      `${before} jobs + ${added} added - ${closed} closed - ${tidied} tidied = ${before + added - closed - tidied}, ` +
        `but ${after} are stored`,
    );
    this.name = "RowsLostError";
  }
}

export function checkRows(stats: MergeStats): void {
  const { before, added, closed, expired, aged, trimmed, after } = stats;
  if (before + added - closed - expired - aged - trimmed !== after) throw new RowsLostError(stats);
}

// The merge job: the collectors' reads saved as one run would save them, then the run's closing work.
export async function applyCollected(
  db: Db,
  files: readonly string[],
  {
    seeds,
    deadline,
    visa = true,
    progress = () => {},
  }: {
    seeds: readonly BoardSeed[];
    deadline: number;
    visa?: boolean;
    progress?: (line: string) => void;
  },
): Promise<MergeStats> {
  const stats: MergeStats = {
    ...NO_STATS,
    files: files.length,
    cutShort: 0,
    boards: 0,
    boardsFailed: 0,
    dueAgain: 0,
    errors: 0,
    expired: 0,
    aged: 0,
    trimmed: 0,
    skills: -1,
    visa: visa ? await refreshVisaIfDue(db, deadline) : -1,
    before: await jobRows(db),
    after: 0,
  };
  const synced = await syncBoards(db, seeds);
  stats.closed += synced.dropped;
  const dedupe = await openDedupeKeys(db);
  const room = await jobRoom(db);
  progress(`boards synced, ${dedupe.size} open jobs keyed, room for ${room.left} more`);
  const sink = databaseSink(db);
  const history: NewPost[] = [];
  for (const file of files) {
    let ended = false;
    let records = 0;
    for await (const record of recordsOf(file)) {
      records += 1;
      try {
        if (record.k === "save") {
          const saved = await sink.save(
            { source: record.s, board: record.t },
            record.r,
            record.at,
            {
              snapshot: record.snap,
              incremental: record.inc === true,
              dedupe,
              room,
              history,
            },
          );
          for (const key of Object.keys(NO_STATS) as (keyof SaveStats)[]) stats[key] += saved[key];
          stats.boards += 1;
        } else if (record.k === "fail") {
          stats.closed += await sink.failed(record.s, record.t, record.st, record.at);
          stats.boardsFailed += 1;
        } else if (record.k === "due") {
          await sink.dueAgain(record.s, record.t, record.at);
          stats.dueAgain += 1;
        } else if (record.k === "end") ended = true;
      } catch (error) {
        // One board's bad record (a board dropped from the seeds since) never stops the others.
        stats.errors += 1;
        log.warn("jobs.merge_record_failed", {
          file: path.basename(file),
          kind: record.k,
          source: "s" in record ? record.s : "",
          reason: error instanceof Error ? error.message.slice(0, 200) : "unknown",
        });
      }
    }
    if (!ended) stats.cutShort += 1;
    // The file's new jobs into their history in one write (history.ts noteNewPosts).
    await db.transaction((tx) => noteNewPosts(tx, history.splice(0)));
    progress(`${path.basename(file)}: ${records} records${ended ? "" : ", cut short"}`);
  }
  const tidy = await tidyJobs(db, Date.now(), room.cap);
  stats.expired = tidy.expired;
  stats.aged = tidy.aged;
  stats.trimmed = tidy.trimmed;
  progress(
    `tidied: ${tidy.expired} expired, ${tidy.aged} aged, ${tidy.trimmed} trimmed, ${tidy.texts} old posts dropped`,
  );
  stats.after = await jobRows(db);
  checkRows(stats);
  stats.skills = await refreshSkillWeights(db, Date.now());
  // The workflow's Match index step rebuilds the index once, after the title vectors.
  await noteBoardsRead(db);
  return stats;
}
