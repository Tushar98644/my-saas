import { sessionCookieKey } from "@/features/auth/lib/session-cookie";
import type { PerPlan } from "@/config/plans";
import { afterResponse } from "@/lib/api/after-response";
import { log } from "@/lib/log";
import { DAY_MS, HOUR_MS, MINUTE_MS } from "@/lib/time";
import { burstAllowed, burstSpent } from "./burst-limit";

// What everybody together may ask of a door, whatever addresses they come from: a scraper with thousands of them
// stays under any limit per address (docs/architecture.md "Nobody carries the job list off"). Past it a door is shut to
// anyone without an account until the hour or the day ends. Tripled on 2026-12-23, so that a day with many real visitors
// shuts nobody out (owner); at a third of a day's the owner hears of it (reportHigh). One
// network gets a small share of each (flood.ts, board/lib/http.ts, mcp/route.ts, activity/route.ts): otherwise one
// address could shut a door for everybody. They hold the database, the job list and the paid services: a refused call is
// still a function run, which only the firewall stops (docs/setup.md 1b).
export const CEILINGS = {
  // Every API call, but for the page's own note of a visit, which has its own door.
  api: { hour: 9_000, day: 45_000 },
  // Pages made on request: a company, a city, a startup list. Apart from the API, so that a flood there never
  // refuses Google a page.
  pages: { hour: 1_800, day: 9_000 },
  // The same pages, for a visitor who only says it is a search engine (search-engine.ts); the real ones aren't counted.
  crawlers: { hour: 1_000, day: 5_000 },
  // Board answers worked out for one question: the CDN's copies and the ready answers aren't counted.
  board: { hour: 3_000, day: 12_000 },
  // Tool calls from AI apps, ten jobs each. Claude's, proven by their address (mcp/route.ts), have a door of their own.
  mcp: { hour: 300, day: 1_500 },
  claude: { hour: 300, day: 1_500 },
  // Page views and events sent on to PostHog, up to 20 a call.
  activity: { hour: 12_000, day: 45_000 },
  // Sign-in, the links in our emails and the extension. Never shut (flood.ts): past it the owner is told.
  open: { hour: 2_000, day: 10_000 },
} as const;
export type Door = keyof typeof CEILINGS;

// Calls are added to the shared count this many at a time, once the answer is out: no call waits for the database, and
// each server may let this many more in before it hears that a door is shut.
export const CEILING_BATCH = 10;

// What one account may still do in a day behind shut doors, all of them together: one session shared by a thousand
// addresses gets no further than one person. It comes after its network's 500 (flood.ts), which everybody on the same
// connection shares. A person's busiest day is about 900; Pro's 500 jobs opened (daily-jobs.ts) take about 1,000.
const PER_ACCOUNT_PER_DAY = { free: 500, pro: 1_500 } as const satisfies PerPlan;
// Checking a session can mean asking Supabase, so in an hour one that didn't work is tried this often, and a network's
// all together. One this server has seen work is always looked at: a colleague's old session never shuts it out.
const BAD_SESSION_TRIES = 3;
const BAD_SESSIONS_PER_HOUR = 20;
// An account's calls past a shut door while the database can't count them.
const OUTAGE_PER_MINUTE = 10;

type Seen = { pending: number; shutUntil: number };
const doors = new Map<Door, Seen>();

// How long the door stays shut for this caller, or null when it is open. `cost`: how much one call takes.
export async function pastCeiling(
  door: Door,
  network: string,
  { cost = 1, now = Date.now(), req }: { cost?: number; now?: number; req?: Request } = {},
): Promise<number | null> {
  const shutFor = await countCalls(door, cost, now);
  return shutFor === 0 || (await pastShutDoor(network, { now, req })) ? null : shutFor;
}

// Adds calls to a door's count and says how long it stays shut, 0 when it is open. Past it nothing more is counted.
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

// The account this caller is signed in to, or null: for limits only, as it doesn't see a session revoked elsewhere.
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
    // An outage of Supabase's is no mark against the session, only one of the network's tries.
    if (!unsure) burstAllowed(bad, BAD_SESSION_TRIES, HOUR_MS, now);
    burstAllowed(all, BAD_SESSIONS_PER_HOUR, HOUR_MS, now);
    return null;
  }
  burstAllowed(good, 1, DAY_MS, now);
  return id;
}

const answered = new WeakMap<Request, Promise<boolean>>();

// Whether a shut door opens for this caller: an account, for so many calls a day. With `req`, a request that meets
// several shut doors is one call.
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
  // Once refused it isn't counted again: one session shared by a thousand addresses would keep the database busy.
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

// The database part loads on first use: some doors never need it themselves.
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
    // Counted again with the next batch. Until then this server lets no more than a tenth of the hour in by itself.
    seen.pending += cost;
    if (seen.pending >= hour / 10) shutFor = MINUTE_MS;
    log.warn("ceiling.count_failed", { door }, error);
  }
  // A batch counted earlier may answer later: it never opens a door another one shut.
  seen.shutUntil = Math.max(seen.shutUntil, shutFor > 0 ? now + shutFor : 0);
  if (shutFor > 0) reportShut(door);
}

// An error, so Sentry tells the owner; once an hour from each server.
export function reportShut(door: string): void {
  if (burstAllowed(`ceiling-report:${door}`, 1, HOUR_MS))
    log.error("ceiling.reached", new Error(`Too many calls in total: ${door}`), { door });
}

// A good day or an attack: told once, by the call that takes a day's total past a third.
export function reportHigh(door: string, count: number, max: number, cost = 1): void {
  const high = max / 3;
  if (count >= high && count - cost < high)
    log.error("ceiling.high", new Error(`A third of the day's calls are used: ${door}`), { door });
}

export function resetCeilingsForTests(): void {
  doors.clear();
}
