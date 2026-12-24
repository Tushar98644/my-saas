import { createHash } from "node:crypto";
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external";
import { workUnitAsyncStorage } from "next/dist/server/app-render/work-unit-async-storage.external";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cachedForRun, cachedFromCached, keptPages } from "./public-cache";

vi.mock("@/features/jobs/lib/files/read", () => ({ newestVersion: async () => "run-1" }));

// Next looks for it on the global object when its own modules load, as its server sets it.
await vi.hoisted(async () => {
  const { AsyncLocalStorage } = await import("node:async_hooks");
  Object.assign(globalThis, { AsyncLocalStorage });
});

// Next's own unstable_cache over a cache that only records, to see what a read in a load does.
const kept = new Map<string, unknown>();
let asked: string[] = [];
const nameOf = (context: { fetchUrl?: string }) => context.fetchUrl?.split(" ").pop() ?? "";
const names = new Map<string, string>();
const incrementalCache = {
  isOnDemandRevalidate: false,
  generateSimpleCacheKey: async (key: string) => {
    const hash = createHash("sha256").update(key).digest("hex");
    names.set(hash, /-(day|hub|list|page)(?:,|-)/.exec(key)?.[1] ?? "?");
    return hash;
  },
  get: async (key: string, context: { fetchUrl?: string }) => {
    asked.push(`${kept.has(key) ? "read" : "empty"} ${names.get(nameOf(context))}`);
    return kept.has(key) ? { value: kept.get(key), isStale: false } : null;
  },
  set: async (key: string, value: unknown) => {
    asked.push(`write ${names.get(key)}`);
    kept.set(key, value);
  },
};

async function inRequest<T>(run: () => Promise<T>): Promise<string[]> {
  const work = { incrementalCache, route: "/page", nextFetchId: 1 } as Record<string, unknown>;
  const unit = { type: "request", url: { pathname: "/page", search: "" } };
  asked = [];
  await workAsyncStorage.run(work as never, () => workUnitAsyncStorage.run(unit as never, run));
  await Promise.all(Object.values((work.pendingRevalidates as Promise<unknown>[]) ?? {}));
  return asked;
}

beforeEach(() => {
  kept.clear();
  vi.stubEnv("JOBS_FROM_FILES", "1");
});
afterEach(() => vi.unstubAllEnvs());

const hub = cachedForRun("hub", async () => ({ jobs: 3 }));

it("reads the day's jobs from the cache while it builds a page to keep", async () => {
  const pages = keptPages("page", async (lang: string) => ({
    status: 200,
    html: `<p>${lang} ${(await hub()).jobs}</p>`,
    noindex: false,
  }));
  expect(await inRequest(() => hub())).toEqual(["empty hub", "write hub"]);
  expect(await inRequest(() => pages("assets", "en"))).toEqual([
    "empty page",
    "read hub",
    "write page",
  ]);
  expect(await inRequest(() => pages("assets", "en"))).toEqual(["read page"]);
  const list = cachedFromCached("list", async () => [(await hub()).jobs]);
  expect(await inRequest(() => list())).toEqual(["empty list", "read hub", "write list"]);
});

it("would read nothing and write the day's jobs again from a plain cached load", async () => {
  await inRequest(() => hub());
  const plain = cachedForRun("day", async () => (await hub()).jobs);
  expect(await inRequest(() => plain())).toEqual(["empty day", "write hub", "write day"]);
});

it("keeps no page without a run that names the day, and still reads the day's jobs from the cache", async () => {
  vi.stubEnv("JOBS_FROM_FILES", "");
  const pages = keptPages("page", async (lang: string) => ({
    status: 200,
    html: `<p>${lang} ${(await hub()).jobs}</p>`,
    noindex: false,
  }));
  expect(await inRequest(() => pages("assets", "en"))).toEqual(["empty hub", "write hub"]);
  expect(await inRequest(() => pages("assets", "en"))).toEqual(["read hub"]);
});
