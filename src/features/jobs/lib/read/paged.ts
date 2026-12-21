import { JobReadError } from "@/features/jobs/lib/posting/errors";
import type { RawJob } from "./parsers";

// A careers site that lists its jobs over several pages, in its own order (not by date): every read asks for all of
// them, one after the other, until the page's own total is reached.

export type JobPage = {
  jobs: RawJob[];
  // Entries on the page, and in the whole list as the page says.
  listed: number;
  total: number;
};

export type PageLimits = { perBoard: number; readMs: number; saveMarginMs: number };

const isStop = (error: unknown) =>
  error instanceof JobReadError &&
  (error.reason === "blocked" || error.reason === "timeout" || error.reason === "unreachable");

export async function readPages(
  read: (page: number) => Promise<JobPage>,
  limits: PageLimits,
  deadline: number,
): Promise<{ raws: RawJob[]; incremental: boolean }> {
  const stopAt = Math.min(deadline - limits.saveMarginMs, Date.now() + limits.readMs);
  const found = new Map<string, RawJob>();
  let whole = false;
  let listed = 0;
  for (let page = 1; ; page++) {
    let answer: JobPage;
    try {
      answer = await read(page);
    } catch (error) {
      // The first page must answer; a later one that fails ends the list where it is.
      if (page === 1 || !isStop(error)) throw error;
      break;
    }
    const before = found.size;
    for (const job of answer.jobs) found.set(job.externalId, job);
    listed += answer.listed;
    if (answer.listed === 0 || listed >= answer.total) {
      whole = true;
      break;
    }
    // A page that adds nothing (a site that repeats its last one) ends the list too, but closes nothing.
    if (found.size === before || found.size >= limits.perBoard || Date.now() >= stopAt) break;
  }
  return { raws: [...found.values()], incremental: !whole };
}
