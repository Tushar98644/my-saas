import { accountRoute } from "@/features/auth/lib/user-route";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { BillingError } from "@/features/billing/lib";
import { billingHistory } from "@/features/billing/lib/history";
import type { BillingHistoryResponse } from "@/features/billing/lib/history-types";
import { readLimit } from "../read-limit";
import { tooManyTries } from "../shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = accountRoute(
  {
    signIn: "Sign in to see your billing.",
    name: "billing.history",
    failed: "Couldn't load your payments. Please try again.",
    rescue: (error) =>
      error instanceof BillingError
        ? fail(
            "billing_unavailable",
            "We couldn't load your payments. Please try again in a minute.",
            503,
            NO_STORE,
          )
        : null,
    limit: () => readLimit("history"),
    tooMany: tooManyTries,
  },
  async ({ user, billing, now }) => {
    const history = await billingHistory(user, now, billing);
    return ok({ history } satisfies Omit<BillingHistoryResponse, "ok">, { headers: NO_STORE });
  },
);
