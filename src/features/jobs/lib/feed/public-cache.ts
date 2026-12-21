import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { log } from "@/lib/log";

export const JOBS_CACHE_TAG = "jobs";
const DAY_S = 24 * 60 * 60;

export function cachedForDay<Args extends unknown[], Result>(
  name: string,
  load: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return unstable_cache(load, [name], { revalidate: DAY_S, tags: [JOBS_CACHE_TAG] });
}

// Company pages are not dropped here. They read their own rows (company-page-read.ts) and refresh on their
// own 3-day CDN timer (companies/[slug]/route.ts, no ISR since 2026-12-14). Dropped here every day, each one rendered and was saved again
// on its next visit: 4.6K of the site's 5.3K cache write units in 6 hours on 2026-12-13 (Vercel's free plan
// allows 200K in 30 days).
// The board's finished pages (4 in each language) are rendered again on their next visit, with the new run's numbers
// and the logos found since: on their own timer they could be a day behind.
const BOARD_PAGES = [
  "/[lang]/(site)",
  "/[lang]/(site)/companies",
  "/[lang]/(site)/salaries",
  "/[lang]/(site)/map",
];

export function dropJobsCache(): void {
  try {
    revalidateTag(JOBS_CACHE_TAG, "max");
    for (const page of BOARD_PAGES) revalidatePath(page, "page");
  } catch (error) {
    log.warn("jobs.cache_drop_failed", {}, error);
  }
}
