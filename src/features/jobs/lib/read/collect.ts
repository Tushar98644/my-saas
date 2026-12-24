import { appendFileSync, createReadStream, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import type { Db } from "@/db/client";
import { log } from "@/lib/log";
import { noteNewPosts, type NewPost } from "../store/history";
import { databaseSink, refreshVisaIfDue, type IngestSink } from "./ingest";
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
import type { RawJob } from "./parsers";
import type { BoardSeed, JobSourceId } from "../types";

// Each collector owns its hosts, so every host's pace holds inside one process.

// In the order files are saved: the longest read is last, so little is left to save after it.
export const COLLECTORS = [1, 2, 3, 4, 6, 7, 5] as const;
export type CollectorId = (typeof COLLECTORS)[number];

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
  personio: 7,
  teamtailor: 3,
  homerun: 3,
  jazzhr: 7,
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
  google: 6,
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

export const collects =
  (id: CollectorId) =>
  (source: JobSourceId, token: string): boolean =>
    collectorOf(source, token) === id;

type SaveRecord = {
  k: "save";
  s: JobSourceId;
  t: string;
  at: number;
  snap: boolean;
  inc?: boolean;
  in?: readonly [number, number];
  r: ReadyJob[];
};
type FailRecord = { k: "fail"; s: JobSourceId; t: string; st: "not_found" | "failed"; at: number };
type DueRecord = { k: "due"; s: JobSourceId; t: string; at: number };
type EndRecord = { k: "end"; c: number; at: number; stats: Record<string, number> };
export type CollectRecord = SaveRecord | FailRecord | DueRecord | EndRecord;

const NO_STATS: SaveStats = { added: 0, updated: 0, seen: 0, duplicates: 0, closed: 0, skipped: 0 };

// Bun lets garbage grow with the machine's memory: clearing it first halves what a long list needs.
const LONG_LIST = 5_000;
const clearGarbage = () => (globalThis as { Bun?: { gc: (now: boolean) => void } }).Bun?.gc(true);

// Never a post's text, which was two thirds of the merge's time and most of the files.
export function fileSink(db: Db, file: string): IngestSink {
  const write = (record: CollectRecord) => appendFileSync(file, `${JSON.stringify(record)}\n`);
  return {
    async save(scope, raws, now, { snapshot, incremental, within }) {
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
      const ready = (raw: RawJob): ReadyJob => {
        const held = stored.get(raw.externalId);
        if (raw.listingOnly ? held !== undefined : held === contentHash(raw))
          return { ...raw, text: "", listingOnly: true };
        if (!raw.title.trim()) return { ...raw, text: "" };
        const { description, ...job } = normalizeJob(raw, now, shared, chars);
        const post = description ? packPost(description).toString("base64") : undefined;
        return { ...raw, text: "", done: { ...job, description: "", post } };
      };
      const r: ReadyJob[] = [];
      for (const raw of raws) {
        r.push(ready(raw));
        // A long list takes minutes to work out: the other boards' requests must not time out meanwhile.
        if (r.length % 50 === 0) await new Promise((resolve) => setImmediate(resolve));
      }
      write({
        k: "save",
        s: scope.source,
        t: scope.board,
        at: now,
        snap: snapshot,
        ...(incremental ? { inc: true } : {}),
        ...(within ? { in: within } : {}),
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
      log.warn("jobs.collect_bad_line", { file: path.basename(file) });
    }
  }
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
  before: number;
  after: number;
};

// The merge's sums don't meet, so what it left must be neither saved nor exported (refuseJobDb).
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

export async function applyCollected(
  db: Db,
  files: Iterable<string> | AsyncIterable<string>,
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
    files: 0,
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
  for await (const file of files) {
    stats.files += 1;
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
              within: record.in,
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
  await noteBoardsRead(db);
  return stats;
}
