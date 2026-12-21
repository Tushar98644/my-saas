import { FREE_JOB_MATCHES } from "@/config/plans";
import type { Db } from "@/db/client";
import { dayIn, knownTimeZone, startOfDay } from "@/lib/day-start";
import { passedSince } from "./events";

// Free's 5 best matches a day, counted once for the dashboard's deck and the public board: a job passed today still
// counts, so passing never shows more.
export async function freeMatchesLeft(
  db: Db,
  userId: string,
  timeZone: string | null | undefined,
  now: number,
): Promise<{ left: number; passedToday: number }> {
  const zone = knownTimeZone(timeZone);
  const passedToday = await passedSince(db, userId, startOfDay(dayIn(now, zone), zone));
  return { left: Math.max(0, FREE_JOB_MATCHES - passedToday), passedToday };
}
