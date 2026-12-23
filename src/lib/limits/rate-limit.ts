import { and, eq, gt, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db/client";
import { asPlan, type PerPlan } from "@/config/plans";
import { rateLimits, users } from "@/db/schema";
import {
  insertFrom,
  part,
  selecting,
  together,
  type Part,
  type Parts,
  type RowsOf,
} from "@/db/together";
import { retryAfterHeader, waitLong, waitText } from "@/lib/time";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
};

// cost: how much one call takes, 1 unless said.
export type Limit = { key: string; max: number; windowMs: number; cost?: number };
// Counted in the statement that reads an account. whole: the key isn't the account's own; when: only then counted;
// once: what the call asks for, which this limit and those after it count only the first time in a window.
export type AnyonesLimit = Limit & { whole?: boolean; when?: SQL; once?: string };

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
  return insertFrom(rateLimits, {
    values: {
      key: storedKey(key, owner),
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

function storedKey(key: string, owner?: SQL): string | SQL {
  const clipped = key.slice(0, MAX_KEY_LENGTH);
  return owner ? sql`(${clipped}::text || ${owner}::text)` : clipped;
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

// One account's use, against its plan's number; `reads` come from the same trip. An account without a row yet is new.
export async function rateLimitForPlan(
  key: string,
  userId: string,
  most: PerPlan,
  windowMs: number,
  { reads = {}, now = Date.now() }: { reads?: Parts; now?: number } = {},
): Promise<{ result: RateLimitResult; rows: Record<string, unknown[]> }> {
  const limit = { key: `${key}:user:${userId}`, windowMs };
  const rows = await together(await getDb(), {
    ...reads,
    used: limitPart(limit, now),
    account: part({ plan: users.plan }, (row) =>
      selecting.select(row).from(users).where(eq(users.id, userId)),
    ),
  });
  const max = most[asPlan(rows.account[0]?.plan) ?? "free"];
  return { result: limitResult({ max, windowMs }, rows.used[0]?.count ?? 0, now), rows };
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

export const limitName = (index: number) => `limit${index}`;

const onceKey = ({ key, once }: AnyonesLimit) => `once:${once}:${key}`;

const notYet = (limit: AnyonesLimit, now: number, owner?: SQL) =>
  limit.once
    ? sql`not exists (select from ${rateLimits} where ${and(
        eq(rateLimits.key, storedKey(onceKey(limit), owner)),
        eq(rateLimits.windowStart, windowStartOf(now, limit.windowMs)),
      )})`
    : undefined;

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
      ? sql`from ${sql.identifier(limitName(index - 1))} where ${and(allowed, limit.when, notYet(limit, now, owner))}`
      : from;
    parts[limitName(index)] = limitPart(limit, now, gate, limit.whole ? undefined : owner);
  });
  const index = limits.findIndex(({ once }) => once);
  const limit = limits[index];
  if (limit) {
    // Noted only when no limit refused the call: what was refused once isn't free the next time.
    const passed = limits
      .slice(index)
      .map(
        ({ max }, later) =>
          sql`not exists (select from ${sql.identifier(limitName(index + later))} where "count" > ${max})`,
      );
    const gate = sql`from ${sql.identifier(limitName(index))} where ${and(...passed)}`;
    parts.once = limitPart({ key: onceKey(limit), windowMs: limit.windowMs }, now, gate, owner);
  }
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

// A visitor's own limits, for a call that came to nothing. Given back only as often as each limit itself allows, so
// that nobody can ask without end.
export const giveBackOwn = (own: readonly Limit[], why: string, now: number): Promise<unknown> =>
  Promise.all(
    own.map((limit) =>
      giveBackRateLimit(limit.key, limit.windowMs, now, { ...limit, key: `${limit.key}:${why}` }),
    ),
  ).catch(() => {});

function windowStartOf(now: number, windowMs: number): number {
  if (!(windowMs > 0)) throw new RangeError("rateLimit: windowMs must be positive");
  return Math.floor(now / windowMs) * windowMs;
}

// They live in @/lib/time so light routes can name them without loading the database.
export { retryAfterHeader, waitLong, waitText };
