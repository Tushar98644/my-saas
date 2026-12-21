import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { companyPageShards } from "@/db/schema";
import {
  decodeJson,
  DIRECTORY_FILE,
  encodeJson,
  META_FILE,
  SHARDS,
  shardFile,
  shardOf,
  type CompanyPageFilesMeta,
  type DirectoryRow,
} from "./company-page-files";
import type { CompanyPageData } from "./company-pages";
import { noteRead } from "../store/egress";
import { rowsOf } from "../read/records";

// The company page shards in the database (company_page_shards): SHARDS rows, each the pages of the companies whose
// slug falls in it as Brotli'd JSON, {slug: page}, and apart from them the build's own signatures, {slug: [sig,
// rsig]}, which only the daily run reads. Read as base64 (4 bytes a 3), not bytea's hex text (2 a byte).

export type ShardPages = Record<string, CompanyPageData>;
export type ShardSigs = Record<string, [sig: string, rsig: string]>;
type StoredShard = { pages: ShardPages; sigs: ShardSigs; sum: string };

const sumOf = (data: Uint8Array, sigs: Uint8Array) =>
  createHash("md5").update(data).update(sigs).digest("base64url");

// Postgres's "relation does not exist", through drizzle's wrapper or not.
function undefinedTable(error: unknown): boolean {
  let found = error;
  while (found && typeof found === "object") {
    if ((found as { code?: unknown }).code === "42P01") return true;
    found = (found as { cause?: unknown }).cause;
  }
  return false;
}

const bytesOf = (base64: string) => Buffer.from(base64, "base64");

// A cached shard is one file: the data's length (4 bytes), the data, then the signatures.
const cacheFile = (dir: string, shard: number) => path.join(dir, `${shard}.bin`);

async function cached(
  dir: string | null,
  shard: number,
  sum: string,
): Promise<{ data: Buffer; sigs: Buffer } | null> {
  if (!dir) return null;
  try {
    const file = await readFile(cacheFile(dir, shard));
    const length = file.readUInt32BE(0);
    const data = file.subarray(4, 4 + length);
    const sigs = file.subarray(4 + length);
    return sumOf(data, sigs) === sum ? { data, sigs } : null;
  } catch {
    return null;
  }
}

// Every shard's pages from the cache folder alone, as the Company pages step left it: the database is one process's at
// a time, and the pages' files are written while the job files read it.
export async function cachedShardPages(dir: string): Promise<ShardPages[]> {
  const files = await Promise.all(
    Array.from({ length: SHARDS }, (_, shard) => readFile(cacheFile(dir, shard)).catch(() => null)),
  );
  return files.flatMap((file) =>
    file ? [decodeJson<ShardPages>(file.subarray(4, 4 + file.readUInt32BE(0)))] : [],
  );
}

async function cache(dir: string | null, shard: number, data: Uint8Array, sigs: Uint8Array) {
  if (!dir) return;
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  await mkdir(dir, { recursive: true });
  await writeFile(cacheFile(dir, shard), Buffer.concat([length, data, sigs]));
}

// 32 shards (~1 MB) a query.
const READ_BATCH = 32;

// Every stored shard, by number. With a cache folder (the daily workflow keeps one between runs), only the shards
// whose sum differs from the copy there are read: most days none, as the last run wrote both.
export async function loadShards(
  db: Db,
  { cacheDir = null }: { cacheDir?: string | null } = {},
): Promise<Map<number, StoredShard>> {
  const sums = noteRead(
    rowsOf<{ shard: number; sum: string }>(
      await db.execute(sql`select ${companyPageShards.shard} as shard, ${companyPageShards.sum} as sum
        from ${companyPageShards}`),
    ),
  );
  const found = new Map<number, StoredShard>();
  const missing: number[] = [];
  for (const { shard, sum } of sums) {
    const copy = await cached(cacheDir, Number(shard), sum);
    if (copy)
      found.set(Number(shard), { pages: decodeJson(copy.data), sigs: decodeJson(copy.sigs), sum });
    else missing.push(Number(shard));
  }
  for (let start = 0; start < missing.length; start += READ_BATCH) {
    const part = missing.slice(start, start + READ_BATCH);
    const rows = noteRead(
      rowsOf<{ shard: number; data: string; sigs: string; sum: string }>(
        await db.execute(sql`select ${companyPageShards.shard} as shard,
            encode(${companyPageShards.data}, 'base64') as data,
            encode(${companyPageShards.sigs}, 'base64') as sigs, ${companyPageShards.sum} as sum
          from ${companyPageShards}
          where ${companyPageShards.shard} in (${sql.join(
            part.map((shard) => sql`${shard}`),
            sql`, `,
          )})`),
      ),
    );
    for (const row of rows) {
      const data = bytesOf(row.data);
      const sigs = bytesOf(row.sigs);
      found.set(Number(row.shard), {
        pages: decodeJson(data),
        sigs: decodeJson(sigs),
        sum: row.sum,
      });
      await cache(cacheDir, Number(row.shard), data, sigs);
    }
  }
  return found;
}

type ShardWrite = { shard: number; pages: ShardPages; sigs: ShardSigs };

// 16 shards (~500 KB) a statement, each in its own transaction with a 2-minute limit.
const WRITE_BATCH = 16;

// Writes the shards whose bytes changed; returns how many. A run that started earlier never replaces a newer shard.
export async function writeShards(
  db: Db,
  shards: readonly ShardWrite[],
  before: ReadonlyMap<number, StoredShard>,
  builtAt: Date,
  { cacheDir = null }: { cacheDir?: string | null } = {},
): Promise<number> {
  const rows: (typeof companyPageShards.$inferInsert)[] = [];
  for (const { shard, pages, sigs } of shards) {
    // Slug order, so the same pages give the same bytes and an unchanged shard is never written again.
    const slugs = Object.keys(pages).sort();
    const data = encodeJson(Object.fromEntries(slugs.map((slug) => [slug, pages[slug]])));
    const sigBytes = encodeJson(Object.fromEntries(slugs.map((slug) => [slug, sigs[slug]])));
    const sum = sumOf(data, sigBytes);
    await cache(cacheDir, shard, data, sigBytes);
    if (before.get(shard)?.sum === sum) continue;
    rows.push({ shard, data, sigs: sigBytes, sum, builtAt });
  }
  for (let start = 0; start < rows.length; start += WRITE_BATCH) {
    await db.transaction(async (tx) => {
      await tx.execute(sql`set local statement_timeout = '120s'`);
      await tx
        .insert(companyPageShards)
        .values(rows.slice(start, start + WRITE_BATCH))
        .onConflictDoUpdate({
          target: companyPageShards.shard,
          set: {
            data: sql`excluded.data`,
            sigs: sql`excluded.sigs`,
            sum: sql`excluded.sum`,
            builtAt: sql`excluded.built_at`,
          },
          setWhere: sql`${companyPageShards.builtAt} <= excluded.built_at`,
        });
    });
  }
  return rows.length;
}

// One company's page from the database (the shard it falls in, ~25 KB); null when no company has that slug.
export async function readShardPage(db: Db, slug: string): Promise<CompanyPageData | null> {
  const [row] = rowsOf<{ data: string }>(
    await db.execute(sql`select encode(${companyPageShards.data}, 'base64') as data
      from ${companyPageShards} where ${companyPageShards.shard} = ${shardOf(slug)}`),
  );
  if (!row) return null;
  return decodeJson<ShardPages>(bytesOf(row.data))[slug] ?? null;
}

// The pages from before the shards (public_company_pages, dropped by 20261218140000 right after the first build that
// reads shards), so that build still has every page: Vercel runs the migrations after the build.
async function legacyShards(db: Db): Promise<Map<number, ShardPages>> {
  const shards = new Map<number, ShardPages>();
  let after = "";
  for (;;) {
    let rows: { slug: string; data: string; built: string }[];
    try {
      rows = rowsOf(
        await db.execute(sql`select slug, data::text as data,
            to_char(built_at at time zone 'UTC', 'YYYY-MM-DD') as built
          from public.public_company_pages where slug > ${after} order by slug collate "C" limit 1000`),
      );
    } catch (error) {
      if (undefinedTable(error)) return shards;
      throw error;
    }
    noteRead(rows);
    if (rows.length === 0) return shards;
    for (const row of rows) {
      const page = { ...(JSON.parse(row.data) as CompanyPageData), built: row.built };
      delete page.sig;
      delete page.rsig;
      const shard = shardOf(row.slug);
      shards.set(shard, { ...shards.get(shard), [row.slug]: page });
    }
    after = rows.at(-1)!.slug;
  }
}

// The deployment's company page files (company-page-files.ts), from the stored shards: each shard's bytes as they
// are, the directory and the count. A missing or empty table (the first deploy: the build runs before the
// migration) falls back to the old rows, else writes empty shards; any other failed read fails the build, so the
// last deployment stays live rather than one with no company pages.
export async function exportCompanyPages(
  db: Db | null,
  dir: string,
  // In files mode (src/features/jobs/lib/files), the shards come from the run's private files, not the database.
  fromFiles: (() => Promise<{ shard: number; data: string; built_at: string }[]>) | null = null,
): Promise<CompanyPageFilesMeta> {
  let rows: { shard: number; data: string; built_at: string }[] = [];
  if (fromFiles) rows = await fromFiles();
  else if (db) {
    try {
      rows = rowsOf(
        await db.execute(sql`select ${companyPageShards.shard} as shard,
            encode(${companyPageShards.data}, 'base64') as data, ${companyPageShards.builtAt}::text as built_at
          from ${companyPageShards}`),
      );
      noteRead(rows);
    } catch (error) {
      if (!undefinedTable(error)) throw error;
    }
  }
  const files = new Map<number, Uint8Array>(
    rows.map((row) => [Number(row.shard), bytesOf(row.data)]),
  );
  const pages = new Map<number, ShardPages>();
  for (const [shard, data] of files) pages.set(shard, decodeJson(data));
  if (db && !fromFiles && rows.length === 0)
    for (const [shard, legacy] of await legacyShards(db)) {
      pages.set(shard, legacy);
      // Quality 9: a one-off, ~10 times faster than 10 on the build's machine.
      files.set(shard, encodeJson(legacy, 9));
    }
  await mkdir(dir, { recursive: true });
  const empty = encodeJson({});
  const directory: DirectoryRow[] = [];
  let companies = 0;
  for (let shard = 0; shard < SHARDS; shard++) {
    await writeFile(path.join(dir, shardFile(shard)), files.get(shard) ?? empty);
    for (const page of Object.values(pages.get(shard) ?? {})) {
      companies += 1;
      if (page.jobs > 0)
        directory.push({ slug: page.slug, name: page.name, jobs: page.jobs, source: page.source });
    }
  }
  directory.sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  await writeFile(path.join(dir, DIRECTORY_FILE), encodeJson(directory));
  const builtAt = rows.reduce<string | null>(
    (newest, row) => (newest && newest > row.built_at ? newest : row.built_at),
    null,
  );
  const meta: CompanyPageFilesMeta = { companies, builtAt };
  await writeFile(path.join(dir, META_FILE), JSON.stringify(meta));
  return meta;
}
