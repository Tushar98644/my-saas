import { mePayload } from "@/app/api/me/payload";
import { getDb } from "@/db/client";
import { sessionHintHeader } from "@/features/account/components/sign-in/session-hint";
import type { AccountId } from "@/features/auth/lib/session";
import { accountRoute } from "@/features/auth/lib/user-route";
import { meterReads, metersOf } from "@/features/billing/lib/usage/meter-rows";
import { boardAnswer, boardSearch, mayWorkOut } from "@/features/board/lib/http";
import { salariesPage } from "@/features/board/lib/salaries";
import { parseSalariesQuery } from "@/features/board/lib/query";
import { dailyJobs, tooManyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { fail, NO_STORE, ok } from "@/lib/api/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// What the board's open jobs pay (src/features/board/lib/salaries.ts): counts and medians in one currency, the same answer
// for everyone, kept by the CDN like /api/board; a query not in canonical form is sent to the one that is. `full=1`
// has every role and country and needs a free account; each counts as one of its pages for the day. Never a job, an
// apply link, a post or a source.
const SAYS = {
  name: "board.salaries",
  failed: "Couldn't load salaries right now. Please try again.",
};
const answer = boardSearch({
  ...SAYS,
  parse: parseSalariesQuery,
  read: salariesPage,
  size: ({ n }) => n,
  door: (query) => (query.full ? "account" : null),
});

// &me=1: the page also asks who is looking (GET /api/me), so both come in one answer, from one statement.
const answerAndMe = accountRoute(
  {
    ...SAYS,
    signIn: "Sign in to see every role and country. It's free.",
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- named so that the route is typed with its request
    readsFor: async (req: Request) => (id: AccountId, now: number) => meterReads(id, now),
    limit: () => dailyJobs("pages"),
    tooMany: tooManyJobs,
  },
  (account, req: Request) =>
    boardAnswer(SAYS, async () => {
      const params = new URL(req.url).searchParams;
      params.delete("me");
      const parsed = parseSalariesQuery(params);
      if (!parsed.ok) return fail("bad_request", parsed.message, 400, NO_STORE);
      await mayWorkOut(req);
      const [pay, me] = await Promise.all([
        salariesPage(await getDb(), { ...parsed.query, full: true }),
        mePayload(account.user, account.billing, metersOf(account)),
      ]);
      const headers = new Headers(NO_STORE);
      headers.append("Set-Cookie", sessionHintHeader(account.user.id));
      return ok({ pay, me }, { headers });
    }),
);

export const GET = (req: Request): Promise<Response> =>
  new URL(req.url).searchParams.get("me") === "1" ? answerAndMe(req) : answer(req);
