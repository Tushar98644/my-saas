import { revalidateTag, unstable_cache } from "next/cache";
import { NEXT_CACHE_IMPLICIT_TAG_ID } from "next/dist/lib/constants";
import { log } from "@/lib/log";

export const JOBS_CACHE_TAG = "jobs";
const DAY_S = 24 * 60 * 60;

export function cachedForDay<Args extends unknown[], Result>(
  name: string,
  load: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return unstable_cache(load, [name], { revalidate: DAY_S, tags: [JOBS_CACHE_TAG] });
}

// Company pages read their own rows (company-page-read.ts), not this cache, so the jobs tag no longer reaches
// them. This is the tag Next gives every page of their route, the one revalidatePath(route, "page") drops.
// Dropped here with "max" instead: the first visit after it still gets yesterday's page while today's renders,
// and a failed read keeps yesterday's. revalidatePath takes no profile, so each page would wait for its new
// render and fail with it. The daily run calls this after it rebuilds the rows.
export const COMPANY_PAGE_TAG = `${NEXT_CACHE_IMPLICIT_TAG_ID}/[lang]/(marketing)/companies/[slug]/page`;

export function dropJobsCache(): void {
  try {
    revalidateTag(JOBS_CACHE_TAG, "max");
    revalidateTag(COMPANY_PAGE_TAG, "max");
  } catch (error) {
    log.warn("jobs.cache_drop_failed", {}, error);
  }
}
