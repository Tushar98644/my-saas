import { sessionCookieKey } from "@/features/auth/lib/session-cookie";
import type { PerPlan } from "@/config/plans";
import { afterResponse } from "@/lib/api/after-response";
import { log } from "@/lib/log";
import { DAY_MS, HOUR_MS, MINUTE_MS } from "@/lib/time";
import { burstAllowed, burstSpent } from "./burst-limit";

// For everybody together: a scraper with thousands of addresses stays under any limit per address.
export const CEILINGS = {
  api: { hour: 9_000, day: 45_000 },
  // Apart from the API, so that a flood there never refuses Google a page.
  pages: { hour: 1_800, day: 9_000 },
  crawlers: { hour: 1_000, day: 5_000 },
  board: { hour: 3_000, day: 12_000 },
  mcp: { hour: 300, day: 1_500 },
  claude: { hour: 300, day: 1_500 },
  activity: { hour: 12_000, day: 45_000 },
  // Never shut: past it the owner is told.
  open: { hour: 2_000, day: 10_000 },
} as const;
export type Door = keyof typeof CEILINGS;

// Counted once the answer is out, so each server may let this many more in past a shut door.
export const CEILING_BATCH = 10;

// One session shared by a thousand addresses gets no further than one person.
const PER_ACCOUNT_PER_DAY = { free: 500, pro: 1_500 } as const satisfies PerPlan;
// Checking a session can mean asking Supabase, so one that didn't work is tried this often.
const BAD_SESSION_TRIES = 3;
const BAD_SESSIONS_PER_HOUR = 20;
const OUTAGE_PER_MINUTE = 10;

type Seen = { pending: number; shutUntil: number };
const doors = new Map<Door, Seen>();

export async function pastCeiling(
  door: Door,
  network: string,
  { cost = 1, now = Date.now(), req }: { cost?: number; now?: number; req?: Request } = {},
): Promise<number | null> {
  const shutFor = await countCalls(door, cost, now);
  return shutFor === 0 || (await pastShutDoor(network, { now, req })) ? null : shutFor;
}

export async function countCalls(door: Door, cost = 1, now = Date.now()): Promise<number> {
  const seen = doors.get(door) ?? { pending: 0, shutUntil: 0 };
  doors.set(door, seen);
  if (seen.shutUntil > now) return seen.shutUntil - now;
  const batches = Math.floor(seen.pending / CEILING_BATCH);
  seen.pending += cost;
  if (Math.floor(seen.pending / CEILING_BATCH) > batches) {
    const calls = seen.pending;
    seen.pending = 0;
    await afterResponse([() => addCalls(door, seen, calls, now)]);
  }
  return 0;
}

// For limits only: it doesn't see a session revoked elsewhere.
export async function memberId(network: string, now = Date.now()): Promise<string | null> {
  const session = await sessionCookieKey().catch(() => null);
  if (session === null) return null;
  const [good, bad] = [`past-door:good:${session}`, `past-door:bad:${session}`];
  const all = `past-door:bad:${network}`;
  if (burstSpent(bad, BAD_SESSION_TRIES, HOUR_MS, now)) return null;
  if (!burstSpent(good, 1, DAY_MS, now) && burstSpent(all, BAD_SESSIONS_PER_HOUR, HOUR_MS, now))
    return null;
  const { sessionHint } = await import("@/features/auth/lib/session");
  const { id, unsure } = await sessionHint().catch(() => ({ id: null, unsure: true }));
  if (id === null) {
    if (!unsure) burstAllowed(bad, BAD_SESSION_TRIES, HOUR_MS, now);
    burstAllowed(all, BAD_SESSIONS_PER_HOUR, HOUR_MS, now);
    return null;
  }
  burstAllowed(good, 1, DAY_MS, now);
  return id;
}

const answered = new WeakMap<Request, Promise<boolean>>();

export function pastShutDoor(
  network: string,
  { now = Date.now(), req }: { now?: number; req?: Request } = {},
): Promise<boolean> {
  const answer = (req && answered.get(req)) ?? memberMayPass(network, now);
  if (req) answered.set(req, answer);
  return answer;
}

async function memberMayPass(network: string, now: number): Promise<boolean> {
  const id = await memberId(network, now);
  if (id === null) return false;
  const key = `past-door:any:${id}`;
  // Refused once, it isn't counted again: a shared session would keep the database busy.
  if (burstSpent(`${key}:refused`, 1, DAY_MS, now)) return false;
  try {
    const { rateLimitForPlan } = await import("./rate-limit");
    const most = PER_ACCOUNT_PER_DAY;
    const { result } = await rateLimitForPlan("past-door:any", id, most, DAY_MS, { now });
    if (!result.allowed) burstAllowed(`${key}:refused`, 1, DAY_MS, now);
    return result.allowed;
  } catch {
    return burstAllowed(key, OUTAGE_PER_MINUTE, MINUTE_MS, now);
  }
}

async function addCalls(door: Door, seen: Seen, cost: number, now: number): Promise<void> {
  const { hour, day } = CEILINGS[door];
  let shutFor = 0;
  try {
    const { rateLimitsAtOnce } = await import("./rate-limit");
    const results = await rateLimitsAtOnce(
      [
        { key: `ceiling:${door}:hour`, max: hour, windowMs: HOUR_MS, cost },
        { key: `ceiling:${door}:day`, max: day, windowMs: DAY_MS, cost },
      ],
      now,
    );
    shutFor = Math.max(...results.map((result) => result.retryAfterMs));
    reportHigh(door, day - (results[1]?.remaining ?? day), day, cost);
  } catch (error) {
    seen.pending += cost;
    if (seen.pending >= hour / 10) shutFor = MINUTE_MS;
    log.warn("ceiling.count_failed", { door }, error);
  }
  // A batch counted earlier may answer later: it never opens a door another one shut.
  seen.shutUntil = Math.max(seen.shutUntil, shutFor > 0 ? now + shutFor : 0);
  if (shutFor > 0) reportShut(door);
}

export function reportShut(door: string): void {
  if (burstAllowed(`ceiling-report:${door}`, 1, HOUR_MS))
    log.error("ceiling.reached", new Error(`Too many calls in total: ${door}`), { door });
}

export function reportHigh(door: string, count: number, max: number, cost = 1): void {
  const high = max / 3;
  if (count >= high && count - cost < high)
    log.error("ceiling.high", new Error(`A third of the day's calls are used: ${door}`), { door });
}

export function resetCeilingsForTests(): void {
  doors.clear();
}
