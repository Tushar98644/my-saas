import { hasSessionCookie } from "@/features/auth/lib/session-cookie";
import { fail, NO_STORE } from "@/lib/api/respond";
import { clientNetwork } from "@/lib/http";
import { DAY_MS, HOUR_MS, MINUTE_MS, retryAfterHeader, waitLong } from "@/lib/time";
import { burstLimit } from "./burst-limit";
import { countCalls, pastCeiling, pastShutDoor } from "./ceiling";
import { isSearchEngine, saysSearchEngine } from "./search-engine";

// Runs before a route reads a cookie, a body or the database; its own limits come on top.

export const CALLS_PER_MINUTE = 90;
// A fifteenth of everybody's total, so no address uses that up. A cookie's name can be made up.
export const SIGNED_OUT = { minute: 40, hour: 200, day: 500 } as const;

// Never shut to everybody: signing in is the way past a shut door, and email links must work.
const OPEN =
  /^\/(?:(?:api\/)?auth|api\/(?:notifications\/unsubscribe|company-alerts\/(?:confirm|unsubscribe)))(?:\/|$)/;
const EXTENSION = "/api/extension/";
// Held by their own routes: a health check must not read a busy day as an outage.
const OWN_LIMITS: readonly string[] = ["/api/activity", "/api/health"];

export async function refuseFlood(req: Request): Promise<Response | null> {
  const network = clientNetwork(req);
  const limit = burstLimit(`flood:${network}`, CALLS_PER_MINUTE, MINUTE_MS);
  if (!limit.allowed) return tooFast(limit.retryAfterMs);
  const { pathname } = new URL(req.url);
  if (OWN_LIMITS.includes(pathname)) return null;
  const open = OPEN.test(pathname);
  if (open || pathname.startsWith(EXTENSION)) await countCalls("open");
  if (pathname.startsWith(EXTENSION)) return null;
  const key = open ? "flood:open" : "flood:own";
  const member = !open && (await hasSessionCookie().catch(() => false));
  if (!member) {
    const minute = burstLimit(`${key}:${network}`, SIGNED_OUT.minute, MINUTE_MS);
    if (!minute.allowed) return tooFast(minute.retryAfterMs);
  }
  // Before the total, so what one network is refused never counts for everybody.
  const own = pastOwn(key, network, SIGNED_OUT);
  if (own !== null) {
    if (open) return tooFast(own);
    if (await pastShutDoor(network, { req })) return null;
    return member ? tooFast(own) : tooBusy(own);
  }
  if (open) return null;
  const wait = await pastCeiling("api", network, { req });
  return wait === null ? null : tooBusy(wait);
}

function pastOwn(key: string, network: string, most: { hour: number; day: number }): number | null {
  const waits = [
    burstLimit(`${key}:hour:${network}`, most.hour, HOUR_MS),
    burstLimit(`${key}:day:${network}`, most.day, DAY_MS),
  ].map(({ retryAfterMs }) => retryAfterMs);
  return Math.max(...waits) || null;
}

// The CDN keeps these, so a person needs few.
const PAGES = { minute: 30, hour: 60, day: 200 } as const;
// A 429 slows a search engine's whole crawl, so its count is far above what one address asks for.
export const ENGINE_PAGES_A_MINUTE = 300;

export async function refusePageFlood(req: Request): Promise<Response | null> {
  const network = clientNetwork(req);
  const named = saysSearchEngine(req);
  if (named && (await isSearchEngine(req))) {
    const engine = burstLimit(`flood:engine:${network}`, ENGINE_PAGES_A_MINUTE, MINUTE_MS);
    return engine.allowed ? null : busyPage(engine.retryAfterMs);
  }
  const minute = burstLimit(`flood:page:${network}`, PAGES.minute, MINUTE_MS);
  if (!minute.allowed) return busyPage(minute.retryAfterMs);
  const own = pastOwn("flood:page", network, PAGES);
  if (own !== null) return (await pastShutDoor(network, { req })) ? null : busyPage(own);
  const wait = await pastCeiling(named ? "crawlers" : "pages", network, { req });
  return wait === null ? null : busyPage(wait);
}

const busyPage = (retryAfterMs: number) =>
  new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Otto is busy</title><body style="font:18px/1.6 Georgia,serif;max-width:34rem;margin:18vh auto;padding:0 1.5rem"><h1 style="font-size:1.6rem">Otto is very busy right now</h1><p>Please open this page again in ${waitLong(retryAfterMs)}. <a href="/" style="color:inherit">See the newest jobs</a></p>`,
    {
      status: 429,
      headers: {
        ...NO_STORE,
        ...retryAfterHeader(retryAfterMs),
        "Content-Type": "text/html; charset=utf-8",
      },
    },
  );

export const tooFast = (retryAfterMs: number) =>
  fail("rate_limited", `That's a lot at once. Try again in ${waitLong(retryAfterMs)}.`, 429, {
    ...NO_STORE,
    ...retryAfterHeader(retryAfterMs),
  });

export const TOO_BUSY = "Otto is very busy right now. Sign in to keep going, or try again later.";

export function tooBusy(retryAfterMs: number): Response {
  return fail(
    "rate_limited",
    TOO_BUSY,
    429,
    { ...NO_STORE, ...retryAfterHeader(retryAfterMs) },
    "busy",
  );
}
