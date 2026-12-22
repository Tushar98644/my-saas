import { upgradeReturnPath } from "@/features/account/components/upgrade/upgrade-return";
import type { BillingInterval, PaidPlanId } from "@/config/plans";
import { captureServerEvent } from "@/lib/analytics/server";
import { fail, ok } from "@/lib/api/respond";
import { CheckoutRequestSchema, type UrlResponse } from "@/lib/api/types";
import { signedIn } from "@/features/auth/lib/session";
import { createCheckoutUrl } from "@/features/billing/lib";
import { promoCodeFromCookies } from "@/features/billing/lib/promo-code";
import { trialReads } from "@/features/billing/lib/usage/meter-rows";
import { readJson } from "@/lib/http";
import { billingFailure, linkLimits, tooManyTries } from "../shared";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";

export const POST = withApiLocale(async function POST(req: Request) {
  try {
    const account = await signedIn({ reads: () => trialReads(), limits: linkLimits });
    if (!account) return fail("unauthorized", "Sign in to upgrade.", 401);
    if (account.refused) return tooManyTries(account.refused.result);
    const { user, billing, rows } = account;
    const choice = await requestedChoice(req);
    if (!choice) return fail("bad_request", "Pick a plan and how often you'd like to pay.", 400);
    const promo = promoCodeFromCookies(req.headers.get("cookie"));
    const known = { ...billing, trials: rows.trials };
    const url = await createCheckoutUrl(
      user,
      choice.plan,
      choice.interval,
      choice.next,
      promo,
      known,
      choice.firstMonth,
    );
    captureServerEvent(user.id, "checkout_started", {
      plan: choice.plan,
      interval: choice.interval,
    });
    return ok({ url } satisfies Omit<UrlResponse, "ok">);
  } catch (error) {
    return billingFailure(error, "checkout");
  }
});

type Choice = {
  plan: PaidPlanId;
  interval: BillingInterval;
  next: string | null;
  firstMonth: boolean;
};

async function requestedChoice(req: Request): Promise<Choice | null> {
  if (!/^application\/json\b/i.test(req.headers.get("content-type") ?? "")) {
    return { plan: "pro", interval: "month", next: null, firstMonth: false };
  }
  const body = await readJson(req, CheckoutRequestSchema);
  if (!body.ok) return null;
  const { plan, interval, next, firstMonth = false } = body.data;
  return { plan, interval, next: upgradeReturnPath(next), firstMonth };
}
