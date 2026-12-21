import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { hrmosListUrl, parseHrmos, type HrmosPage } from "./parsers/hrmos";
import type { RawJob } from "./parsers";

// HRMOS careers pages (parsers/hrmos.ts): 100 jobs a page, in the company's own order (not by date), so every read
// lists the whole site; it is read every other day (ingest.ts refreshAfter). The post is read live when someone opens
// the job (full-post.ts).
export const HRMOS_LIMITS = {
  // 50 pages at 1 s a request.
  perBoard: 5_000,
  readMs: 8 * 60_000,
  saveMarginMs: 15_000,
} as const;

const isStop = (error: unknown) =>
  error instanceof JobReadError &&
  (error.reason === "blocked" || error.reason === "timeout" || error.reason === "unreachable");

export async function readHrmos(
  token: string,
  company: string,
  get: { text: (url: URL) => Promise<string> },
  deadline: number,
): Promise<{ raws: RawJob[]; incremental: boolean }> {
  const stopAt = Math.min(deadline - HRMOS_LIMITS.saveMarginMs, Date.now() + HRMOS_LIMITS.readMs);
  const found = new Map<string, RawJob>();
  let whole = false;
  let listed = 0;
  for (let page = 1; ; page++) {
    let read: HrmosPage;
    try {
      read = parseHrmos(await get.text(new URL(hrmosListUrl(token, page))), company);
    } catch (error) {
      // The first page must answer; a later one that fails ends the list where it is.
      if (page === 1 || !isStop(error)) throw error;
      break;
    }
    const before = found.size;
    for (const job of read.jobs) found.set(job.externalId, job);
    listed += read.listed;
    if (read.listed === 0 || listed >= read.total) {
      whole = true;
      break;
    }
    // A page that adds nothing (a site that repeats its last one) ends the list too, but closes nothing.
    if (found.size === before || found.size >= HRMOS_LIMITS.perBoard || Date.now() >= stopAt) break;
  }
  return { raws: [...found.values()], incremental: !whole };
}
