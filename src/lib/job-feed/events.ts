import { and, count, eq, gte, inArray } from "drizzle-orm";
import type { z } from "zod";
import type { Db } from "@/db/client";
import { listings, matchEvents } from "@/db/schema";
import { DAY_MS } from "@/lib/time";
import { listingIdOf, seniorityOf, unpackOccupation } from "./codes";
import { occupationOf } from "./occupations";
import type { LearnedSkips, MatchedJob, MatchLabel, Seniority } from "./types";
import type { MatchActionSchema } from "./validation";

export type ImpressionContext = {
  userId: string;
  requestId: string;
  variant: string;
  resumeHash: string;
  now: number;
};

export type ShownJob = {
  jobId: string;
  position: number;
  label: MatchLabel | null;
  features: number[] | null;
};

export function shownJobs(jobs: readonly MatchedJob[]): ShownJob[] {
  return jobs.map((job) => ({
    jobId: job.id,
    position: job.position,
    label: job.match.label,
    features: job.features ?? null,
  }));
}

// Each part 0 to 1 kept as one byte, so an impression's features cost five bytes.
export function featureBytes(features: readonly number[] | null): Buffer | null {
  if (!features || features.length === 0) return null;
  return Buffer.from(features.map((part) => Math.round(Math.max(0, Math.min(1, part)) * 255)));
}

export async function logImpressions(
  db: Db,
  context: ImpressionContext,
  jobs: readonly ShownJob[],
): Promise<void> {
  if (jobs.length === 0) return;
  await db.insert(matchEvents).values(
    jobs.map((job) => ({
      id: crypto.randomUUID(),
      userId: context.userId,
      requestId: context.requestId,
      kind: "impression" as const,
      jobId: job.jobId,
      position: job.position,
      label: job.label,
      features: featureBytes(job.features),
      variant: context.variant,
      resumeHash: context.resumeHash,
      createdAt: context.now,
    })),
  );
}

export async function logAction(
  db: Db,
  userId: string,
  action: z.output<typeof MatchActionSchema>,
  now: number,
): Promise<void> {
  await db.insert(matchEvents).values({
    id: crypto.randomUUID(),
    userId,
    requestId: action.requestId,
    kind: action.kind,
    jobId: action.jobId,
    position: action.position,
    label: action.label,
    variant: action.variant,
    resumeHash: action.resumeHash,
    reason: action.reason,
    answer: action.answer,
    createdAt: now,
  });
}

// Jobs the person said aren't a fit (a left swipe, or Not a fit on a card): they leave the matches for good.
export async function passedIds(
  db: Db,
  userId: string,
  jobIds: readonly string[],
): Promise<Set<string>> {
  if (jobIds.length === 0) return new Set();
  const rows = await db
    .selectDistinct({ jobId: matchEvents.jobId })
    .from(matchEvents)
    .where(
      and(
        eq(matchEvents.userId, userId),
        eq(matchEvents.kind, "not_fit"),
        inArray(matchEvents.jobId, [...jobIds]),
      ),
    );
  return new Set(rows.map((row) => row.jobId));
}

// How many jobs the person passed since a moment: on Free, each counts toward the day's 5 cards.
export async function passedSince(db: Db, userId: string, since: number): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(matchEvents)
    .where(
      and(
        eq(matchEvents.userId, userId),
        eq(matchEvents.kind, "not_fit"),
        gte(matchEvents.createdAt, since),
      ),
    );
  return row?.n ?? 0;
}

// Passes teach the ranking only once they agree: 3 for the same reason and the same level, place or
// kind of role within 60 days. Jobs that have closed since are no longer counted.
export const LEARN_AFTER = 3;
export const LEARN_WINDOW_MS = 60 * DAY_MS;
export const NO_SKIPS: LearnedSkips = { levels: [], places: [], roles: [] };

export function hasSkips(skips: LearnedSkips): boolean {
  return skips.levels.length + skips.places.length + skips.roles.length > 0;
}

function agreed<T>(values: readonly T[]): T[] {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].filter(([, n]) => n >= LEARN_AFTER).map(([value]) => value);
}

export async function learnedSkips(db: Db, userId: string, now: number): Promise<LearnedSkips> {
  const passes = await db
    .select({ jobId: matchEvents.jobId, reason: matchEvents.reason })
    .from(matchEvents)
    .where(
      and(
        eq(matchEvents.userId, userId),
        eq(matchEvents.kind, "not_fit"),
        inArray(matchEvents.reason, ["role", "level", "place"]),
        gte(matchEvents.createdAt, now - LEARN_WINDOW_MS),
      ),
    )
    .limit(500);
  if (passes.length < LEARN_AFTER) return NO_SKIPS;
  const ids = [...new Set(passes.map((pass) => listingIdOf(pass.jobId)))].filter(
    (id): id is number => id !== null,
  );
  if (ids.length === 0) return NO_SKIPS;
  const rows = await db
    .select({
      id: listings.id,
      level: listings.level,
      occ: listings.occ,
      location: listings.location,
    })
    .from(listings)
    .where(inArray(listings.id, ids));
  const byId = new Map(rows.map((row) => [row.id, row]));
  const levels: Seniority[] = [];
  const places: string[] = [];
  const roles: string[] = [];
  for (const pass of passes) {
    const id = listingIdOf(pass.jobId);
    const row = id === null ? undefined : byId.get(id);
    if (!row) continue;
    if (pass.reason === "level") levels.push(seniorityOf(row.level));
    else if (pass.reason === "place" && row.location) places.push(row.location);
    else if (pass.reason === "role") {
      const code = unpackOccupation(row.occ);
      if (code) roles.push(code);
    }
  }
  return {
    levels: agreed(levels),
    places: agreed(places),
    roles: agreed(roles).map((code) => ({ code, name: occupationOf(code)?.name ?? code })),
  };
}

// Never the person's own level, or the kind of role they said they're looking for.
export function skipsJob(
  skips: LearnedSkips,
  job: { seniority: Seniority; location: string; occupation: string | null },
  own: { seniority: Seniority | null; occupation: string | null },
): boolean {
  if (skips.levels.includes(job.seniority) && job.seniority !== own.seniority) return true;
  if (skips.places.includes(job.location)) return true;
  return (
    job.occupation !== null &&
    job.occupation !== own.occupation &&
    skips.roles.some((role) => role.code === job.occupation)
  );
}
