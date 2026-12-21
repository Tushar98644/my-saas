import { userRoute } from "@/features/auth/lib/user-route";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import type { CreditActivityResponse } from "@/lib/api/types";
import { creditActivity, creditState } from "@/features/billing/lib/credit";
import { creditOffered } from "@/features/billing/lib/intervals";
import { limitReads } from "../read-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = userRoute(
  {
    signIn: "Sign in to see your credit.",
    name: "billing.credit",
    failed: "Couldn't load your credit. Please try again.",
  },
  async (user) => {
    if (!creditOffered()) return fail("not_found", "Credit isn't on sale.", 404, NO_STORE);
    const limited = await limitReads("credit", user.id);
    if (limited) return limited;
    const [credit, activity] = await Promise.all([creditState(user), creditActivity(user.id)]);
    return ok({ credit, activity } satisfies Omit<CreditActivityResponse, "ok">, {
      headers: NO_STORE,
    });
  },
);
