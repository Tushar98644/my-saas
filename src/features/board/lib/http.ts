import { getDb, type Db } from "@/db/client";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { clientIp, ipBucket } from "@/lib/http";
import { burstLimit } from "@/lib/limits/burst-limit";
import { retryAfterHeader, waitText, type RateLimitResult } from "@/lib/limits/rate-limit";
import { log } from "@/lib/log";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { jobsMadeAt } from "./data";

// Per network only: a device cookie would make every answer uncacheable. Only CDN misses reach here. Counted in this
// server's memory: a row written per question made the database the slowest part of an answer that needs no database.
export const BOARD_LIMITS = { perIpPerHour: 1200 } as const;

export function limitBoard(req: Request, now = Date.now()): RateLimitResult | null {
  const limit = burstLimit(
    `board:ip:${ipBucket(clientIp(req))}`,
    BOARD_LIMITS.perIpPerHour,
    HOUR_MS,
    now,
  );
  return limit.allowed ? null : limit;
}

// The same answer for everyone, and the jobs change once a day: the CDN keeps each answer until the next run's files
// are due, then asks again every `least` seconds, serving the old answer meanwhile for as long as `stale`. Browsers
// keep it `browser` seconds. "Last 24 hours" is asked again within the hour.
export async function untilNextRun(
  { asked = "", browser = 60, least = 900, stale = 3_600 },
  now = Date.now(),
): Promise<string> {
  const made = await jobsMadeAt();
  const left = made === null ? 0 : Math.floor((made + DAY_MS - now) / 1_000);
  const most = new URLSearchParams(asked).get("posted") === "24h" ? 3_600 : DAY_MS / 1_000;
  const kept = Math.min(Math.max(left, least), most);
  return `public, max-age=${browser}, s-maxage=${kept}, stale-while-revalidate=${stale}`;
}
export const jobCache = () => untilNextRun({ browser: 300, least: 3_600, stale: 86_400 });
export const BOARD_POST_CACHE =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
export const REDIRECT_CACHE = "public, max-age=3600, s-maxage=86400";
export const BAD_CACHE = "public, max-age=300, s-maxage=3600";

export const cachedFor = (cache: string) => ({ headers: { "Cache-Control": cache } });

export const redirectTo = (location: string) =>
  new Response(null, {
    status: 308,
    headers: { Location: location, "Cache-Control": REDIRECT_CACHE },
  });

// One board read for anyone: too many at once is a 429, nothing found a 404 with `missing`, and a thrown error is
// logged as `<name>_failed` and answered with `failed`.
export async function boardAnswer(
  req: Request,
  { name, missing = "", failed }: { name: string; missing?: string; failed: string },
  read: () => Promise<Response | null>,
): Promise<Response> {
  try {
    const hit = limitBoard(req);
    if (hit) {
      log.info(`${name}_rate_limited`, {});
      return fail(
        "rate_limited",
        `That's a lot at once. Try again in ${waitText(hit.retryAfterMs)}.`,
        429,
        { ...NO_STORE, ...retryAfterHeader(hit.retryAfterMs) },
      );
    }
    return (await read()) ?? fail("not_found", missing, 404, { "Cache-Control": BAD_CACHE });
  } catch (error) {
    log.error(`${name}_failed`, error);
    return fail("server_error", failed, 500, NO_STORE);
  }
}

// A search the CDN keeps, the same answer for everyone. A query not in canonical form is sent to the one that is, so
// equal queries share one entry. `size` is what the log counts.
export function boardSearch<Query, Answer extends object>({
  name,
  failed,
  parse,
  read,
  size,
}: {
  name: string;
  failed: string;
  parse: (
    params: URLSearchParams,
  ) => { ok: true; query: Query; canonical: string } | { ok: false; message: string };
  read: (db: Db, query: Query) => Promise<Answer>;
  size: (answer: Answer) => number;
}) {
  return withApiLocale(async function GET(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const parsed = parse(url.searchParams);
    if (!parsed.ok) return fail("bad_request", parsed.message, 400, { "Cache-Control": BAD_CACHE });
    const { query, canonical } = parsed;
    if (url.search.replace(/^\?/, "") !== canonical)
      return redirectTo(canonical ? `${url.pathname}?${canonical}` : url.pathname);
    return boardAnswer(req, { name, failed }, async () => {
      const started = performance.now();
      const answer = await read(await getDb(), query);
      log.info(`${name}_served`, {
        size: size(answer),
        ms: Math.round(performance.now() - started),
      });
      return ok(answer, cachedFor(await untilNextRun({ asked: canonical })));
    });
  });
}

// Something about one job on the board, by its public id.
export function boardJob(
  name: string,
  failed: string,
  read: (db: Db, id: string) => Promise<Response | null>,
) {
  const missing = "That job isn't here any more.";
  return withApiLocale(async function GET(
    req: Request,
    context: { params: Promise<{ id: string }> },
  ): Promise<Response> {
    const { id } = await context.params;
    if (listingIdOf(id) === null)
      return fail("not_found", missing, 404, { "Cache-Control": BAD_CACHE });
    return boardAnswer(req, { name, missing, failed }, async () => read(await getDb(), id));
  });
}
