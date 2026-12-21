import { revalidateTag, unstable_cache } from "next/cache";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { log } from "@/lib/log";

export const JOBS_CACHE_TAG = "jobs";
const DAY_S = 24 * 60 * 60;

export function cachedForDay<Args extends unknown[], Result>(
  name: string,
  load: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return unstable_cache(load, [name], { revalidate: DAY_S, tags: [JOBS_CACHE_TAG] });
}

// The same for the reads of a page that is kept itself, each under the run it came from: a page rendered again after a
// new run can never be kept with the run before's answer, however the cache treats an entry whose tag was dropped.
export function cachedForRun<Args extends unknown[], Result>(
  name: string,
  load: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  const cached = cachedForDay(name, (_run: string, ...args: Args) => load(...args));
  return async (...args) => cached(await runName(), ...args);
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
export function dropJobsCache(): void {
  try {
    revalidateTag(JOBS_CACHE_TAG, "max");
  } catch (error) {
    log.warn("jobs.cache_drop_failed", {}, error);
  }
}
