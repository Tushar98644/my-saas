import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { jsonFile, jsonFileAside, readJsonFile } from "@/features/jobs/lib/files/format";
import { bucketName, type Bucket } from "@/features/jobs/lib/files/layout";
import type { R2Client } from "@/lib/r2/client";
import { compact } from "./names";
import type { CompanyAbout, FactsRecord, Founder, Removals } from "./types";

// Outside v/, which is deleted after 3 days. removals.json is edited by hand, never in the repo.

const FACT_SHARDS = 64;
const STATE_FILES = 4;
export const REMOVALS_KEY = "company-facts/removals.json";
export const factKeys = {
  about: (shard: number) => `company-facts/${shard}.br`,
  founders: (shard: number) => `company-founders/${shard}.br`,
  state: (part: number) => `state/company-facts/part-${part}.br`,
  // The 64 files the state was kept in before: read until the first run has written the 4.
  oldState: (shard: number) => `state/company-facts/${shard}.br`,
};
export const LOGO_INDEX = "company-logos/index.br";
export const logoKey = (slug: string) => `company-logos/${slug}.webp`;
const LOGO_CACHE = "public, max-age=2592000";
export const putLogo = (store: FactStore, slug: string, picture: Uint8Array) =>
  store.put("public", logoKey(slug), picture, LOGO_CACHE, "image/webp");
const FACTS_CACHE = "public, max-age=3600";
export const LOGOS_KEPT_MS = 10 * 60_000;

export const factShard = (slug: string): number =>
  createHash("sha1").update(slug).digest()[0]! % FACT_SHARDS;

export type FactStore = {
  get(bucket: Bucket, key: string): Promise<Uint8Array | null>;
  put(bucket: Bucket, key: string, bytes: Uint8Array, cache?: string, type?: string): Promise<void>;
};

export function localStore(dir: string): FactStore {
  const file = (bucket: Bucket, key: string) => path.join(dir, bucket, key);
  return {
    async get(bucket, key) {
      try {
        return await readFile(file(bucket, key));
      } catch (error) {
        if ((error as { code?: string }).code === "ENOENT") return null;
        throw error;
      }
    },
    async put(bucket, key, bytes) {
      await mkdir(path.dirname(file(bucket, key)), { recursive: true });
      await writeFile(file(bucket, key), bytes);
    },
  };
}

export const r2Store = (client: R2Client): FactStore => ({
  get: (bucket, key) => client.get(bucketName(bucket), key),
  put: (bucket, key, bytes, cache, type) =>
    client.put(bucketName(bucket), key, bytes, { cache, type }),
});

// An unreadable list throws: better no details than showing someone who asked not to be shown.
export function parseRemovals(bytes: Uint8Array | null): Removals {
  if (bytes === null) return { companies: [], people: [] };
  const value = JSON.parse(Buffer.from(bytes).toString("utf8")) as Partial<Removals> | null;
  const { companies, people } = value ?? {};
  if (
    !Array.isArray(companies) ||
    !Array.isArray(people) ||
    companies.some((slug) => typeof slug !== "string" || !slug) ||
    people.some(
      (person) =>
        typeof person?.name !== "string" ||
        !compact(person.name) ||
        (person.slug !== undefined && typeof person.slug !== "string"),
    )
  )
    throw new Error("The company removal list is not valid");
  return { companies, people };
}

export const companyRemoved = (removals: Removals, slug: string) =>
  removals.companies.includes(slug);

export function keptFounders(
  removals: Removals,
  slug: string,
  founders: readonly Founder[],
): Founder[] {
  if (companyRemoved(removals, slug)) return [];
  const out = new Set(
    removals.people
      .filter((person) => !person.slug || person.slug === slug)
      .map((person) => compact(person.name)),
  );
  return founders.filter((founder) => !out.has(compact(founder.name)));
}

const readFiles = (
  store: FactStore,
  bucket: Bucket,
  key: (at: number) => string,
  count = FACT_SHARDS,
) => Promise.all(Array.from({ length: count }, (_, at) => store.get(bucket, key(at))));

const rowsOf = <T>(files: readonly (Uint8Array | null)[]): [slug: string, value: T][] =>
  files.flatMap((bytes) => (bytes ? Object.entries(readJsonFile<Record<string, T>>(bytes)) : []));

const everyShard = async <T>(store: FactStore, bucket: Bucket, key: (shard: number) => string) =>
  rowsOf<T>(await readFiles(store, bucket, key));

const readRemovals = async (store: FactStore) =>
  parseRemovals(await store.get("private", REMOVALS_KEY));

export async function companyAbouts(store: FactStore): Promise<Map<string, CompanyAbout>> {
  const [removals, abouts] = await Promise.all([
    readRemovals(store),
    everyShard<CompanyAbout>(store, "public", factKeys.about),
  ]);
  return new Map(abouts.filter(([slug]) => !companyRemoved(removals, slug)));
}

// A founder count may be public, the names never.
export async function founderCounts(store: FactStore): Promise<Map<string, number>> {
  const [removals, founders] = await Promise.all([
    readRemovals(store),
    everyShard<Founder[]>(store, "private", factKeys.founders),
  ]);
  return new Map(
    founders
      .map(([slug, people]) => [slug, keptFounders(removals, slug, people).length] as const)
      .filter(([, count]) => count > 0),
  );
}

// All 4 or the old 64: a first save that stopped half way must not hide the other companies.
export async function readState(store: FactStore): Promise<Map<string, FactsRecord>> {
  const files = await readFiles(store, "private", factKeys.state, STATE_FILES);
  return new Map(
    files.every(Boolean)
      ? rowsOf<FactsRecord>(files)
      : await everyShard<FactsRecord>(store, "private", factKeys.oldState),
  );
}

// Their sources go too, so a removal also leaves the private state.
export function applyRemovals(state: Map<string, FactsRecord>, removals: Removals): void {
  for (const [slug, record] of state) {
    if (companyRemoved(removals, slug)) {
      state.set(slug, { at: record.at, about: {}, founders: [], sources: {} });
      continue;
    }
    const founders = keptFounders(removals, slug, record.founders);
    const names = new Set(founders.map((founder) => `founder:${founder.name}`));
    state.set(slug, {
      ...record,
      founders,
      sources: Object.fromEntries(
        Object.entries(record.sources).filter(
          ([key]) => !key.startsWith("founder:") || names.has(key),
        ),
      ),
    });
  }
}

const sharded = (state: ReadonlyMap<string, FactsRecord>, files = FACT_SHARDS) => {
  const shards: [string, FactsRecord][][] = Array.from({ length: files }, () => []);
  for (const entry of state) shards[factShard(entry[0]) % files]!.push(entry);
  return shards;
};

export async function writeState(store: FactStore, state: ReadonlyMap<string, FactsRecord>) {
  let bytes = 0;
  for (const [part, rows] of sharded(state, STATE_FILES).entries()) {
    const file = await jsonFileAside(Object.fromEntries(rows));
    bytes += file.byteLength;
    await store.put("private", factKeys.state(part), file);
  }
  return bytes;
}

// Founders first: a public file never runs ahead of the private one.
export async function publishLogos(store: FactStore, state: ReadonlyMap<string, FactsRecord>) {
  const logos = jsonFile(
    Object.fromEntries([...state].flatMap(([slug, { logo }]) => (logo ? [[slug, logo]] : []))),
  );
  await store.put("public", LOGO_INDEX, logos, `public, max-age=${LOGOS_KEPT_MS / 1_000}`);
  return logos.byteLength;
}

export async function publishFacts(store: FactStore, state: ReadonlyMap<string, FactsRecord>) {
  let bytes = 0;
  for (const [shard, rows] of sharded(state).entries()) {
    const founders: Record<string, Founder[]> = {};
    const about: Record<string, CompanyAbout> = {};
    for (const [slug, record] of rows) {
      if (record.founders.length > 0) founders[slug] = record.founders;
      if (Object.keys(record.about).length > 0) about[slug] = record.about;
    }
    const files = [jsonFile(founders), jsonFile(about)] as const;
    bytes += files[0].byteLength + files[1].byteLength;
    await store.put("private", factKeys.founders(shard), files[0]);
    await store.put("public", factKeys.about(shard), files[1], FACTS_CACHE);
  }
  return bytes + (await publishLogos(store, state));
}
