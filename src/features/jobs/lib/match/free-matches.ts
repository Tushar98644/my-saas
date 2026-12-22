import { FREE_JOB_MATCHES } from "@/config/plans";
import { dayIn, knownTimeZone, startOfDay } from "@/lib/day-start";
import type { Pass } from "../store/events";

// Free's 5 best matches a day, counted once for the dashboard's deck and the public board: a job passed today still
// counts, so passing never shows more.
export function freeMatchesLeft(
  passes: readonly Pass[],
  timeZone: string | null | undefined,
  now: number,
): { left: number; passedToday: number } {
  const zone = knownTimeZone(timeZone);
  const since = startOfDay(dayIn(now, zone), zone);
  // A repeated pass is logged again, but it is still one job.
  const passedToday = new Set(passes.flatMap(({ jobId, at }) => (at >= since ? [jobId] : []))).size;
  return { left: Math.max(0, FREE_JOB_MATCHES - passedToday), passedToday };
}
