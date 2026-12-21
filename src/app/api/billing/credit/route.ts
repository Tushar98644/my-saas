import { accountRoute } from "@/features/auth/lib/user-route";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import type { CreditActivityResponse } from "@/lib/api/types";
import { activityOf, activityReads, creditOf } from "@/features/billing/lib/credit";
import { creditOffered } from "@/features/billing/lib/intervals";
import { topupReads } from "@/features/billing/lib/usage/meter-rows";
import { readLimit } from "../read-limit";
import { tooManyTries } from "../shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = accountRoute(
  {
    signIn: "Sign in to see your credit.",
    name: "billing.credit",
    failed: "Couldn't load your credit. Please try again.",
    reads: (id, now) => ({ ...topupReads(id, now), ...activityReads(id) }),
    limit: () => (creditOffered() ? readLimit("credit") : null),
    tooMany: tooManyTries,
  },
  async ({ user, creditCents, rows, now }) => {
    if (!creditOffered()) return fail("not_found", "Credit isn't on sale.", 404, NO_STORE);
    const credit = creditOf(user, creditCents, rows.topups, now);
    const activity = activityOf(rows.activity);
    return ok({ credit, activity } satisfies Omit<CreditActivityResponse, "ok">, {
      headers: NO_STORE,
    });
  },
);
