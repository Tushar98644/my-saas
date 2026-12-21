import { userRoute } from "@/features/auth/lib/user-route";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { BillingError } from "@/features/billing/lib";
import { billingHistory } from "@/features/billing/lib/history";
import type { BillingHistoryResponse } from "@/features/billing/lib/history-types";
import { limitReads } from "../read-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = userRoute(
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
  },
  async (user) => {
    const limited = await limitReads("history", user.id);
    if (limited) return limited;
    const history = await billingHistory(user);
    return ok({ history } satisfies Omit<BillingHistoryResponse, "ok">, { headers: NO_STORE });
  },
);
