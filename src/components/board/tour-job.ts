import { sampleFit } from "./sample-resume";
import type { BoardJob } from "./types";

// How much an open job has to show: its pay, workplace, type and level first, then its logo and some skills.
export function fullness(job: BoardJob): number {
  const facts = [job.pay, job.workplace, job.type, job.level].filter(Boolean).length;
  return facts * 10 + (job.logo ? 3 : 0) + Math.min(job.skills.length, 3);
}

// The job the tour opens: the fullest one in the list, the best fit of equals, so the first job a visitor sees open has
// no gaps. Null for an empty list.
export function tourJob(jobs: readonly BoardJob[]): BoardJob | null {
  return jobs.reduce<BoardJob | null>((best, job) => {
    if (!best) return job;
    const more = fullness(job) - fullness(best) || sampleFit(job) - sampleFit(best);
    return more > 0 ? job : best;
  }, null);
}
