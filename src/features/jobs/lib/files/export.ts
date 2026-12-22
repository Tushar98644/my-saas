import { asc, gt, inArray, sql } from "drizzle-orm";
import { foldedIds, repeatGroups } from "./repeats";
import type { Db } from "@/db/client";
import {
  companies,
  companyPageShards,
  companyVisa,
  jobBoards,
  jobHistoryPacks,
  jobPacks,
  jobPosts,
  jobWords,
  skills,
  titles,
} from "@/db/schema";
import {
  boardOfId,
  employmentTypeOf,
  FLAG,
  hash32,
  jobUrlOf,
  levelCode,
  readFlags,
  statedTypeOf,
  toMinutes,
  TYPE_BITS,
} from "@/features/jobs/lib/store/codes";
import { readStoredCounts } from "@/features/jobs/lib/match/match-index";
import {
  coldOf,
  SHOWN_FOR_MS,
  hotFacts,
  OLD_AFTER_MS,
  partJobs,
  saysHybrid,
  type PackJob,
} from "@/features/jobs/lib/store/packs";
import { decodePay, payCodeOf } from "@/features/jobs/lib/facts/pay";
import { packPost } from "@/features/jobs/lib/store/post-bytes";
import { rowsOf } from "@/features/jobs/lib/read/records";
import { SOURCE_INFO } from "@/features/jobs/lib/read/sources";
import { jobSeniority } from "@/features/jobs/lib/match/level";
import { NO_POST } from "@/features/jobs/lib/match/paywall";
import { jobType } from "@/features/jobs/lib/facts/job-type";
import { SENIORITIES, type Seniority } from "@/features/jobs/lib/types";
import { SHARDS } from "@/features/jobs/lib/companies/company-page-files";
import { companyKey } from "@/features/jobs/lib/facts/visa";
import { dataOfScan, rowsOfDocs } from "@/features/board/lib/data";
import { prepareBoard } from "@/features/board/lib/search";
import {
  brotliAside,
  encodeScanAside,
  jsonFile,
  jsonFileAside,
  packEntries,
  type Bundles,
  type CardShard,
  type LinkShard,
  type MetaFile,
  type ScanData,
} from "./format";
import {
  CARD_SHARDS,
  cardShard,
  IMMUTABLE,
  LATEST,
  LINK_SHARDS,
  linkShard,
  paths,
  POINTER_CACHE,
  POST_SHARDS,
  postShard,
  SHARDS_IN_FILE,
  versionOf,
  wordFile,
  WORDS_IN_FILE,
  type Bucket,
  type Bundled,
  type Latest,
} from "./layout";
import { boardFiles } from "./board-export";
import { indexOfId } from "./read";
import { splitScan } from "./regions";
import type { FileSink } from "./sink";

// The daily export (docs/job-files.md): every job young enough to show and what the app reads with it, from the job database to
// files the app reads in place of job_packs, job_words and job_posts. Built whole in memory (about 1 KB a job), then
// checked against the bucket limit, uploaded, and latest.json written last, so a reader never sees half a run.

export type ExportStats = {
  version: string;
  jobs: number;
  files: number;
  bytes: Record<string, number>;
};

type Out = { bucket: Bucket; key: string; bytes: Uint8Array; type: string };

const CHUNK = 2_000;

// Every stored job, by id, with its title code filled in from titles when its part has none yet.
async function allJobs(db: Db): Promise<PackJob[]> {
  const keys = await db
    .select({ board: jobPacks.board, part: jobPacks.part, sig: jobPacks.sig })
    .from(jobPacks)
    .orderBy(asc(jobPacks.board), asc(jobPacks.part));
  const jobs: PackJob[] = [];
  // Fewer than partJobs' cache at a time, so each slice is read once.
  for (let i = 0; i < keys.length; i += 200)
    jobs.push(...(await partJobs(db, keys.slice(i, i + 200))));
  const uncoded = [...new Set(jobs.filter((job) => !job.code?.length).map((job) => job.tid))];
  const codes = new Map<number, Uint8Array>();
  for (let i = 0; i < uncoded.length; i += CHUNK) {
    const rows = await db
      .select({ id: titles.id, code: titles.code })
      .from(titles)
      .where(inArray(titles.id, uncoded.slice(i, i + CHUNK)));
    for (const row of rows) if (row.code?.length) codes.set(row.id, row.code);
  }
  return jobs
    .map((job) => (job.code?.length ? job : { ...job, code: codes.get(job.tid) ?? null }))
    .sort((a, b) => a.id - b.id);
}

async function allPosts(db: Db): Promise<Map<number, Uint8Array>> {
  const out = new Map<number, Uint8Array>();
  let after = -1;
  for (;;) {
    const rows = await db
      .select({ id: jobPosts.id, br: jobPosts.br, text: jobPosts.text })
      .from(jobPosts)
      .where(gt(jobPosts.id, after))
      .orderBy(asc(jobPosts.id))
      .limit(CHUNK);
    for (const row of rows) {
      const br = row.text ? packPost(row.text) : row.br;
      if (br.length > 0) out.set(row.id, br);
    }
    if (rows.length < CHUNK) return out;
    after = rows[rows.length - 1]!.id;
  }
}

async function historyByKey(db: Db): Promise<Map<number, [number, number]>> {
  const out = new Map<number, [number, number]>();
  for (const row of await db.select().from(jobHistoryPacks))
    row.keys.forEach((key, i) => out.set(key, [row.posts[i]!, row.first[i]!]));
  return out;
}

async function companyShards(db: Db): Promise<{ shard: number; data: Uint8Array }[]> {
  try {
    return await db
      .select({ shard: companyPageShards.shard, data: companyPageShards.data })
      .from(companyPageShards);
  } catch {
    // Not built yet on this database.
    return [];
  }
}

function dictionary() {
  const index = new Map<string, number>();
  const list: string[] = [];
  return {
    list,
    of(text: string) {
      let at = index.get(text);
      if (at === undefined) {
        at = list.length;
        list.push(text);
        index.set(text, at);
      }
      return at;
    },
  };
}

// Workday's list gives no level, so what an older rule stored for one of its jobs ("tenant/site/job/...") is only the
// old rule's guess: "mid" or "senior" with no years asked, "junior" for an associate ("Associate Veterinarian"), or a
// level the title no longer says.
const FROM_WORKDAY = /^[^/]+\/[^/]+\/job\//;
const GUESSED: ReadonlySet<Seniority> = new Set(["intern", "lead", "director"]);

// A job's level by today's rules: jobs stored before a rule changed keep their old one until they are read again.
export function levelNow(
  job: Pick<PackJob, "ext" | "title" | "level" | "flags" | "minYears">,
): number {
  if (!job.title) return job.level;
  const internship = employmentTypeOf(job.flags) === "internship";
  const stored = SENIORITIES[job.level] ?? null;
  const guess =
    stored !== null &&
    FROM_WORKDAY.test(job.ext) &&
    (stored === "mid" || stored === "senior"
      ? job.minYears === 0
      : GUESSED.has(stored) || /\bassociate\b/i.test(job.title));
  // Years an older rule read without setting the level by them; from 8 on it also took the employer's own age.
  const senior = stored === "mid" && job.minYears >= 5 && job.minYears < 8;
  const board = guess ? null : senior ? "senior" : stored;
  return levelCode(jobSeniority(job.title, { board, internship }));
}

// Its type the same way: the one stored, corrected or filled by what the title says ("Software Engineer Intern").
export function flagsNow({ title, flags }: Pick<PackJob, "title" | "flags">): number {
  if (!title) return flags;
  const employmentType = jobType(title, statedTypeOf(flags), "");
  return (flags & ~TYPE_BITS) | readFlags({ remote: false, evergreen: false, employmentType });
}

// The scan's arrays from jobs in id order (packs.ts packBoard's hot values).
export function scanOf(jobs: readonly PackJob[]): ScanData {
  const n = jobs.length;
  const company = dictionary();
  const places = dictionary();
  const location = dictionary();
  company.of("");
  places.of("");
  location.of("");
  const skillCount = jobs.reduce((sum, job) => sum + job.skills.length, 0);
  const data: ScanData = {
    n,
    dicts: { company: company.list, places: places.list, location: location.list },
    id: new Float64Array(n),
    board: new Uint16Array(n),
    posted: new Int32Array(n),
    facts: new Int32Array(n),
    occ: new Int32Array(n),
    city: new Int32Array(n),
    grp: new Int32Array(n),
    urlHash: new Int32Array(n),
    company: new Int32Array(n),
    places: new Int32Array(n),
    location: new Int32Array(n),
    skillAt: new Uint32Array(n + 1),
    skills: new Uint16Array(skillCount),
    payMin: new Float32Array(n),
    payMax: new Float32Array(n),
    payCode: new Uint16Array(n),
  };
  let at = 0;
  jobs.forEach((job, i) => {
    data.id[i] = job.id;
    data.board[i] = boardOfId(job.id);
    data.posted[i] = Math.min(job.posted, job.seen);
    data.facts[i] = hotFacts({ ...job, level: levelNow(job), flags: flagsNow(job) });
    data.occ[i] = job.occ;
    data.city[i] = job.city;
    data.grp[i] = job.grp;
    data.urlHash[i] = job.url ? hash32(job.url) : 0;
    data.company[i] = company.of(job.company);
    data.places[i] = places.of(job.oplaces || job.places);
    data.location[i] = location.of(job.city === 0 || saysHybrid(job.location) ? job.location : "");
    data.skillAt[i] = at;
    for (const sid of job.skills) data.skills[at++] = sid;
    const pay = decodePay(job.pay);
    if (pay) {
      data.payMin[i] = pay.min;
      data.payMax[i] = pay.max;
      data.payCode[i] = payCodeOf(pay);
    }
  });
  data.skillAt[n] = at;
  // The database load reads no titles: its scan has no repeats (board.ts then groups each page on its own).
  if (jobs.some((job) => job.title)) data.rep = repeatGroups(jobs);
  return data;
}

const groupBy = <T>(items: readonly T[], key: (item: T) => number) => {
  const out = new Map<number, T[]>();
  for (const item of items) {
    const k = key(item);
    const list = out.get(k);
    if (list) list.push(item);
    else out.set(k, [item]);
  }
  return out;
};

// Precomputed public pages (startup hub, its facets, the hiring report, the company list), read by the daily
// loaders in files mode (public-pages-load.ts) so no page reads the jobs at request time.
export type PagesFile = {
  builtAt: number;
  slices: Record<string, unknown>;
  report: unknown;
  companies: unknown;
};
// `repeats`: the startup jobs the board folds into another row, so the pages count what the board lists.
export type PagesBuilder = (db: Db, now: number, repeats: readonly number[]) => Promise<PagesFile>;

// One value a number, in order, a few being compressed at once: enough for every core, never the whole run in memory.
const AT_ONCE = 8;
async function inOrder<T>(count: number, make: (at: number) => Promise<T>): Promise<T[]> {
  const out = new Array<T>(count);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(AT_ONCE, count) }, async () => {
      while (next < count) {
        const at = next++;
        out[at] = await make(at);
      }
    }),
  );
  return out;
}

export async function exportJobFiles(
  db: Db,
  sink: FileSink,
  options: {
    now: number;
    run: string;
    pages?: PagesBuilder | null;
    log?: (line: string) => void;
    jobDb?: Latest["jobDb"];
  },
): Promise<ExportStats> {
  const { now } = options;
  const log = options.log ?? (() => {});
  const version = versionOf(now, options.run);
  const counts = await readStoredCounts(db);
  const boards = await db.select().from(jobBoards).orderBy(asc(jobBoards.id));
  const boardById = new Map(boards.map((board) => [board.id, board]));
  const stored = await allJobs(db);
  const oldest = toMinutes(now - OLD_AFTER_MS);
  const jobs = stored.filter((job) => Math.min(job.posted, job.seen) >= oldest);
  log(
    `read ${stored.length} jobs on ${boards.length} boards, ${stored.length - jobs.length} too old to show`,
  );
  const history = await historyByKey(db);
  const posts = await allPosts(db);
  if (jobs.length < stored.length) {
    const kept = new Set(jobs.map((job) => job.id));
    for (const id of posts.keys()) if (!kept.has(id)) posts.delete(id);
  }
  const words = rowsOf<{ word: string; docs: Uint8Array }>(
    await db.execute(sql`select word, docs from ${jobWords}`),
  );
  const out: Out[] = [];
  const add = (bucket: Bucket, key: string, bytes: Uint8Array, type = "application/octet-stream") =>
    out.push({ bucket, key, bytes, type });

  // The scan, whole (map, counts, search, rows) and by region (regions.ts: Matches reads only a person's regions).
  const scan = scanOf(jobs);
  const regions = [...splitScan(scan)];
  const regionJobs = Object.fromEntries(regions.map(([file, part]) => [file, part.n]));
  const scans = [
    [paths.scan(version), scan] as const,
    ...regions.map(([file, part]) => [paths.region(version, file), part] as const),
  ];
  const scanFiles = await inOrder(scans.length, (at) => encodeScanAside(scans[at]![1]));
  scans.forEach(([key], at) => add("private", key, scanFiles[at]!));

  // Cards: no link, no board id (a board's link pattern with it is the link) and no word of a post: its first lines are
  // in the board's own rows alone.
  const historyOf = (job: PackJob) => {
    const [posts, first] = history.get(job.dedupe) ?? [
      1,
      job.posted > 0 ? Math.min(job.posted, job.seen) : job.seen,
    ];
    return { posts, first };
  };
  const byCard = groupBy(jobs, (job) => cardShard(job.id));
  const cardFiles = await inOrder(CARD_SHARDS, (shard) => {
    const list = byCard.get(shard) ?? [];
    const card: CardShard = {
      ids: list.map((job) => job.id),
      dedupes: [],
      hashes: [],
      hp: list.map((job) => historyOf(job).posts),
      hf: list.map((job) => historyOf(job).first),
      cold: coldOf(list.map((job) => ({ ...job, url: "", ext: "", opening: "" }))),
    };
    return jsonFileAside(card, 7);
  });
  // Writes a kind's shards SHARDS_IN_FILE to a file; their lengths say where each one lies.
  const bundled = (kind: Bundled, shards: readonly Uint8Array[]): number[] => {
    for (let at = 0; at < shards.length; at += SHARDS_IN_FILE)
      add(
        "private",
        paths.bundle(version, kind, at / SHARDS_IN_FILE),
        Buffer.concat(shards.slice(at, at + SHARDS_IN_FILE)),
      );
    return shards.map((bytes) => bytes.byteLength);
  };
  const bundles: Bundles = {
    per: SHARDS_IN_FILE,
    cards: bundled("cards", cardFiles),
    words: {},
  };

  // Private: apply links and board ids, and feed posts.
  const byLink = groupBy(jobs, (job) => linkShard(job.id));
  const linkFiles = await inOrder(LINK_SHARDS, (shard) => {
    const list = byLink.get(shard) ?? [];
    const links: LinkShard = {
      ids: list.map((job) => job.id),
      ext: list.map((job) => job.ext),
      url: list.map((job) =>
        jobUrlOf(boardById.get(boardOfId(job.id))?.urlTemplate ?? "", job.ext, job.url),
      ),
    };
    return jsonFileAside(links, 7);
  });
  bundles.links = bundled("links", linkFiles);
  const postBoards = new Set<number>();
  const byPost = groupBy([...posts.keys()], postShard);
  const postFiles: Uint8Array[] = [];
  for (let shard = 0; shard < POST_SHARDS; shard++) {
    const ids = byPost.get(shard) ?? [];
    for (const id of ids) postBoards.add(boardOfId(id));
    postFiles.push(packEntries(ids.map((id) => [String(id), posts.get(id)!] as const)));
  }
  bundles.posts = bundled("posts", postFiles);

  // Search postings (packs.ts searchDocs): words by their first two characters; the remote list and each id map apart.
  let docs = 0;
  const maps: Uint8Array[] = [];
  const wordFiles = new Map<string, [string, Uint8Array][]>();
  const plainWords: [string, Uint8Array][] = [];
  for (const row of words) {
    if (row.word === "#n") {
      docs = Buffer.from(row.docs).readInt32BE(0);
      continue;
    }
    if (row.word === "#r") {
      plainWords.push(["_r", row.docs]);
      continue;
    }
    if (row.word.startsWith("#m")) {
      maps[Number(row.word.slice(2))] = row.docs;
      plainWords.push([`_m${row.word.slice(2)}`, row.docs]);
      continue;
    }
    const file = wordFile(row.word);
    const list = wordFiles.get(file);
    if (list) list.push([row.word, row.docs]);
    else wordFiles.set(file, [[row.word, row.docs]]);
  }
  for (const [file, entries] of wordFiles) plainWords.push([file, packEntries(entries)]);
  // By name, so the words a search starts with lie in one bundle.
  plainWords.sort(([a], [b]) => (a < b ? -1 : 1));
  const wordBytes = await inOrder(
    plainWords.length,
    async (at) => [plainWords[at]![0], await brotliAside(plainWords[at]![1])] as const,
  );
  let held: Buffer[] = [];
  let heldBytes = 0;
  let wordBundle = 0;
  const closeBundle = () => {
    if (held.length > 0)
      add("private", paths.wordBundle(version, wordBundle++), Buffer.concat(held));
    held = [];
    heldBytes = 0;
  };
  for (const [file, bytes] of wordBytes) {
    if (heldBytes > 0 && heldBytes + bytes.byteLength > WORDS_IN_FILE) closeBundle();
    bundles.words[file] = [wordBundle, heldBytes, bytes.byteLength];
    held.push(bytes);
    heldBytes += bytes.byteLength;
  }
  closeBundle();

  // Company pages (company-page-shards.ts) hold apply links: private, read by the deploy's build.
  const pageFiles: Uint8Array[] = Array.from({ length: SHARDS }, () => new Uint8Array());
  for (const row of await companyShards(db)) pageFiles[row.shard] = row.data;
  bundles["company-pages"] = bundled("company-pages", pageFiles);

  // Boards' link patterns (a pattern and a board id make a link): private, for matching a pasted link to a job.
  add(
    "private",
    `v/${version}/templates.br`,
    jsonFile(
      boards.filter((board) => board.urlTemplate).map((board) => [board.id, board.urlTemplate]),
    ),
    "application/json",
  );

  if (options.pages) {
    const fresh = toMinutes(now - SHOWN_FOR_MS);
    const repeats = foldedIds(
      scan,
      (row) =>
        scan.posted[row]! >= fresh &&
        (scan.facts[row]! & (FLAG.evergreen | FLAG.copy)) === 0 &&
        boardById.get(scan.board[row]!)?.startup === true,
    );
    log("jobs packed; the public pages next");
    const pages = await options.pages(db, now, repeats);
    add("private", `v/${version}/pages.br`, jsonFile(pages), "application/json");
  }

  // Meta, with the visa facts of the companies the jobs name.
  const names = new Set<string>();
  for (const job of jobs)
    names.add(companyKey(job.company || boardById.get(boardOfId(job.id))?.company || ""));
  const visa = (await db.select().from(companyVisa)).filter((row) => names.has(row.companyKey));
  const skillRows = await db.select().from(skills);

  // The board's own files: the rows it shows, as it reads them.
  const prep = prepareBoard(
    dataOfScan({
      version,
      updatedAt: now,
      scan,
      boardSource: (board) => boardById.get(board)?.source,
      boardCompany: (board) => boardById.get(board)?.company ?? "",
      boardStartup: (board) => boardById.get(board)?.startup === true,
      skillNames: new Map(
        skillRows.flatMap(({ sid, skill }) => (sid === null ? [] : [[sid, skill]])),
      ),
      visa: new Map(
        visa.map((row) => [
          row.companyKey,
          { ukSponsor: row.ukName !== null, h1bYear: row.h1bYear },
        ]),
      ),
    }),
    now,
  );
  const own = await boardFiles(
    prep,
    {
      cardOf: (row) => {
        const job = jobs[row]!;
        const source = boardById.get(boardOfId(job.id))?.source;
        const opening = source && SOURCE_INFO[source].noPost ? NO_POST : job.opening;
        return { title: job.title, location: job.location, opening, ...historyOf(job) };
      },
      docRows: rowsOfDocs(Array.from(maps), (id) => indexOfId(scan.id, id)),
      words: bundles.words,
    },
    inOrder,
  );
  for (const [name, bytes] of own) add("private", `v/${version}/${name}`, bytes);

  const meta: MetaFile = {
    version,
    at: now,
    counts: counts
      ? {
          openJobs: counts.openJobs,
          matchable: counts.matchable,
          checkedAt: counts.checkedAt,
          builtAt: counts.builtAt,
        }
      : { openJobs: 0, matchable: 0, checkedAt: null, builtAt: 0 },
    skills: skillRows.map((row) => [row.skill, row.sid, row.weight]),
    boards: boards.map((board) => [
      board.id,
      board.source,
      board.token,
      board.company,
      board.startup,
      board.yc,
      board.lastFetchedAt,
    ]),
    companies: (await db.select().from(companies)).map((row) => [
      row.board,
      row.company,
      row.name,
      row.city,
      row.roles,
      row.remote,
      row.hybrid,
      row.newest,
    ]),
    visa: visa.map((row) => [row.companyKey, row.ukName !== null, row.h1bYear]),
    words: [...wordFiles.keys()].sort(),
    bundles,
    postBoards: [...postBoards].sort((a, b) => a - b),
    regions: regionJobs,
    docs,
    maps: maps.length,
  };
  add("private", paths.meta(version), jsonFile(meta), "application/json");

  const bytes: Record<string, number> = {};
  for (const file of out) {
    const kind = file.key.split("/")[3]?.replace(/\.br$/, "") ?? "other";
    bytes[kind] = (bytes[kind] ?? 0) + file.bytes.byteLength;
  }
  const total = out.reduce((sum, file) => sum + file.bytes.byteLength, 0);
  await sink.begin(total, out.length);
  log(`uploading ${out.length} files, ${(total / 1024 ** 2).toFixed(1)} MB`);
  // Biggest first, so the slow uploads start early.
  await Promise.all(
    [...out]
      .sort((a, b) => b.bytes.byteLength - a.bytes.byteLength)
      .map((file) =>
        sink.put(file.bucket, file.key, file.bytes, { type: file.type, cache: IMMUTABLE }),
      ),
  );
  const latest: Latest = {
    version,
    at: now,
    builtAt: counts?.builtAt ?? 0,
    jobs: jobs.length,
    closed: true,
    ...(options.jobDb ? { jobDb: options.jobDb } : {}),
  };
  await sink.put("public", LATEST, Buffer.from(JSON.stringify(latest)), {
    type: "application/json",
    cache: POINTER_CACHE,
  });
  return { version, jobs: jobs.length, files: out.length + 1, bytes };
}
