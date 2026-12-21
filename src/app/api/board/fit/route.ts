import { accountRoute } from "@/features/auth/lib/user-route";
import { getDb } from "@/db/client";
import { afterResponse, type Write } from "@/lib/api/after-response";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { boardBest, boardFit, fitReads, FIT_MAX_IDS } from "@/features/board/lib/fit";
import { parseBoardQuery } from "@/features/board/lib/query";
import { uiLocaleOf } from "@/i18n/request";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { MAX_JOB_PAGE } from "@/features/jobs/lib/types";
import { burstAllowed } from "@/lib/limits/burst-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 60;

// How well board jobs fit the signed-in person's own resume (fit.ts), never cached: GET ?ids=<public id>,<...> for at
// most 20 jobs, or ?best=1 (&page=2) for their best matches; on Pro, best=1 with the board's own search params
// (query.ts) ranks that whole search. &tz= is the device's time zone, which starts Free's day.
// Free gets scores for its matches of the day only (locked: true); hasResume false when there is no resume yet.
export const GET = accountRoute(
  {
    signIn: "Sign in to see how jobs fit your resume.",
    name: "board.fit",
    failed: "Couldn't read the fit right now. Please try again.",
    reads: fitReads,
  },
  async ({ user, rows }, req: Request) => {
    const params = new URL(req.url).searchParams;
    const best = params.get("best") === "1";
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
    const answer = best
      ? await boardBest(db, user, page, ask, search?.query ?? null)
      : await boardFit(db, user, ids, ask);
    await afterResponse(writes);
    return ok(answer, { headers: NO_STORE });
  },
);
