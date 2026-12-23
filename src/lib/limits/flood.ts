import { hasSessionCookie } from "@/features/auth/lib/session-cookie";
import { fail, NO_STORE } from "@/lib/api/respond";
import { clientNetwork } from "@/lib/http";
import { DAY_MS, HOUR_MS, MINUTE_MS, retryAfterHeader, waitLong } from "@/lib/time";
import { burstLimit } from "./burst-limit";
import { countCalls, pastCeiling, pastShutDoor } from "./ceiling";
import { isSearchEngine, saysSearchEngine } from "./search-engine";

// Every API route stands behind this, before it reads a cookie, a body or the database (withApiLocale, extensionRoute).
// A route's own limits come on top. Left out: cron, which proves who it is, the payment webhook and the AI apps' door,
// which have their own, and fixed answers, which cost no more than a refusal (guards.test.ts lists them).

// The fastest person makes about 60 calls a minute.
export const CALLS_PER_MINUTE = 90;
// One network's calls without a session, whose fastest person makes about 30 a minute, 160 an hour and 400 a day. A
// fifteenth of what everybody has together (ceiling.ts), so no address uses that up. The hour and the day hold for a
// network with a session too: a cookie's name can be made up, so past them the session itself is checked (pastShutDoor).
export const SIGNED_OUT = { minute: 40, hour: 200, day: 500 } as const;

// Never shut to everybody: signing in is the way past a shut door, and the links in our emails must always work. One
// network still gets no more of them than SIGNED_OUT.
const OPEN =
  /^\/(?:(?:api\/)?auth|api\/(?:notifications\/unsubscribe|company-alerts\/(?:confirm|unsubscribe)))(?:\/|$)/;
// The extension signs in without a cookie and has limits per account and for made-up tokens (extension/lib/route.ts).
const EXTENSION = "/api/extension/";
// Each held by its own route: the note a page sends of a visit, which on a good day would use up everybody's calls, and
// the health check, which must not read a busy day as an outage and answers from memory.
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

// How long a network that used up its hour or its day waits, or null.
function pastOwn(key: string, network: string, most: { hour: number; day: number }): number | null {
  const waits = [
    burstLimit(`${key}:hour:${network}`, most.hour, HOUR_MS),
    burstLimit(`${key}:day:${network}`, most.day, DAY_MS),
  ].map(({ retryAfterMs }) => retryAfterMs);
  return Math.max(...waits) || null;
}

// The pages made on request, whose copies the CDN keeps: only a page nobody asked for lately comes here, or one with a
// made-up query string, so a person needs few of them, and ten addresses can't use up everybody's hour (ceiling.ts). A
// real search engine is held by the minute only: it reads more in a day than a person.
const PAGES = { minute: 30, hour: 60, day: 200 } as const;

export async function refusePageFlood(req: Request): Promise<Response | null> {
  const network = clientNetwork(req);
  const minute = burstLimit(`flood:page:${network}`, PAGES.minute, MINUTE_MS);
  if (!minute.allowed) return busyPage(minute.retryAfterMs);
  const named = saysSearchEngine(req);
  if (named && (await isSearchEngine(req))) return null;
  const own = pastOwn("flood:page", network, PAGES);
  if (own !== null) return (await pastShutDoor(network, { req })) ? null : busyPage(own);
  const wait = await pastCeiling(named ? "crawlers" : "pages", network, { req });
  return wait === null ? null : busyPage(wait);
}

// A page of plain words: the site's own shell would cost the work this saves.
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

// The answer when a door is shut to everybody without an account (ceiling.ts).
export function tooBusy(retryAfterMs: number): Response {
  return fail(
    "rate_limited",
    TOO_BUSY,
    429,
    { ...NO_STORE, ...retryAfterHeader(retryAfterMs) },
    "busy",
  );
}
