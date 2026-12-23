import { createHash } from "node:crypto";
import { and, desc, eq, lt, notInArray, or, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { matchCache, matchEvents } from "@/db/schema";
import { part, selecting, together, type Part, type Parts } from "@/db/together";
import { log } from "@/lib/log";
import { DAY_MS } from "@/lib/time";

export type CacheParts = {
  variant: string;
  builtAt: number;
  now: number;
  plan: "free" | "pro";
  profileHash: string;
  inputs: unknown;
};

export function matchCacheKey(parts: CacheParts): string {
  const day = Math.floor(parts.now / DAY_MS);
  const facts = JSON.stringify([
    parts.variant,
    parts.builtAt,
    day,
    parts.plan,
    parts.profileHash,
    parts.inputs,
  ]);
  return createHash("sha256").update(facts).digest("base64url").slice(0, 32);
}

// The matches a person is shown, for the ranking's own log.
export type ShownLog = {
  requestId: string;
  variant: string;
  resumeHash: string;
  now: number;
  // Free sees only the first few.
  limit: number;
};

// What a caller wants in the one statement a ranking makes, whichever that is, and where its rows go.
export type Beside = { parts: Parts; found: (rows: Record<string, unknown[]>) => void };

// A kept page; with `shown`, the same statement logs its jobs as seen, but for those the person has passed.
export async function readMatchCache<T>(
  db: Db,
  userId: string,
  key: string,
  shown?: ShownLog & { passed: readonly string[] },
  beside?: Beside,
): Promise<T | null> {
  try {
    const { hit, ...rows } = await together(db, {
      hit: part({ value: matchCache.value }, (row) =>
        selecting
          .select(row)
          .from(matchCache)
          .where(and(eq(matchCache.userId, userId), eq(matchCache.key, key)))
          .limit(1),
      ),
      ...(shown && { logged: loggedFromHit(userId, shown) }),
      ...beside?.parts,
    });
    beside?.found(rows);
    return hit[0] ? (hit[0].value as T) : null;
  } catch (error) {
    log.warn("jobs.cache_read_failed", {}, error);
    return null;
  }
}

// events.ts logImpressions and featureBytes, read from the kept page.
function loggedFromHit(userId: string, shown: ShownLog & { passed: readonly string[] }) {
  const { requestId, variant, resumeHash, now, limit, passed } = shown;
  const features = sql`(
    select decode(string_agg(lpad(to_hex(round(greatest(0, least(1, value::numeric)) * 255)::int), 2, '0'), '' order by n), 'hex')
    from jsonb_array_elements_text(job -> 'features') with ordinality as features(value, n))`;
  return part(
    { id: matchEvents.id },
    ({ id }) => sql`
      insert into ${matchEvents} (id, user_id, request_id, kind, job_id, position, label, features, variant, resume_hash, created_at)
      select gen_random_uuid(), ${userId}::uuid, ${requestId}::uuid, 'impression', (job ->> 'id')::uuid,
        (job ->> 'position')::int, job -> 'match' ->> 'label', ${features}, ${variant}::text, ${resumeHash}::text, ${now}::bigint
      from "hit", jsonb_array_elements("value" -> 'jobs') with ordinality as shown(job, place)
      where not (job ->> 'id')::uuid = any(${`{${passed.join(",")}}`}::uuid[])
      order by place limit ${limit}
      returning ${id}`,
  );
}

export type KeptPage = { key: string; value: unknown };

// Keeps ranked pages and logs the jobs shown, in one statement.
export async function writeMatchCache(
  db: Db,
  userId: string,
  entries: readonly KeptPage[],
  now: number,
  shown?: Part<unknown> | null,
  beside?: Beside,
): Promise<void> {
  if (entries.length === 0 && !shown && !beside) return;
  try {
    const rows = await together(db, {
      ...(entries.length > 0 && {
        kept: part({ key: matchCache.key }, (row) =>
          db
            .insert(matchCache)
            .values(entries.map(({ key, value }) => ({ userId, key, value, createdAt: now })))
            .onConflictDoUpdate({
              target: [matchCache.userId, matchCache.key],
              set: { value: sql.raw(`excluded.${matchCache.value.name}`), createdAt: now },
            })
            .returning(row),
        ),
        pruned: prunedPart(db, userId, entries, now),
      }),
      ...(shown && { shown }),
      ...beside?.parts,
    } as Parts);
    beside?.found(rows);
  } catch (error) {
    if (shown) log.error("jobs.impressions_failed", error);
    else log.warn("jobs.cache_write_failed", {}, error);
  }
}

// Keys carry the day, so earlier days can't be read again; a long browse keeps only its newest pages. The pages being
// written aren't in the table yet as this statement sees it, so they only take up room.
function prunedPart(db: Db, userId: string, entries: readonly KeptPage[], now: number) {
  const older = and(
    eq(matchCache.userId, userId),
    notInArray(
      matchCache.key,
      entries.map(({ key }) => key),
    ),
  );
  const newest = db
    .select({ key: matchCache.key })
    .from(matchCache)
    .where(older)
    .orderBy(desc(matchCache.createdAt), matchCache.key)
    .limit(Math.max(0, MATCH_CACHE_PER_ACCOUNT - entries.length));
  const stale = or(
    lt(matchCache.createdAt, Math.floor(now / DAY_MS) * DAY_MS),
    notInArray(matchCache.key, newest),
  );
  return part({ key: matchCache.key }, (row) =>
    db.delete(matchCache).where(and(older, stale)).returning(row),
  );
}

export const MATCH_CACHE_MAX_AGE_MS = DAY_MS;
export const MATCH_CACHE_PER_ACCOUNT = 12;
