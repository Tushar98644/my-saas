// Where the job files live (docs/job-files.md): every day's files under v/<day>/<run>/, which both buckets delete
// after 3 days. Private (otto-jobs-private, read only by the server with the read key): every job file, since the scan
// and the cards together are the whole job list, one download for a scraper; apply links and feed posts are for Pro
// alone (src/features/jobs/lib/match/paywall.ts). Public (otto-jobs, served at JOBS_DATA_URL): what a browser reads
// itself, the ready answers, finished pages and logos, and one small pointer, latest.json, outside the runs.

export const CARD_SHARDS = 8_192;
// Shards are stored 128 to a file (and the word files in files of about 1 MB), read by byte range: R2's free plan
// counts every file written, and one file a shard was 12,000 writes a run. A run says its own number (format.ts
// Bundles.per); those that don't have 32.
export const SHARDS_IN_FILE = 128;
export const OLD_SHARDS_IN_FILE = 32;
export const WORDS_IN_FILE = 1024 * 1024;
export const LINK_SHARDS = 256;
export const POST_SHARDS = 256;

// A job id's low bits are a hash of its board's own id (codes.ts listingId), so they spread jobs evenly.
// Never negative: ids below 0 (boards above 32,767, codes.ts) land in the same shard range.
const shardOf = (id: number, shards: number) => ((id % shards) + shards) % shards;
export const cardShard = (id: number) => shardOf(id, CARD_SHARDS);
export const linkShard = (id: number) => shardOf(id, LINK_SHARDS);
export const postShard = (id: number) => shardOf(id, POST_SHARDS);

export const LATEST = "latest.json";
export const IMMUTABLE = "public, max-age=31536000, immutable";
export const POINTER_CACHE = "public, max-age=60";

export type Bucket = "public" | "private";
// The files kept in shards, each kind a folder.
export type Bundled = "cards" | "links" | "posts" | "company-pages";

export const paths = {
  meta: (version: string) => `v/${version}/meta.br`,
  scan: (version: string) => `v/${version}/scan.br`,
  // regions.ts: one region's (or the shared file's) part of the scan.
  region: (version: string, file: string) => `v/${version}/scan/${file}.br`,
  // work-scans.ts: the openings of each kind of work, one part after another (format.ts MetaFile.work).
  work: (version: string) => `v/${version}/scan/work.bin`,
  card: (version: string, shard: number) => `v/${version}/cards/${shard}.br`,
  words: (version: string, file: string) => `v/${version}/words/${file}.br`,
  // Bundles (format.ts Bundles); card, words and shard are the single files of runs written before them.
  bundle: (version: string, kind: Bundled, file: number) => `v/${version}/${kind}/b${file}.bin`,
  shard: (version: string, kind: Bundled, shard: number) => `v/${version}/${kind}/${shard}.br`,
  wordBundle: (version: string, file: number) => `v/${version}/words/b${file}.bin`,
};

// latest.json: which run's files to read.
export type Latest = {
  version: string;
  // When the export ran and when the match index it read was built (epoch ms).
  at: number;
  builtAt: number;
  jobs: number;
  // Every file of the run is in the private bucket; runs before 2026-12-22 had the scan, cards, words and meta public.
  closed?: true;
  // Set when the daily workflow's own job database wrote the run (docs/job-files.md): runs counts the runs that
  // began from its archive in R2 since the bootstrap (0 on the bootstrap run). Absent: the jobs came from DATABASE_URL.
  jobDb?: { kind: "ci"; runs: number };
};

// A run's folder: its day (the lifecycle rule's prefix) and a run id, so a second run the same day never overwrites
// files a CDN may already keep as immutable.
export function versionOf(now: number, run: string): string {
  const day = new Date(now).toISOString().slice(0, 10);
  return `${day}/${run.replace(/[^a-z0-9-]/gi, "").slice(0, 24) || "r"}`;
}

// The word file a search word's postings are in: its first two characters, as hex of their UTF-8 bytes.
export function wordFile(word: string): string {
  return Buffer.from([...word].slice(0, 2).join(""), "utf8").toString("hex");
}

export const DEFAULT_PUBLIC_BUCKET = "otto-jobs";
export const DEFAULT_PRIVATE_BUCKET = "otto-jobs-private";
export const DEFAULT_DATA_URL = "https://data.ottosensei.com";

export const bucketName = (bucket: Bucket) =>
  bucket === "public"
    ? process.env.R2_PUBLIC_BUCKET?.trim() || DEFAULT_PUBLIC_BUCKET
    : process.env.R2_PRIVATE_BUCKET?.trim() || DEFAULT_PRIVATE_BUCKET;

// The app reads jobs from the files (not job_packs) when JOBS_FROM_FILES is 1. JOB_FILES_DIR points it at a local
// folder (bun scripts/jobs/jobs-export.ts --local) in place of R2.
export const jobFilesOn = () => process.env.JOBS_FROM_FILES?.trim() === "1";

// Private: the slugs whose English page is up, which is what the site may link to and list for search engines.
export const LIVE_PAGES = "company-html/live.br";
