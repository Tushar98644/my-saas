import { accountRoute } from "@/features/auth/lib/user-route";
import { getDb } from "@/db/client";
import { afterResponse, type Write } from "@/lib/api/after-response";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { boardFounders } from "@/features/board/lib/companies";
import { boardBest, boardFit, fitReads, FIT_MAX_IDS } from "@/features/board/lib/fit";
import { mePayload } from "@/app/api/me/payload";
import { sessionHintHeader } from "@/features/account/components/sign-in/session-hint";
import type { AccountId } from "@/features/auth/lib/session";
import { meterReads, metersOf } from "@/features/billing/lib/usage/meter-rows";
import { isSlug } from "@/features/jobs/lib/companies/public-pages";
import { dailyJobs, tooManyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { seesFullJobs } from "@/features/jobs/lib/match/paywall";
import type { Parts, RowsOf } from "@/db/together";
import { log } from "@/lib/log";
import { parseBoardQuery } from "@/features/board/lib/query";
import { uiLocaleOf } from "@/i18n/request";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { MAX_JOB_PAGE } from "@/features/jobs/lib/types";
import { burstAllowed } from "@/lib/limits/burst-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 30;

// ?me=1: the page also asks who is looking (GET /api/me), so both come in one answer, from one statement.
const wantsMe = (req: Request) => new URL(req.url).searchParams.get("me") === "1";
const wantsBest = (req: Request) => new URL(req.url).searchParams.get("best") === "1";
type Rows = RowsOf<ReturnType<typeof fitReads>>;
type MeRows = RowsOf<ReturnType<typeof meterReads>>;

// How well board jobs fit the signed-in person's own resume (fit.ts), never cached: GET ?ids=<public id>,<...> for at
// most 20 jobs, or ?best=1 (&page=2) for their best matches; on Pro, best=1 with the board's own search params
// (query.ts) ranks that whole search. &tz= is the device's time zone, which starts Free's day.
// Free gets scores for its matches of the day only (locked: true); hasResume false when there is no resume yet.
// &founders=<company>: on Pro, that company's founders beside them, for its page.
export const GET = accountRoute(
  {
    signIn: "Sign in to see how jobs fit your resume.",
    name: "board.fit",
    failed: "Couldn't read the fit right now. Please try again.",
    readsFor: async (req: Request) => (id: AccountId, now: number) =>
      ({ ...fitReads(id), ...(wantsMe(req) ? meterReads(id, now) : {}) }) as Parts,
    // A page of best matches is a page of the job list.
    limit: (req: Request) => (wantsBest(req) ? dailyJobs("pages") : null),
    tooMany: tooManyJobs,
  },
  async (account, req: Request) => {
    const { user } = account;
    const rows = account.rows as Rows;
    const params = new URL(req.url).searchParams;
    const best = wantsBest(req);
    const page = Number(params.get("page") ?? 1);
    const ids = [
      ...new Set(
        (params.get("ids") ?? "")
          .split(",")
          .map((id) => id.trim().toLowerCase())
          .filter(Boolean),
      ),
    ];
    if (best && !(Number.isInteger(page) && page >= 1 && page <= MAX_JOB_PAGE))
      return fail("bad_request", "That page isn't there.", 400, NO_STORE);
    if (
      !best &&
      (ids.length === 0 || ids.length > FIT_MAX_IDS || ids.some((id) => listingIdOf(id) === null))
    )
      return fail("bad_request", `Send 1 to ${FIT_MAX_IDS} job ids.`, 400, NO_STORE);
    const search = best ? parseBoardQuery(params) : null;
    if (search && !search.ok) return fail("bad_request", search.message, 400, NO_STORE);
    if (!burstAllowed(`board-fit:user:${user.id}`, PER_MINUTE, 60_000))
      return fail("rate_limited", "That's a lot at once. Try again in a minute.", 429, {
        ...NO_STORE,
        "Retry-After": "60",
      });
    const db = await getDb();
    const writes: Write[] = [];
    const ask = {
      timeZone: params.get("tz"),
      locale: uiLocaleOf(req),
      rows,
      defer: (write: Write) => writes.push(write),
    };
    // The statement has read them already: the page's bookmarks need no question of their own.
    const pro = seesFullJobs(user);
    const saved = rows.saved.map(({ jobId }) => jobId);
    const slug = params.get("founders");
    const founders =
      pro && !best && slug && isSlug(slug)
        ? await boardFounders(slug, true).catch(() => undefined)
        : undefined;
    if (best) {
      const answer = await boardBest(db, user, page, ask, search?.query ?? null);
      await afterResponse(writes);
      return ok(answer, { headers: NO_STORE });
    }
    if (!wantsMe(req)) {
      const answer = await boardFit(db, user, ids, ask);
      await afterResponse(writes);
      return ok({ ...answer, saved, founders }, { headers: NO_STORE });
    }
    // Who they are is answered even when the job files can't be read.
    const [fit, me] = await Promise.all([
      boardFit(db, user, ids, ask).catch((error: unknown) => {
        log.error("board.fit_failed", error);
        return null;
      }),
      mePayload(user, account.billing, metersOf({ ...account, rows: account.rows as MeRows })),
    ]);
    await afterResponse(writes);
    const headers = new Headers(NO_STORE);
    headers.append("Set-Cookie", sessionHintHeader(user.id));
    return ok({ fit: fit && { ...fit, saved, founders }, me }, { headers });
  },
);
