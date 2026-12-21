import { upgradeReturnPath } from "@/features/account/components/upgrade-return";
import type { BillingInterval, PaidPlanId } from "@/config/plans";
import { captureServerEvent } from "@/lib/analytics/server";
import { fail, ok } from "@/lib/api/respond";
import { CheckoutRequestSchema, type UrlResponse } from "@/lib/api/types";
import { getCurrentUser } from "@/features/auth/lib/session";
import { createCheckoutUrl } from "@/features/billing/lib";
import { promoCodeFromCookies } from "@/features/billing/lib/promo-code";
import { readJson } from "@/lib/http";
import { billingFailure, limitBillingLinks } from "../shared";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";

export const POST = withApiLocale(async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("unauthorized", "Sign in to upgrade.", 401);
    const limited = await limitBillingLinks(user.id);
    if (limited) return limited;
    const choice = await requestedChoice(req);
    if (!choice) return fail("bad_request", "Pick a plan and how often you'd like to pay.", 400);
    const promo = promoCodeFromCookies(req.headers.get("cookie"));
    const url = await createCheckoutUrl(user, choice.plan, choice.interval, choice.next, promo);
    captureServerEvent(user.id, "checkout_started", {
      plan: choice.plan,
      interval: choice.interval,
    });
    return ok({ url } satisfies Omit<UrlResponse, "ok">);
  } catch (error) {
    return billingFailure(error, "checkout");
  }
});

type Choice = { plan: PaidPlanId; interval: BillingInterval; next: string | null };

async function requestedChoice(req: Request): Promise<Choice | null> {
  if (!/^application\/json\b/i.test(req.headers.get("content-type") ?? "")) {
    return { plan: "pro", interval: "month", next: null };
  }
  const body = await readJson(req, CheckoutRequestSchema);
  if (!body.ok) return null;
  const { plan, interval, next } = body.data;
  return { plan, interval, next: upgradeReturnPath(next) };
}
