import { readFile } from "node:fs/promises";
import path from "node:path";
import type { RoleGate } from "@/features/jobs/lib/match/role-gate";
import { boardOfId } from "@/features/jobs/lib/store/codes";
import { jobsOfCold, type PackJob } from "@/features/jobs/lib/store/packs";
import { log } from "@/lib/log";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";
import { httpRead } from "@/lib/r2/http";
import {
  readJsonFile,
  scanFrom,
  unbrotli,
  unpackEntries,
  type Bundles,
  type CardShard,
  type LinkShard,
  type MetaFile,
  type ScanData,
} from "./format";
import { mergeScans, regionFilesFor } from "./regions";
import { workCellsFor } from "./work-scans";
import {
  bucketName,
  CARD_SHARDS,
  cardShard,
  DEFAULT_DATA_URL,
  jobFilesOn,
  LATEST,
  linkShard,
  paths,
  postShard,
  OLD_SHARDS_IN_FILE,
  wordFile,
  type Bucket,
  type Bundled,
  type Latest,
} from "./layout";

export type FilePart = { from: number; length: number };
export type FileSource = {
  pub(key: string, part?: FilePart, fresh?: boolean): Promise<Buffer | null>;
  opened?(key: string, closed: boolean): Promise<Buffer | null>;
  // Null when this server has no read key.
  priv: ((key: string, part?: FilePart) => Promise<Buffer | null>) | null;
};

async function readLocal(file: string): Promise<Buffer | null> {
  try {
    return await readFile(file);
  } catch (error) {
    if ((error as { code?: string }).code === "ENOENT") return null;
    throw error;
  }
}

function partOf(bytes: Buffer, { from, length }: FilePart): Buffer {
  if (bytes.byteLength < from + length) throw new Error("Job file part: past the end of its file");
  return bytes.subarray(from, from + length);
}

export function sourceFromEnv(): FileSource {
  const dir = process.env.JOB_FILES_DIR?.trim();
  if (dir) {
    const root = path.resolve(dir);
    // An argument: named inside the join, it makes the build pack our public/ with every page.
    const local = (folder: Bucket) => (key: string) => readLocal(path.join(root, folder, key));
    const open = local("public");
    return {
      pub: async (key, part) => {
        const bytes = await open(key);
        return bytes && part ? partOf(bytes, part) : bytes;
      },
      priv: local("private"),
    };
  }
  const base = (process.env.JOBS_DATA_URL?.trim() || DEFAULT_DATA_URL).replace(/\/$/, "");
  const config = r2ConfigFromEnv("read");
  const client = config ? new R2Client(config) : null;
  return {
    async opened(key, closed) {
      if (closed)
        return client ? client.get(bucketName("private"), key, { unbrotli: true }) : noKey();
      const reply = await httpRead(`${base}/${key}`, { unbrotli: true });
      if (reply.status === 404) return null;
      if (reply.status !== 200) throw new Error(`Job file ${key}: ${reply.status}`);
      return reply.body;
    },
    async pub(key, part, fresh = key === LATEST && onGitHub()) {
      const range = part ? `bytes=${part.from}-${part.from + part.length - 1}` : "";
      // The CDN may hold yesterday's pointer for a minute, so a fresh read goes past its copy.
      const past = fresh ? `?at=${Date.now()}` : "";
      const reply = await httpRead(`${base}/${key}${past}`, range ? { headers: { range } } : {});
      if (reply.status === 404) return null;
      // A CDN may answer a range with the whole file.
      if (reply.status === 200) return part ? partOf(reply.body, part) : reply.body;
      if (reply.status !== 206 || reply.body.byteLength !== part?.length)
        throw new Error(`Job file ${key}: ${reply.status}`);
      return reply.body;
    },
    priv: client ? (key, part) => client.get(bucketName("private"), key, { part }) : null,
  };
}

function noKey(): never {
  throw new Error(
    "The job files are private: set R2_READ_ACCESS_KEY_ID and R2_READ_SECRET_ACCESS_KEY",
  );
}

async function runFile(closed: boolean, key: string, part?: FilePart): Promise<Buffer | null> {
  const files = src();
  if (!closed) return files.pub(key, part);
  const bytes = await (files.priv ?? noKey)(key, part);
  return bytes && part && bytes.byteLength !== part.length ? partOf(bytes, part) : bytes;
}

const onGitHub = () => process.env.GITHUB_ACTIONS === "true";

let source: FileSource | null = null;
const src = () => (source ??= sourceFromEnv());

const PARALLEL = 32;
let running = 0;
const waiting: (() => void)[] = [];
export async function limited<T>(run: () => Promise<T>): Promise<T> {
  if (running < PARALLEL) running++;
  else await new Promise<void>((resolve) => waiting.push(resolve));
  try {
    return await run();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

export class Lru<V> {
  private readonly map = new Map<string, Promise<V>>();
  constructor(public max: number) {}
  get(key: string, load: () => Promise<V>): Promise<V> {
    const hit = this.map.get(key);
    if (hit) {
      this.map.delete(key);
      this.map.set(key, hit);
      return hit;
    }
    const value = load();
    value.catch(() => this.map.delete(key));
    this.map.set(key, value);
    if (this.map.size > this.max) this.map.delete(this.map.keys().next().value!);
    return value;
  }
  clear() {
    this.map.clear();
  }
}

export type BoardInfo = {
  id: number;
  source: string;
  token: string;
  company: string;
  startup: boolean;
  yc: string | null;
  lastFetchedAt: number | null;
};

export type JobRun = {
  version: string;
  closed: boolean;
  meta: MetaFile;
  boards: Map<number, BoardInfo>;
  skillIds: Map<string, number>;
  skillWeights: Map<string, number>;
  skillNames: Map<number, string>;
  postBoards: Set<number>;
  wordFiles: string[];
};

export type JobFiles = JobRun & {
  scan: ScanData;
  indexOf(id: number): number;
  copiesOf(board: number, grp: number): readonly number[];
};

const POINTER_MS = 60_000;
const REGION_SETS = 8;
let pointer: { at: number; latest: Latest } | null = null;
type Loaded = {
  version: string;
  closed: boolean;
  run: Promise<JobRun>;
  full: Promise<JobFiles> | null;
  regionScans: Map<string, Promise<ScanData>>;
  regionSets: Map<string, Promise<JobFiles>>;
};
let current: Loaded | null = null;

let asking: Promise<Latest> | null = null;
function readLatest(now: number): Promise<Latest> {
  if (pointer && (onGitHub() || now - pointer.at < POINTER_MS))
    return Promise.resolve(pointer.latest);
  if (asking) return asking;
  const asked = askLatest(now).finally(() => {
    if (asking === asked) asking = null;
  });
  asking = asked;
  return asked;
}

// Asks the bucket itself: this server's copy and the CDN's are up to a minute old each.
export async function askForNewest(): Promise<void> {
  const bytes = await src().pub(LATEST, undefined, true);
  if (!bytes) throw new Error("No latest.json: the job files were never exported");
  pointer = { at: Date.now(), latest: JSON.parse(bytes.toString("utf8")) as Latest };
}

export const newestVersion = async (): Promise<string> => (await readLatest(Date.now())).version;

export const jobsMadeAt = async (): Promise<number | null> =>
  jobFilesOn() ? (await readLatest(Date.now())).at : null;

export type WordRun = Pick<JobRun, "version" | "closed" | "wordFiles"> & {
  meta: Pick<MetaFile, "bundles">;
};
export type RunFiles = {
  version: string;
  read(name: string, part?: FilePart): Promise<Buffer | null>;
  words(places: Bundles["words"]): WordRun;
};
export async function newestFiles(): Promise<RunFiles> {
  const latest = await readLatest(Date.now());
  const { version } = latest;
  const closed = latest.closed === true;
  return {
    version,
    read: (name, part) => runFile(closed, `v/${version}/${name}`, part),
    words: (places) => ({
      version,
      closed,
      wordFiles: Object.keys(places),
      meta: { bundles: { cards: [], words: places } },
    }),
  };
}

async function askLatest(now: number): Promise<Latest> {
  try {
    const bytes = await src().pub(LATEST);
    if (!bytes) throw new Error("No latest.json: the job files were never exported");
    pointer = { at: now, latest: JSON.parse(bytes.toString("utf8")) as Latest };
  } catch (error) {
    if (!pointer) throw error;
    log.warn("job_files.latest_failed", {}, error);
    pointer = { at: now, latest: pointer.latest };
  }
  return pointer.latest;
}

function runOf(meta: MetaFile, closed: boolean): JobRun {
  const boards = new Map<number, BoardInfo>(
    meta.boards.map(([id, source, token, company, startup, yc, lastFetchedAt]) => [
      id,
      { id, source, token, company, startup, yc, lastFetchedAt },
    ]),
  );
  const skillIds = new Map<string, number>();
  const skillWeights = new Map<string, number>();
  const skillNames = new Map<number, string>();
  for (const [skill, sid, weight] of meta.skills) {
    if (sid !== null) {
      skillIds.set(skill, sid);
      skillNames.set(sid, skill);
    }
    if (weight !== null) skillWeights.set(skill, weight);
  }
  return {
    version: meta.version,
    closed,
    meta,
    boards,
    skillIds,
    skillWeights,
    skillNames,
    postBoards: new Set(meta.postBoards),
    wordFiles: meta.words,
  };
}

export function indexOfId(ids: Float64Array, id: number): number {
  let lo = 0;
  let hi = ids.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const value = ids[mid]!;
    if (value === id) return mid;
    if (value < id) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

function withScan(run: JobRun, scan: ScanData): JobFiles {
  let groups: Map<string, number[]> | null = null;
  // A merged region scan is not in id order, so its rows by id come from a map.
  let sorted: boolean | null = null;
  let rowById: Map<number, number> | null = null;
  return {
    ...run,
    scan,
    indexOf(id) {
      if (sorted === null) {
        sorted = true;
        for (let i = 1; i < scan.n && sorted; i++) sorted = scan.id[i - 1]! < scan.id[i]!;
      }
      if (!sorted) {
        if (!rowById) {
          rowById = new Map();
          for (let i = 0; i < scan.n; i++) rowById.set(scan.id[i]!, i);
        }
        return rowById.get(id) ?? -1;
      }
      return indexOfId(scan.id, id);
    },
    copiesOf(board, grp) {
      if (!groups) {
        groups = new Map();
        for (let i = 0; i < scan.n; i++) {
          if ((scan.facts[i]! & 16) === 0) continue;
          const key = `${scan.board[i]}:${scan.grp[i]}`;
          const list = groups.get(key);
          if (list) list.push(i);
          else groups.set(key, [i]);
        }
      }
      return groups.get(`${board}:${grp}`) ?? [];
    },
  };
}

async function readScan(
  closed: boolean,
  key: string,
  what: Record<string, unknown>,
  part?: FilePart,
): Promise<ScanData> {
  const started = performance.now();
  const files = src();
  const bytes =
    files.opened && !part
      ? await files.opened(key, closed)
      : await runFile(closed, key, part).then((file) => file && unbrotli(file));
  if (!bytes) throw new Error(`Job file ${key} is missing`);
  const scan = scanFrom(bytes);
  log.info("job_files.loaded", {
    ...what,
    jobs: scan.n,
    ms: Math.round(performance.now() - started),
    bytes: bytes.byteLength,
  });
  return scan;
}

function kept<T>(map: Map<string, Promise<T>>, key: string, load: () => Promise<T>): Promise<T> {
  const hit = map.get(key);
  if (hit) return hit;
  const value = load();
  value.catch(() => map.delete(key));
  map.set(key, value);
  return value;
}

export async function jobRun(now = Date.now(), whole = false): Promise<JobRun> {
  const latest = await readLatest(now);
  if (current?.version === latest.version) return current.run;
  const version = latest.version;
  const closed = latest.closed === true;
  const run = (async () => {
    const metaBytes = await runFile(closed, paths.meta(version));
    if (!metaBytes) throw new Error(`Job files ${version} are incomplete`);
    return runOf(readJsonFile<MetaFile>(metaBytes), closed);
  })();
  const previous = current;
  current = { version, closed, run, full: null, regionScans: new Map(), regionSets: new Map() };
  if (whole) void wholeOf(current);
  try {
    const loaded = await run;
    cards.clear();
    texts.clear();
    links.clear();
    posts.clear();
    words.clear();
    return loaded;
  } catch (error) {
    current = previous;
    if (previous) {
      log.warn("job_files.load_failed", { version }, error);
      return previous.run;
    }
    throw error;
  }
}

async function loadedFor(now: number, whole = false): Promise<{ run: JobRun; loaded: Loaded }> {
  const run = await jobRun(now, whole);
  const loaded =
    current?.version === run.version
      ? current
      : {
          version: run.version,
          closed: run.closed,
          run: Promise.resolve(run),
          full: null,
          regionScans: new Map(),
          regionSets: new Map(),
        };
  return { run, loaded };
}

export async function jobFiles(now = Date.now()): Promise<JobFiles> {
  return wholeOf((await loadedFor(now, true)).loaded);
}

function wholeOf(loaded: Loaded): Promise<JobFiles> {
  if (!loaded.full) {
    const { version } = loaded;
    const full = Promise.all([
      loaded.run,
      readScan(loaded.closed, paths.scan(version), { version }),
    ]).then(([run, scan]) => withScan(run, scan));
    full.catch(() => {
      if (loaded.full === full) loaded.full = null;
    });
    loaded.full = full;
  }
  return loaded.full;
}

// Must give the same answers as jobFiles() for that place list (match-index.ts).
export async function regionFiles(
  accepted: readonly string[] | null,
  now = Date.now(),
): Promise<JobFiles> {
  const { run, loaded } = await loadedFor(now);
  const counts = run.meta.regions;
  const files = counts ? regionFilesFor(accepted) : null;
  if (!files || loaded.full) return jobFiles(now);
  const present = files.filter((file) => (counts![file] ?? 0) > 0);
  const key = present.join(",");
  return regionSet(loaded, key, async () => {
    const scans = await Promise.all(
      present.map((file) =>
        kept(loaded.regionScans, file, () =>
          readScan(run.closed, paths.region(run.version, file), {
            version: run.version,
            region: file,
          }),
        ),
      ),
    );
    return withScan(run, mergeScans(scans));
  });
}

function regionSet(loaded: Loaded, key: string, load: () => Promise<JobFiles>): Promise<JobFiles> {
  const value = kept(loaded.regionSets, key, load);
  if (loaded.regionSets.size > REGION_SETS)
    loaded.regionSets.delete(loaded.regionSets.keys().next().value!);
  return value;
}

export type Wanted = { places: readonly string[] | null; gate?: RoleGate | null };

export async function matchingFiles({ places, gate }: Wanted, now = Date.now()): Promise<JobFiles> {
  const { run, loaded } = await loadedFor(now);
  const { work } = run.meta;
  if (!gate || !work || loaded.full) return regionFiles(places, now);
  const kinds = workCellsFor(gate, Object.keys(work));
  return regionSet(loaded, `work:${kinds.join(",")}`, async () => {
    const scans = kinds.map((kind) => {
      const [from, length] = work[kind]!;
      return readScan(
        run.closed,
        paths.work(run.version),
        { version: run.version, work: kind },
        { from, length },
      );
    });
    return withScan(run, mergeScans(await Promise.all(scans)));
  });
}

// The drop of the job tables waits for this stamp (scripts/db/jobs-cutover.ts).
export async function stampServed(): Promise<void> {
  if (process.env.NODE_ENV !== "production" || process.env.JOB_FILES_DIR?.trim()) return;
  let version = "";
  try {
    ({ version } = await jobRun());
    const [{ getDb }, { jobFilesState }, { and, eq, isNull }] = await Promise.all([
      import("@/db/client"),
      import("@/db/schema"),
      import("drizzle-orm"),
    ]);
    await (
      await getDb()
    )
      .update(jobFilesState)
      .set({ servedAt: Date.now() })
      .where(and(eq(jobFilesState.version, version), isNull(jobFilesState.servedAt)));
  } catch (error) {
    log.warn("job_files.stamp_failed", { version }, error);
  }
}

type Card = { job: PackJob; hp: number; hf: number };
const cards = new Lru<Map<number, Card>>(600);
const texts = new Lru<TextShard>(1_500);
const links = new Lru<Map<number, [string, string]>>(400);
const posts = new Lru<Map<number, Uint8Array>>(200);
const words = new Lru<Map<string, Uint8Array> | Uint8Array>(300);

function spotOf(
  sizes: readonly number[],
  shard: number,
  per = OLD_SHARDS_IN_FILE,
): { file: number; part: FilePart } {
  const file = Math.floor(shard / per);
  const part = { from: 0, length: sizes[shard]! };
  for (let before = file * per; before < shard; before++) part.from += sizes[before]!;
  return { file, part };
}

export async function privateShard(
  { version, meta }: JobRun,
  kind: Exclude<Bundled, "cards">,
  shard: number,
): Promise<Buffer | null> {
  const read = src().priv;
  if (!read) return null;
  const sizes = meta.bundles?.[kind];
  if (!sizes) return read(paths.shard(version, kind, shard));
  const { file, part } = spotOf(sizes, shard, meta.bundles?.per);
  if (part.length === 0) return null;
  const bytes = await read(paths.bundle(version, kind, file), part);
  return bytes && (bytes.byteLength === part.length ? bytes : partOf(bytes, part));
}

let everyCard = false;
const cardFiles = new Lru<Buffer | null>(CARD_SHARDS / OLD_SHARDS_IN_FILE);
async function cardBytes({ version, closed, meta }: JobRun, shard: number): Promise<Buffer | null> {
  const sizes = meta.bundles?.cards;
  if (!sizes) return runFile(closed, paths.card(version, shard));
  const { file, part } = spotOf(sizes, shard, meta.bundles?.per);
  const key = paths.bundle(version, "cards", file);
  if (!everyCard) return runFile(closed, key, part);
  const whole = await cardFiles.get(key, () => runFile(closed, key));
  return whole && partOf(whole, part);
}

function cardShardOf(run: JobRun, shard: number) {
  return cards.get(`${run.version}:${shard}`, () =>
    limited(async () => {
      const bytes = await cardBytes(run, shard);
      const out = new Map<number, Card>();
      if (!bytes) return out;
      const card = readJsonFile<CardShard>(bytes);
      jobsOfCold(card.cold, { ids: card.ids, dedupes: card.dedupes, hashes: card.hashes }).forEach(
        (job, i) => out.set(job.id, { job, hp: card.hp[i]!, hf: card.hf[i]! }),
      );
      return out;
    }),
  );
}

export type CardText = { title: string; location: string; posts: number; first: number };
type TextShard = { row: Map<number, number>; title: string[]; location: string[] } & Pick<
  CardShard,
  "hp" | "hf"
>;
function textShardOf(run: JobRun, shard: number): Promise<TextShard> {
  return texts.get(`${run.version}:${shard}`, () =>
    limited(async () => {
      const bytes = await cardBytes(run, shard);
      if (!bytes) return { row: new Map(), title: [], location: [], hp: [], hf: [] };
      const { ids, cold, hp, hf } = readJsonFile<CardShard>(bytes);
      const row = new Map(ids.map((id, i) => [id, i]));
      return { row, title: cold.title, location: cold.location, hp, hf };
    }),
  );
}
export async function fileCards(ids: readonly number[]): Promise<Map<number, CardText>> {
  const run = await jobRun();
  const byShard = new Map<number, number[]>();
  for (const id of ids) {
    const shard = cardShard(id);
    const list = byShard.get(shard);
    if (list) list.push(id);
    else byShard.set(shard, [id]);
  }
  const out = new Map<number, CardText>();
  await Promise.all(
    [...byShard].map(async ([shard, wanted]) => {
      const { row, title, location, hp, hf } = await textShardOf(run, shard);
      for (const id of wanted) {
        const i = row.get(id);
        if (i !== undefined)
          out.set(id, { title: title[i]!, location: location[i]!, posts: hp[i]!, first: hf[i]! });
      }
    }),
  );
  return out;
}

// For scripts only: about 200 bytes a job is too much for a server.
export function keepEveryCard(): void {
  everyCard = true;
  texts.max = CARD_SHARDS;
}

let warnedNoKey = false;
function linkShardOf(run: JobRun, shard: number) {
  if (!src().priv) {
    if (!warnedNoKey) log.warn("job_files.no_read_key", {});
    warnedNoKey = true;
    return Promise.resolve(new Map<number, [string, string]>());
  }
  return links.get(`${run.version}:${shard}`, () =>
    limited(async () => {
      const bytes = await privateShard(run, "links", shard);
      const out = new Map<number, [string, string]>();
      if (!bytes) return out;
      const file = readJsonFile<LinkShard>(bytes);
      file.ids.forEach((id, i) => out.set(id, [file.ext[i]!, file.url[i]!]));
      return out;
    }),
  );
}

function postShardOf(run: JobRun, shard: number) {
  return posts.get(`${run.version}:${shard}`, () =>
    limited(async () => {
      const bytes = await privateShard(run, "posts", shard);
      const out = new Map<number, Uint8Array>();
      if (bytes) for (const [id, br] of unpackEntries(bytes)) out.set(Number(id), br);
      return out;
    }),
  );
}

const shardsOf = (ids: readonly number[], shardOf: (id: number) => number) => [
  ...new Set(ids.map(shardOf)),
];

export type FileJob = PackJob & { history: { posts: number; first: number } };

export async function fileLinks(ids: readonly number[]): Promise<Map<number, [string, string]>> {
  if (ids.length === 0) return new Map();
  const run = await jobRun();
  const out = new Map<number, [string, string]>();
  for (const map of await Promise.all(
    shardsOf(ids, linkShard).map((shard) => linkShardOf(run, shard)),
  ))
    for (const id of ids) if (map.has(id)) out.set(id, map.get(id)!);
  return out;
}

export async function fileJobsByIds(
  ids: readonly number[],
  { withLinks = true }: { withLinks?: boolean } = {},
): Promise<FileJob[]> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];
  const run = await jobRun();
  const [cardMaps, link] = await Promise.all([
    Promise.all(shardsOf(unique, cardShard).map((shard) => cardShardOf(run, shard))),
    withLinks ? fileLinks(unique) : null,
  ]);
  const found = new Map<number, Card>();
  for (const map of cardMaps) for (const id of unique) if (map.has(id)) found.set(id, map.get(id)!);
  return unique.flatMap((id) => {
    const card = found.get(id);
    if (!card) return [];
    const [ext, url] = link?.get(id) ?? ["", ""];
    // A copy: the cached job is shared between requests.
    return [{ ...card.job, ext, url, history: { posts: card.hp, first: card.hf } }];
  });
}

export async function filePosts(ids: readonly number[]): Promise<Map<number, Uint8Array>> {
  const run = await jobRun();
  const wanted = ids.filter((id) => run.postBoards.has(boardOfId(id)));
  const out = new Map<number, Uint8Array>();
  for (const map of await Promise.all(
    shardsOf(wanted, postShard).map((shard) => postShardOf(run, shard)),
  ))
    for (const id of wanted) if (map.has(id)) out.set(id, map.get(id)!);
  return out;
}

function wordFileBytes({ version, closed, meta }: WordRun, file: string): Promise<Buffer | null> {
  if (!meta.bundles) return runFile(closed, paths.words(version, file));
  const spot = meta.bundles.words[file];
  if (!spot) return Promise.resolve(null);
  const [bundle, from, length] = spot;
  return runFile(closed, paths.wordBundle(version, bundle), { from, length });
}

async function wordEntries(run: WordRun, file: string): Promise<Map<string, Uint8Array>> {
  const value = await words.get(`${run.version}:${file}`, () =>
    limited(async () => {
      const bytes = await wordFileBytes(run, file);
      return bytes ? unpackEntries(unbrotli(bytes)) : new Map<string, Uint8Array>();
    }),
  );
  return value as Map<string, Uint8Array>;
}

export async function specialDocs(run: JobRun, file: string): Promise<Uint8Array | null> {
  const value = await words.get(`${run.version}:${file}`, () =>
    limited(async () => {
      const bytes = await wordFileBytes(run, file);
      return bytes ? new Uint8Array(unbrotli(bytes)) : new Uint8Array(0);
    }),
  );
  const bytes = value as Uint8Array;
  return bytes.byteLength > 0 ? bytes : null;
}

export async function postingsFor(run: WordRun, word: string): Promise<Uint8Array[]> {
  const head = wordFile(word);
  const files =
    [...word].length >= 2
      ? [head].filter((file) => run.wordFiles.includes(file))
      : run.wordFiles.filter((file) => file.startsWith(head));
  const out: Uint8Array[] = [];
  for (const entries of await Promise.all(files.map((file) => wordEntries(run, file))))
    for (const [key, docs] of entries) if (key.startsWith(word)) out.push(docs);
  return out;
}

export const privateObject = (key: string): Promise<Buffer | null> =>
  src().priv?.(key) ?? Promise.resolve(null);

export async function privateFile(name: string): Promise<Buffer | null> {
  const read = src().priv;
  if (!read) return null;
  const run = await jobRun();
  return read(`v/${run.version}/${name}`);
}

// Overwritten in place, so each is kept only for a while, a missing one too.
const KEPT_MS = 3_600_000;
const outside = new Map<string, { at: number; bytes: Promise<Buffer | null> }>();
function keep(key: string, ms: number, read: () => Promise<Buffer | null>): Promise<Buffer | null> {
  const hit = outside.get(key);
  if (hit && Date.now() - hit.at < ms) return hit.bytes;
  const entry = { at: Date.now(), bytes: limited(read) };
  entry.bytes.catch(() => {
    if (outside.get(key) === entry) outside.delete(key);
  });
  outside.set(key, entry);
  return entry.bytes;
}
export const keptPublicFile = (key: string, ms = KEPT_MS): Promise<Buffer | null> =>
  keep(`public:${key}`, ms, () => src().pub(key));
export async function keptPrivateFile(
  key: string,
  ms = KEPT_MS,
): Promise<Buffer | null | undefined> {
  const read = src().priv;
  return read ? keep(`private:${key}`, ms, () => read(key)) : undefined;
}

export const readPagesFile = <T>(bytes: Uint8Array): T => readJsonFile<T>(bytes);

export function resetJobFiles(next: FileSource | null = null): void {
  source = next;
  pointer = null;
  asking = null;
  current = null;
  everyCard = false;
  cardFiles.clear();
  cards.clear();
  texts.clear();
  links.clear();
  posts.clear();
  words.clear();
  outside.clear();
  warnedNoKey = false;
}
