import { and, desc, eq, gte, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { points, userSettings } from "@/db/schema";
import { log } from "@/lib/log";
import { DAY_MS } from "@/lib/time";
import { POINTS, type PointKind, type PointsSummary } from "./types";

export { POINTS, type PointKind, type PointsSummary };

// Points past this in one day don't count, so adding and deleting applications can't run up a score.
export const DAY_CAP = 300;
// The ranking stays hidden until this many people earned points this week: "more than 100% of 3" says nothing.
export const RANK_MIN_PEOPLE = 10;
const WEEK_DAYS = 7;
const DAYS_READ = 400;

// Days since 1970 on the person's calendar; an unknown or empty zone counts in UTC.
export function dayIn(now: number, timeZone: string): number {
  if (timeZone) {
    try {
      const date = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now);
      return Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
    } catch {
      // An unknown zone name: fall through to UTC.
    }
  }
  return Math.floor(now / DAY_MS);
}

async function zoneOf(db: Db, userId: string): Promise<string> {
  const [row] = await db
    .select({ timeZone: userSettings.timeZone })
    .from(userSettings)
    .where(eq(userSettings.userId, userId));
  return row?.timeZone ?? "";
}

// Never fails the step it counts: a lost point is better than a lost application.
export async function award(
  db: Db,
  userId: string,
  kind: PointKind,
  id: string,
  now: number,
): Promise<void> {
  try {
    const day = dayIn(now, await zoneOf(db, userId));
    await db
      .insert(points)
      .values({ userId, key: `${kind}:${id}`, day, points: POINTS[kind] })
      .onConflictDoNothing();
  } catch (error) {
    log.warn("points.award_failed", { kind, error: String(error) });
  }
}

export type DayPoints = { day: number; points: number };

// The summary from one person's days (newest first or any order), each already capped.
export function summarize(days: readonly DayPoints[], today: number): Omit<PointsSummary, "beat"> {
  const byDay = new Map(days.map((row) => [row.day, row.points]));
  const sumWeek = (end: number) => {
    let sum = 0;
    for (let day = end - WEEK_DAYS + 1; day <= end; day++) sum += byDay.get(day) ?? 0;
    return sum;
  };
  let streak = 0;
  for (let day = byDay.has(today) ? today : today - 1; byDay.has(day); day--) streak++;
  const week = sumWeek(today);
  let bestWeek = week;
  for (const { day } of days)
    bestWeek = Math.max(bestWeek, sumWeek(day + WEEK_DAYS - 1), sumWeek(day));
  return { streak, today: byDay.get(today) ?? 0, week, bestWeek };
}

export async function readPoints(db: Db, userId: string, now: number): Promise<PointsSummary> {
  const today = dayIn(now, await zoneOf(db, userId));
  const rows = await db
    .select({ day: points.day, points: sql<number>`least(sum(${points.points}), ${DAY_CAP})::int` })
    .from(points)
    .where(eq(points.userId, userId))
    .groupBy(points.day)
    .orderBy(desc(points.day))
    .limit(DAYS_READ);
  const mine = summarize(rows, today);
  return { ...mine, beat: mine.week > 0 ? await beatShare(db, today, mine.week) : null };
}

// Of everyone with points in the last 7 days (counted by each row's own day), the share below this week's score.
async function beatShare(db: Db, today: number, week: number): Promise<number | null> {
  const from = today - WEEK_DAYS + 1;
  const days = db
    .select({
      userId: points.userId,
      points: sql<number>`least(sum(${points.points}), ${DAY_CAP})`.as("points"),
    })
    .from(points)
    .where(and(gte(points.day, from)))
    .groupBy(points.userId, points.day)
    .as("days");
  const weeks = db
    .select({ points: sql<number>`sum(${days.points})`.as("week") })
    .from(days)
    .groupBy(days.userId)
    .as("weeks");
  const [row] = await db
    .select({
      below: sql<number>`count(*) filter (where ${weeks.points} < ${week})::int`,
      everyone: sql<number>`count(*)::int`,
    })
    .from(weeks);
  const everyone = row?.everyone ?? 0;
  if (everyone < RANK_MIN_PEOPLE) return null;
  return Math.round((100 * (row?.below ?? 0)) / (everyone - 1));
}
