import { readFile } from "node:fs/promises";
import path from "node:path";
import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";
import type { CompanyPageData } from "./company-pages";
import type { JobSourceId } from "../types";

// The public company pages as files inside the deployment, so a page view reads no database. The daily run
// (company-pages.ts) keeps every page in SHARDS Brotli'd shards in company_page_shards; the build
// (scripts/site-build/company-pages-files.ts) copies them into COMPANY_PAGE_FILES once per deploy, ~5 to 10 MB of egress, and
// next.config.ts traces that folder into the company page, directory and company alert functions. Each function
// keeps the shards it has opened in memory. A page is as fresh as the last deploy; a company new since then is a 404
// until the next one.

export const SHARDS = 256;
export const COMPANY_PAGE_FILES = "generated/company-pages";

// One line of the A to Z directory and the hiring-system lists: only companies with an open job.
export type DirectoryRow = { slug: string; name: string; jobs: number; source: JobSourceId | null };

// What the build writes beside the shards: how many companies they hold and when the newest was written.
export type CompanyPageFilesMeta = { companies: number; builtAt: string | null };

// A slug's shard: FNV-1a over its characters, so the daily run, the build and every function agree without a list.
export function shardOf(slug: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < slug.length; index++) {
    hash ^= slug.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % SHARDS;
}

// Quality 10 with a 16 MB window: on shards shaped like production's, 11% smaller than quality 9 and 3 times faster
// than 11 (69 MB of pages in 31 s, 7.7 MB out).
export function encodeJson(value: unknown, quality = 10): Buffer {
  const raw = Buffer.from(JSON.stringify(value));
  return brotliCompressSync(raw, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: quality,
      [constants.BROTLI_PARAM_LGWIN]: 24,
      [constants.BROTLI_PARAM_SIZE_HINT]: raw.length,
    },
  });
}

export const decodeJson = <T>(bytes: Uint8Array): T =>
  JSON.parse(brotliDecompressSync(bytes).toString("utf8")) as T;

export const shardFile = (shard: number) => `${shard}.br`;
export const DIRECTORY_FILE = "directory.br";
export const META_FILE = "meta.json";

// A function opened by a crawler keeps at most this many shards (each ~250 KB of pages decoded) in memory.
const KEPT_SHARDS = 64;

let folder = path.join(process.cwd(), COMPANY_PAGE_FILES);
let meta: Promise<CompanyPageFilesMeta> | null = null;
let directory: Promise<DirectoryRow[]> | null = null;
const shards = new Map<number, Promise<Record<string, CompanyPageData>>>();

// Tests point the readers at the files they wrote.
export function setCompanyPageFiles(dir: string): void {
  folder = dir;
  meta = null;
  directory = null;
  shards.clear();
}

// A failed read is not kept, so the next visit tries again.
function once<T>(read: () => Promise<T>, forget: () => void): Promise<T> {
  const found = read();
  found.catch(forget);
  return found;
}

// A deployment built with no shards (no database on the build, or a preview) throws rather than answer 404s that
// the CDN would keep a day: the 500 is not kept.
async function checkBuilt(): Promise<void> {
  meta ??= once(
    async () =>
      JSON.parse(await readFile(path.join(folder, META_FILE), "utf8")) as CompanyPageFilesMeta,
    () => {
      meta = null;
    },
  );
  if ((await meta).companies === 0)
    throw new Error("company pages: this deployment was built without them");
}

// A company's page from this deployment's files; null when no company has that slug.
export async function deployedCompanyPage(slug: string): Promise<CompanyPageData | null> {
  await checkBuilt();
  const shard = shardOf(slug);
  let pages = shards.get(shard);
  if (pages) shards.delete(shard);
  else
    pages = once(
      async () => decodeJson(await readFile(path.join(folder, shardFile(shard)))),
      () => shards.delete(shard),
    );
  // Most recently used last; the oldest goes first.
  shards.set(shard, pages);
  if (shards.size > KEPT_SHARDS) shards.delete(shards.keys().next().value!);
  return (await pages)[slug] ?? null;
}

// Every company with an open job, by slug, from this deployment's files.
export async function deployedDirectory(): Promise<DirectoryRow[]> {
  await checkBuilt();
  directory ??= once(
    async () => decodeJson(await readFile(path.join(folder, DIRECTORY_FILE))),
    () => {
      directory = null;
    },
  );
  return directory;
}
