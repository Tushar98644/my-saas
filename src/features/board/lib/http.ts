import { getDb, type Db } from "@/db/client";
import { hasSessionCookie, signedIn } from "@/features/auth/lib/session";
import { jobsMadeAt } from "@/features/jobs/lib/files/read";
import { dailyJobs, tooManyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { seesFullJobs } from "@/features/jobs/lib/match/paywall";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { usedUp } from "@/lib/api/limits";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { clientNetwork } from "@/lib/http";
import { burstLimit } from "@/lib/limits/burst-limit";
import { pastCeiling, pastShutDoor } from "@/lib/limits/ceiling";
import { tooBusy } from "@/lib/limits/flood";
import { log } from "@/lib/log";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { FREE_PAGES, type PageDoor } from "./page-door";

// Answers worked out for one network, all else on the board coming from copies: past them, an account is needed. Per
// network only, as a device cookie would make every answer uncacheable, and in this server's memory: a row written per
// question made the database the slowest part of an answer that needs no database.
export const WORKED_OUT = { hour: 60, day: 300 } as const;
// Of those, job searches (owner, 2026-12-23): the common ones have ready answers, which aren't counted.
export const SEARCHES_PER_DAY = 50;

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
const MEMBERS_CACHE = "private, max-age=300";
export const BAD_CACHE = "public, max-age=300, s-maxage=3600";

export const cachedFor = (cache: string) => ({ headers: { "Cache-Control": cache } });

export const redirectTo = (location: string) =>
  new Response(null, {
    status: 308,
    headers: { Location: location, "Cache-Control": REDIRECT_CACHE },
  });

// Before an answer is worked out for one question: one network's questions have a limit, and everybody's a ceiling.
class Shut extends Error {
  constructor(
    readonly retryAfterMs: number,
    readonly answer: (retryAfterMs: number, signedOut: boolean) => Response = tooBusy,
  ) {
    super("The board is past its ceiling");
  }
}
export async function mayWorkOut(req: Request, jobSearch = false): Promise<void> {
  const network = clientNetwork(req);
  if (jobSearch) {
    const searches = burstLimit(`board:searches:${network}`, SEARCHES_PER_DAY, DAY_MS);
    if (!searches.allowed && !(await pastShutDoor(network, { req })))
      throw new Shut(searches.retryAfterMs, usedUp);
  }
  const own = [
    burstLimit(`board:worked-out:${network}`, WORKED_OUT.hour, HOUR_MS),
    burstLimit(`board:worked-out:day:${network}`, WORKED_OUT.day, DAY_MS),
  ].find(({ allowed }) => !allowed);
  if (own) {
    if (await pastShutDoor(network, { req })) return;
    throw new Shut(own.retryAfterMs);
  }
  const wait = await pastCeiling("board", network, { req });
  if (wait !== null) throw new Shut(wait);
}

// One board read for anyone: too many (mayWorkOut) is a 429, nothing found a 404 with `missing`, and a thrown error is
// logged as `<name>_failed` and answered with `failed`.
export async function boardAnswer(
  { name, missing = "", failed }: { name: string; missing?: string; failed: string },
  read: () => Promise<Response | null>,
): Promise<Response> {
  try {
    return (await read()) ?? fail("not_found", missing, 404, { "Cache-Control": BAD_CACHE });
  } catch (error) {
    if (error instanceof Shut) return error.answer(error.retryAfterMs, !(await hasSessionCookie()));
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
  ready,
  size,
  door,
  jobSearch,
}: {
  name: string;
  failed: string;
  // Questions that need an account or Pro: anyone else is refused, and no shared cache keeps the answer.
  door?: (query: Query) => PageDoor | null;
  parse: (
    params: URLSearchParams,
  ) => { ok: true; query: Query; canonical: string } | { ok: false; message: string };
  read: (db: Db, query: Query) => Promise<Answer>;
  // The answer worked out ahead of time, when there is one.
  ready?: (canonical: string) => Promise<Answer | null>;
  size: (answer: Answer) => number;
  // Whether it counts in SEARCHES_PER_DAY.
  jobSearch?: (query: Query) => boolean;
}) {
  return withApiLocale(async function GET(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const parsed = parse(url.searchParams);
    if (!parsed.ok) return fail("bad_request", parsed.message, 400, { "Cache-Control": BAD_CACHE });
    const { query, canonical } = parsed;
    if (url.search.replace(/^\?/, "") !== canonical)
      return redirectTo(canonical ? `${url.pathname}?${canonical}` : url.pathname);
    return boardAnswer({ name, failed }, async () => {
      const needs = door?.(query) ?? null;
      const started = performance.now();
      const reading = async () => {
        // A later page counts in its account's day instead, unless it has to be worked out.
        if (!needs) await mayWorkOut(req, jobSearch?.(query));
        const kept = await ready?.(canonical);
        if (kept) return kept;
        if (needs) await mayWorkOut(req);
        return read(await getDb(), query);
      };
      // Beside the check of who asks, which decides whether they see it: each waits for its own network.
      const early = needs && (await hasSessionCookie()) ? reading() : null;
      early?.catch(() => undefined);
      if (needs) {
        const account = await signedIn({ limits: async () => dailyJobs("pages") });
        if (!account)
          return fail("unauthorized", "Sign in to see more pages. It's free.", 401, NO_STORE);
        if (needs === "pro" && !seesFullJobs(account.user))
          return fail("upgrade_required", `Pages after ${FREE_PAGES} are on Pro.`, 403, NO_STORE);
        const { refused } = account;
        if (refused) return tooManyJobs(refused.result, refused.shared);
      }
      const answer = await (early ?? reading());
      log.info(`${name}_served`, {
        size: size(answer),
        ms: Math.round(performance.now() - started),
      });
      return ok(
        answer,
        cachedFor(needs ? MEMBERS_CACHE : await untilNextRun({ asked: canonical })),
      );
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
    return boardAnswer({ name, missing, failed }, async () => {
      await mayWorkOut(req);
      return read(await getDb(), id);
    });
  });
}
