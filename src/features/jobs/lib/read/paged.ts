import { JobReadError } from "@/features/jobs/lib/posting/errors";
import type { RawJob } from "./parsers";

export type JobPage = {
  jobs: RawJob[];
  listed: number;
  total: number;
};

export type PageLimits = { perBoard: number; readMs: number; saveMarginMs: number };

// A 429 or a challenge stops the read: the jobs listed so far are kept, nothing is closed.
export const isStop = (error: unknown) =>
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
    // A page that adds nothing (a site repeating its last one) ends the list, but closes nothing.
    if (found.size === before || found.size >= limits.perBoard || Date.now() >= stopAt) break;
  }
  return { raws: [...found.values()], incremental: !whole };
}
