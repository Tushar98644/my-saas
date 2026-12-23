import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { jsonFile, readJsonFile } from "@/features/jobs/lib/files/format";
import { bucketName, type Bucket } from "@/features/jobs/lib/files/layout";
import type { R2Client } from "@/lib/r2/client";
import { compact } from "./names";
import type { CompanyAbout, FactsRecord, Founder, Removals } from "./types";

// Where company details live in the job files' buckets, outside v/ (which is deleted after 3 days):
//   public   company-facts/<shard>.br        slug -> CompanyAbout
//   private  company-founders/<shard>.br     slug -> Founder[] (Pro only)
//   private  state/company-facts/<shard>.br  slug -> FactsRecord (sources and dates; never served)
//   private  company-facts/removals.json     Removals, edited by hand, never in the repository

const FACT_SHARDS = 64;
export const REMOVALS_KEY = "company-facts/removals.json";
export const factKeys = {
  about: (shard: number) => `company-facts/${shard}.br`,
  founders: (shard: number) => `company-founders/${shard}.br`,
  state: (shard: number) => `state/company-facts/${shard}.br`,
};
// The pictures (logo.ts) and which companies have one: slug -> version, for the site.
export const LOGO_INDEX = "company-logos/index.br";
export const logoKey = (slug: string) => `company-logos/${slug}.webp`;
const LOGO_CACHE = "public, max-age=2592000";
export const putLogo = (store: FactStore, slug: string, picture: Uint8Array) =>
  store.put("public", logoKey(slug), picture, LOGO_CACHE, "image/webp");
const FACTS_CACHE = "public, max-age=3600";
// The logo list is written again every few minutes while a refresh runs.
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

// No file: nobody asked yet. A file that can't be read as a removal list throws: the refresh stops and the site shows
// no details, rather than show someone who asked not to be.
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

// slug -> how many founders we know, for the finished company pages: a number may be public, the names never.
export async function founderCounts(store: FactStore): Promise<Map<string, number>> {
  const [list, ...shards] = await Promise.all([
    store.get("private", REMOVALS_KEY),
    ...Array.from({ length: FACT_SHARDS }, (_, shard) =>
      store.get("private", factKeys.founders(shard)),
    ),
  ]);
  const removals = parseRemovals(list);
  return new Map(
    shards
      .flatMap((bytes) =>
        bytes ? Object.entries(readJsonFile<Record<string, Founder[]>>(bytes)) : [],
      )
      .map(([slug, people]) => [slug, keptFounders(removals, slug, people).length] as const)
      .filter(([, count]) => count > 0),
  );
}

export async function readState(store: FactStore): Promise<Map<string, FactsRecord>> {
  const shards = await Promise.all(
    Array.from({ length: FACT_SHARDS }, (_, shard) => store.get("private", factKeys.state(shard))),
  );
  return new Map(
    shards.flatMap((bytes) =>
      bytes ? Object.entries(readJsonFile<Record<string, FactsRecord>>(bytes)) : [],
    ),
  );
}

// Takes out everyone on the removal list, their sources included, so a removal also leaves the private state.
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

const sharded = (state: ReadonlyMap<string, FactsRecord>) => {
  const shards: [string, FactsRecord][][] = Array.from({ length: FACT_SHARDS }, () => []);
  for (const entry of state) shards[factShard(entry[0])]!.push(entry);
  return shards;
};

export async function writeState(
  store: FactStore,
  state: ReadonlyMap<string, FactsRecord>,
  only?: ReadonlySet<number>,
) {
  let bytes = 0;
  for (const [shard, rows] of sharded(state).entries()) {
    if (only && !only.has(shard)) continue;
    const file = jsonFile(Object.fromEntries(rows));
    bytes += file.byteLength;
    await store.put("private", factKeys.state(shard), file);
  }
  return bytes;
}

// The files the site reads, whole, from the state. Founders first: a public file never runs ahead of the private one.
// The list the site reads to know who has a logo. Written as the refresh goes, so new logos show the same hour.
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
