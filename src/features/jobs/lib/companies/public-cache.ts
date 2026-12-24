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

// In this server's memory instead, for answers as many as people can ask for: one job's post, one search's words. Vercel
// counts every new answer it saves, so anybody could use up the free plan's writes with new questions (2026-12-24).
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

// cachedForDay for the reads of a page that is kept itself, each under the run it came from: a page rendered again after a
// new run can never be kept with the run before's answer, however the cache treats an entry whose tag was dropped.
export function cachedForRun<Args extends unknown[], Result>(
  name: string,
  load: (...args: Args) => Promise<Result>,
  tags?: readonly string[],
): (...args: Args) => Promise<Result> {
  const cached = cachedForDay(name, (_run: string, ...args: Args) => load(...args), tags);
  return async (...args) => cached(await runName(), ...args);
}

// The same for the board's own pages (first-jobs.ts), which show new logos the same day. The startup pages, many more
// addresses, get them with the next job run.
export function cachedWithLogos<Args extends unknown[], Result>(
  name: string,
  load: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return cachedForRun(name, load, [LOGOS_CACHE_TAG]);
}

// "" without job files, or when they can't be reached: the read itself then says so.
async function runName(): Promise<string> {
  if (!jobFilesOn()) return "";
  const { newestVersion } = await import("@/features/jobs/lib/files/read");
  return newestVersion().catch(() => "");
}

// Company pages are not dropped here. They read their own rows (company-page-read.ts) and refresh on their
// own 3-day CDN timer (companies/[slug]/route.ts, no ISR since 2026-12-14). Dropped here every day, each one rendered and was saved again
// on its next visit: 4.6K of the site's 5.3K cache write units in 6 hours on 2026-12-13 (Vercel's free plan
// allows 200K in 30 days).
// A page kept a day carries the tag of what it read, so the board's pages, the startup pages and the sitemaps are all
// marked old here: the next visit still gets the kept page at once, and it is rendered again behind it with the new
// run's numbers (cachedForRun). revalidatePath made that visitor wait for a cold server to read every job.
export function dropJobsCache(tag: typeof JOBS_CACHE_TAG | typeof LOGOS_CACHE_TAG): void {
  try {
    revalidateTag(tag, "max");
  } catch (error) {
    log.warn("jobs.cache_drop_failed", {}, error);
  }
}
