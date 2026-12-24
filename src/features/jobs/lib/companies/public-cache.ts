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
