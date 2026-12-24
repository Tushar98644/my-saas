import { AsyncLocalStorage } from "node:async_hooks";
import { revalidateTag, unstable_cache } from "next/cache";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { log } from "@/lib/log";

export const JOBS_CACHE_TAG = "jobs";
export const LOGOS_CACHE_TAG = "logos";
const DAY_S = 24 * 60 * 60;

export function cachedForDay<Args extends unknown[], Result>(
  name: string,
  load: (...args: Args) => Promise<Result>,
  tags: readonly string[] = [],
): (...args: Args) => Promise<Result> {
  return unstable_cache(load, [name], { revalidate: DAY_S, tags: [JOBS_CACHE_TAG, ...tags] });
}

// In memory: Vercel counts every saved answer, so new questions could use up the free writes.
const HERE = { max: 200, ms: 60 * 60 * 1_000 };
export function cachedHere<Args extends string[], Result>(
  load: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  const kept = new Map<string, { at: number; answer: Promise<Result> }>();
  return (...args) => {
    const key = args.join("\n");
    const hit = kept.get(key);
    if (hit && Date.now() - hit.at < HERE.ms) return hit.answer;
    const answer = load(...args);
    kept.delete(key);
    kept.set(key, { at: Date.now(), answer });
    answer.catch(() => kept.delete(key));
    if (kept.size > HERE.max) kept.delete(kept.keys().next().value!);
    return answer;
  };
}

// Keyed by run: a page rendered after a new run is never kept with the last run's answer.
export function cachedForRun<Args extends unknown[], Result>(
  name: string,
  load: (...args: Args) => Promise<Result>,
  tags?: readonly string[],
): (...args: Args) => Promise<Result> {
  const cached = cachedForDay(name, (_run: string, ...args: Args) => load(...args), tags);
  return async (...args) => cached(await runName(), ...args);
}

// Next reads no cached item inside another and writes it again: this load runs as the request does.
export function cachedFromCached<Args extends unknown[], Result>(
  name: string,
  load: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return async (...args) => {
    // No run names the day: a read inside may be yesterday's, and it would be kept as today's.
    if (!(await runName())) return load(...args);
    const asRequest = AsyncLocalStorage.snapshot();
    return cachedForRun(name, (...given: Args) => asRequest(() => load(...given)))(...args);
  };
}

export type PageAnswer = { status: 200 | 404; html: string; noindex: boolean };

// The data cache takes no item over 2 MB; a page that could come near it is built each time.
export const KEPT_PAGE_BYTES = 1_500_000;
// As the cache holds it: the answer as text, inside the text of its entry.
export const storedBytes = (page: Pick<PageAnswer, "html" | "noindex">): number =>
  Buffer.byteLength(JSON.stringify(JSON.stringify({ html: page.html, noindex: page.noindex })));

class NotKept extends Error {
  constructor(readonly page: PageAnswer) {
    super("public job pages: this page is not kept");
  }
}

// Only for addresses already checked against a known list: each new one is a write.
export function keptPages<Address extends string[]>(
  name: string,
  render: (...address: Address) => Promise<PageAnswer>,
): (assets: string, ...address: Address) => Promise<PageAnswer> {
  // The build's file names are part of the key: a kept page never points at an older build's files.
  const kept = cachedFromCached(name, async (_assets: string, ...address: Address) => {
    const page = await render(...address);
    if (page.status !== 200 || storedBytes(page) > KEPT_PAGE_BYTES) throw new NotKept(page);
    return { html: page.html, noindex: page.noindex };
  });
  return async (assets, ...address) => {
    // While developing, a kept page would hide every change to how it is drawn.
    if (process.env.NODE_ENV === "development") return render(...address);
    try {
      return { status: 200, ...(await kept(assets, ...address)) };
    } catch (error) {
      if (error instanceof NotKept) return error.page;
      throw error;
    }
  };
}

export function cachedWithLogos<Args extends unknown[], Result>(
  name: string,
  load: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return cachedForRun(name, load, [LOGOS_CACHE_TAG]);
}

async function runName(): Promise<string> {
  if (!jobFilesOn()) return "";
  const { newestVersion } = await import("@/features/jobs/lib/files/read");
  return newestVersion().catch(() => "");
}

// Not company pages (too many cache writes), nor revalidatePath (the visitor would wait).
export function dropJobsCache(tag: typeof JOBS_CACHE_TAG | typeof LOGOS_CACHE_TAG): void {
  try {
    revalidateTag(tag, "max");
  } catch (error) {
    log.warn("jobs.cache_drop_failed", {}, error);
  }
}
