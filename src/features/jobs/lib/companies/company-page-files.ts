import { readFile } from "node:fs/promises";
import path from "node:path";
import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";
import type { CompanyPageData } from "./company-pages";
import type { JobSourceId } from "../types";

// A page is as fresh as the last deploy; a company new since then is a 404 until the next.

export const SHARDS = 256;
export const COMPANY_PAGE_FILES = "generated/company-pages";

export type DirectoryRow = { slug: string; name: string; jobs: number; source: JobSourceId | null };

export type CompanyPageFilesMeta = { companies: number; builtAt: string | null };

// FNV-1a of the slug, so the daily run, the build and every function agree without a list.
export function shardOf(slug: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < slug.length; index++) {
    hash ^= slug.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % SHARDS;
}

// Quality 10: on real shards 11% smaller than 9, and 3 times faster than 11.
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

// Each is about 250 KB of decoded pages in the function's memory.
const KEPT_SHARDS = 64;

let folder = path.join(process.cwd(), COMPANY_PAGE_FILES);
let meta: Promise<CompanyPageFilesMeta> | null = null;
let directory: Promise<DirectoryRow[]> | null = null;
const shards = new Map<number, Promise<Record<string, CompanyPageData>>>();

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

// A deployment built with no shards throws: the CDN keeps a 404 for a day, but never a 500.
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
  shards.set(shard, pages);
  if (shards.size > KEPT_SHARDS) shards.delete(shards.keys().next().value!);
  return (await pages)[slug] ?? null;
}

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
