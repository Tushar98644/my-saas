import { and, eq, gt, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db/client";
import { rateLimits } from "@/db/schema";
import { insertFrom, part, together, type Part, type Parts, type RowsOf } from "@/db/together";
import { HOUR_MS, retryAfterHeader } from "@/lib/time";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
};

// cost: how much one call takes, 1 unless said.
export type Limit = { key: string; max: number; windowMs: number; cost?: number };
// Counted in the statement that reads an account. whole: the key isn't the account's own; when: only then counted.
export type AnyonesLimit = Limit & { whole?: boolean; when?: SQL };

// Old windows go in the daily cleanup (src/lib/cron/cleanup.ts), never in a request.
// Keys embed caller-controlled text (emails, forwarded IPs), so cap them to keep rows small.
const MAX_KEY_LENGTH = 512;

export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): Promise<RateLimitResult> {
  const asked = { key, max: limit, windowMs };
  const { count } = await together(await getDb(), { count: limitPart(asked, now) });
  return limitResult(asked, count[0]?.count ?? 0, now);
}

// One call counted against a limit, as a part of a larger statement; `from` decides whether it is counted at all.
// `owner` ends the key when only the statement itself knows whose it is.
export function limitPart(
  { key, windowMs, cost = 1 }: Pick<Limit, "key" | "windowMs" | "cost">,
  now: number,
  from: SQL = sql``,
  owner?: SQL,
): Part<{ count: number }> {
  const clipped = key.slice(0, MAX_KEY_LENGTH);
  return insertFrom(rateLimits, {
    values: {
      key: owner ? sql`(${clipped}::text || ${owner}::text)` : clipped,
      windowStart: windowStartOf(now, windowMs),
      count: cost,
    },
    from,
    conflict: {
      on: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + ${cost}::integer` },
    },
    returning: { count: rateLimits.count },
  });
}

export function limitResult(
  { max, windowMs }: Pick<Limit, "max" | "windowMs">,
  count: number,
  now: number,
): RateLimitResult {
  const allowed = count <= max;
  return {
    allowed,
    remaining: Math.max(0, max - count),
    retryAfterMs: allowed ? 0 : windowStartOf(now, windowMs) + windowMs - now,
  };
}

// Several limits in one statement, each counted only when the one before it allowed the call. The first that
// refuses, or null when all allow it.
export async function rateLimitsInTurn(
  limits: readonly Limit[],
  now = Date.now(),
): Promise<Refusal | null> {
  return (await limitsBeside(limits, {}, now)).refused;
}

export type Refusal = { index: number; result: RateLimitResult };

// The same, with rows the caller wants from the same trip.
export async function limitsBeside<P extends Parts>(
  limits: readonly Limit[],
  reads: P,
  now = Date.now(),
): Promise<{ refused: Refusal | null; rows: RowsOf<P> }> {
  const rows = (await together(await getDb(), {
    ...limitParts(limits, now),
    ...reads,
  } as Parts)) as RowsOf<P> & Record<string, { count: number }[]>;
  return { refused: firstRefused(limits, rows, now), rows };
}

// The same, each counted whatever the others say.
export async function rateLimitsAtOnce(
  limits: readonly Limit[],
  now = Date.now(),
): Promise<RateLimitResult[]> {
  const parts = limits.map((limit, index) => [limitName(index), limitPart(limit, now)] as const);
  const counts = await together(await getDb(), Object.fromEntries(parts));
  return limits.map((limit, index) =>
    limitResult(limit, counts[limitName(index)]?.[0]?.count ?? 0, now),
  );
}

const limitName = (index: number) => `limit${index}`;

// The parts rateLimitsInTurn counts with, for a statement that does more; `from` gates the first of them, and
// `owner` ends every key that isn't whole.
export function limitParts(
  limits: readonly AnyonesLimit[],
  now: number,
  from?: SQL,
  owner?: SQL,
): Record<string, Part<{ count: number }>> {
  const parts: Record<string, Part<{ count: number }>> = {};
  limits.forEach((limit, index) => {
    const before = limits[index - 1];
    const allowed = before && sql`"count" <= ${before.max}`;
    const gate = before
      ? sql`from ${sql.identifier(limitName(index - 1))} where ${and(allowed, limit.when)}`
      : from;
    parts[limitName(index)] = limitPart(limit, now, gate, limit.whole ? undefined : owner);
  });
  return parts satisfies Parts;
}

export function firstRefused(
  limits: readonly Limit[],
  counts: Record<string, { count: number }[] | undefined>,
  now: number,
): Refusal | null {
  for (const [index, limit] of limits.entries()) {
    const taken = counts[limitName(index)]?.[0];
    if (!taken) return null;
    const result = limitResult(limit, taken.count, now);
    if (!result.allowed) return { index, result };
  }
  return null;
}

// Use the `now` the call was counted with, so a late give-back can't credit the next window. False when `cap`, itself
// counted by the try, allows no more give-backs.
export async function giveBackRateLimit(
  key: string,
  windowMs: number,
  now: number,
  cap?: Limit,
): Promise<boolean> {
  const { cap: tries } = await together(await getDb(), {
    ...(cap && { cap: limitPart(cap, now) }),
    back: part(
      { key: rateLimits.key },
      (row) =>
        sql`update ${rateLimits} set count = ${rateLimits.count} - 1 where ${and(
          eq(rateLimits.key, key.slice(0, MAX_KEY_LENGTH)),
          eq(rateLimits.windowStart, windowStartOf(now, windowMs)),
          gt(rateLimits.count, 0),
          cap && sql`(select "count" from "cap") <= ${cap.max}`,
        )} returning ${row.key}`,
    ),
  });
  return !cap || limitResult(cap, tries?.[0]?.count ?? 0, now).allowed;
}

function windowStartOf(now: number, windowMs: number): number {
  if (!(windowMs > 0)) throw new RangeError("rateLimit: windowMs must be positive");
  return Math.floor(now / windowMs) * windowMs;
}

// Lives in @/lib/time so light routes can name it without loading the database.
export { retryAfterHeader };

export function waitText(retryAfterMs: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60_000));
  return minutes === 1 ? "1 minute" : `${minutes} minutes`;
}

export function waitLong(retryAfterMs: number): string {
  if (retryAfterMs < HOUR_MS) return waitText(retryAfterMs);
  const hours = Math.ceil(retryAfterMs / HOUR_MS);
  return hours === 1 ? "1 hour" : `${hours} hours`;
}
