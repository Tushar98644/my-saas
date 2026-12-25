// Private: the scan and the cards together are the whole job list, one download for a scraper.

export const CARD_SHARDS = 8_192;
// R2's free plan counts every file written, and one file a shard was 12,000 writes a run.
export const SHARDS_IN_FILE = 512;
export const OLD_SHARDS_IN_FILE = 32;
export const WORDS_IN_FILE = 4 * 1024 * 1024;
export const LINK_SHARDS = 256;
export const POST_SHARDS = 256;

// Never negative: ids below 0 land in the same shard range.
const shardOf = (id: number, shards: number) => ((id % shards) + shards) % shards;
export const cardShard = (id: number) => shardOf(id, CARD_SHARDS);
export const linkShard = (id: number) => shardOf(id, LINK_SHARDS);
export const postShard = (id: number) => shardOf(id, POST_SHARDS);

export const LATEST = "latest.json";
export const IMMUTABLE = "public, max-age=31536000, immutable";
export const POINTER_CACHE = "public, max-age=60";

export type Bucket = "public" | "private";
export type Bundled = "cards" | "links" | "posts" | "company-pages";

export const paths = {
  meta: (version: string) => `v/${version}/meta.br`,
  scan: (version: string) => `v/${version}/scan.br`,
  region: (version: string, file: string) => `v/${version}/scan/${file}.br`,
  work: (version: string) => `v/${version}/scan/work.bin`,
  card: (version: string, shard: number) => `v/${version}/cards/${shard}.br`,
  words: (version: string, file: string) => `v/${version}/words/${file}.br`,
  bundle: (version: string, kind: Bundled, file: number) => `v/${version}/${kind}/b${file}.bin`,
  shard: (version: string, kind: Bundled, shard: number) => `v/${version}/${kind}/${shard}.br`,
  wordBundle: (version: string, file: number) => `v/${version}/words/b${file}.bin`,
};

export type Latest = {
  version: string;
  at: number;
  builtAt: number;
  jobs: number;
  // Absent in old runs, whose scan, cards, words and meta are public.
  closed?: true;
  // runs: those that began from the archive in R2. Absent when the jobs came from DATABASE_URL.
  jobDb?: { kind: "ci"; runs: number };
};

// The run id keeps a second run of a day from overwriting files a CDN keeps as immutable.
export function versionOf(now: number, run: string): string {
  const day = new Date(now).toISOString().slice(0, 10);
  return `${day}/${run.replace(/[^a-z0-9-]/gi, "").slice(0, 24) || "r"}`;
}

// Named by the word's first two characters, as hex of their UTF-8 bytes.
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

export const jobFilesOn = () => process.env.JOBS_FROM_FILES?.trim() === "1";

export const LIVE_PAGES = "company-html/live.br";
