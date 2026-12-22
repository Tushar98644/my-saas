import {
  isPaidPlan,
  isTrialing,
  PLAN_ORDER,
  PLANS,
  PRO_TRIAL,
  type BillingInterval,
  type PaidPlanId,
} from "@/config/plans";
import { isTopupAmount } from "@/config/topup";
import { captureServerEvent } from "@/lib/analytics/server";
import type { AccountBilling, SessionUser } from "@/features/auth/lib/types";
import { env } from "@/lib/env";
import { log } from "@/lib/log";
import { attachCheckoutSession, creditUsable, dropTopup, mockTopup, startTopup } from "./credit";
import {
  changePlan,
  createCheckout,
  createTopupCheckout,
  endSubscription,
  isTopupPayment,
  listLiveSubscriptions,
  portalUrl,
  type CheckoutInput,
} from "./dodo";
import { internalStatus, isDodoId } from "./dodo-status";
import {
  chargeableSubscriptionId,
  getBillingRecord,
  markSubscriptionCancelled,
  type BillingRecord,
} from "./entitlements";
import { BillingError } from "./errors";
import { firstMonthCode, firstMonthOpen } from "./first-month";
import {
  offeredIntervals,
  paidProductIds,
  planForProduct,
  productId,
  topupProductId,
  trialOffered,
  trialProductId,
} from "./intervals";
import { mockCancel, mockSubscribe } from "./mock";
import { billingMode } from "./mode";
import { lookupPromo, promoCovers } from "./promo";
import { isTrialEligible, type KnownBilling } from "./trial";
import { processWebhook } from "./webhook";

export type { BillingMode } from "./types";
export { BillingError, type BillingErrorDetails, type BillingRefusalReason } from "./errors";
export { offeredIntervals } from "./intervals";

export { billingMode } from "./mode";

export type PlanChangeRoute = "in_place" | "upgrade_trial" | "fix_payment" | "portal";

// Dodo refuses a plan change while a cancel is scheduled, so that goes to the portal to resume first.
export function planChangeRoute(status: string): PlanChangeRoute {
  if (status === "active") return "in_place";
  if (status === "trialing") return "upgrade_trial";
  if (status === "past_due") return "fix_payment";
  return "portal";
}

export async function trialAvailableFor(user: SessionUser, known?: KnownBilling): Promise<boolean> {
  return trialOffered() && (await isTrialEligible(user, undefined, known));
}

export async function createCheckoutUrl(
  user: SessionUser,
  plan: PaidPlanId = "pro",
  interval: BillingInterval = "month",
  next: string | null = null,
  promoCode: string | null = null,
  billing?: KnownBilling,
  // The page showed the first-month price: this checkout charges it, or is refused.
  firstMonth = false,
): Promise<string> {
  const mode = billingMode();
  if (mode === "disabled") throw new BillingError("unavailable", "Billing is not configured");
  if (!offeredIntervals(plan).includes(interval)) {
    throw new BillingError("unavailable", `No ${plan} product is set for "${interval}"`);
  }
  // A second checkout would start a second subscription and charge the user twice.
  if (user.plan === plan) {
    throw new BillingError("already_subscribed", `User is already on ${PLANS[plan].name}`);
  }
  if (isPaidPlan(user.plan) && !isTrialing(user)) refuseChangeNotOffered(user, plan, interval);
  const trial =
    plan === PRO_TRIAL.plan &&
    interval === PRO_TRIAL.interval &&
    (await trialAvailableFor(user, billing));
  if (firstMonth && !(interval === "month" && (await firstMonthOpen(user, billing)))) {
    throw new BillingError("offer_unavailable", "No first-month price for this account");
  }
  if (mode === "mock") {
    await mockSubscribe(user.id, plan, interval, { trial });
    return upgradedPath(plan, trial, next);
  }
  const record = await getBillingRecord(user, billing);
  const existing = await existingSubscription(user, record);
  if (existing) {
    const target = productId(plan, interval);
    const route = user.plan !== "free" && target ? planChangeRoute(existing.status) : "portal";
    const fields = { userId: user.id, from: user.plan, to: plan, status: existing.status };
    if (route === "in_place" && target) {
      // Dodo says paid, so the lock applies even while a late webhook leaves the trial showing here.
      refuseChangeNotOffered(user, plan, interval);
      await changePlan(existing.subscriptionId, target, { fromTrial: false });
      log.info("billing.plan_change_requested", fields);
      return upgradedPath(plan, false, next);
    }
    if (route === "upgrade_trial" && target) {
      if (existing.liveCount === null) {
        throw new BillingError("provider_error", "Dodo subscription lookup failed", {
          operation: "lookup",
        });
      }
      // The trial ends now and the new plan is charged in full; a second live one goes to the portal.
      if (existing.liveCount === 1) {
        await changePlan(existing.subscriptionId, target, { fromTrial: true });
        log.info("billing.trial_upgrade_requested", fields);
        return upgradedPath(plan, false, next);
      }
    }
    if (route === "fix_payment") {
      log.info("billing.plan_change_blocked", { ...fields, reason: "past_due" });
      throw new BillingError("payment_overdue", "The subscription's last payment failed");
    }
    log.info("billing.checkout_redirected", { userId: user.id, status: existing.status });
    return portalUrl(existing.customerId);
  }
  const product = trial ? trialProductId() : productId(plan, interval);
  if (!product)
    throw new BillingError("unavailable", `No ${plan} product is set for "${interval}"`);
  const input: CheckoutInput = {
    userId: user.id,
    email: user.email,
    customerId: record?.billingCustomerId ?? null,
    productId: product,
    plan,
    interval,
    trial,
    next,
  };
  if (firstMonth) return firstMonthCheckout(input);
  const promo = await lookupPromo(promoCode);
  return checkoutWithPromo(input, promo && promoCovers(promo, product) ? promo.code : null);
}

// Unlike other codes, never opened at the full price: the page named this one.
async function firstMonthCheckout(input: CheckoutInput): Promise<string> {
  const code = await firstMonthCode(input.productId);
  if (!code)
    throw new BillingError("offer_unavailable", "The first-month code is not right in Dodo");
  try {
    const { url } = await createCheckout({ ...input, promoCode: code });
    const { plan, interval, trial } = input;
    captureServerEvent(input.userId, "promo_applied", { code, plan, interval, trial });
    return url;
  } catch (error) {
    if (!(error instanceof BillingError) || error.code !== "refused") throw error;
    log.error("billing.first_month_refused", error, { providerCode: error.details.providerCode });
    throw new BillingError("offer_unavailable", "Dodo refused the first-month code", error.details);
  }
}

// A code Dodo turns down (a cart under its minimum, say) never blocks the sale: the checkout opens without it.
async function checkoutWithPromo(input: CheckoutInput, code: string | null): Promise<string> {
  if (!code) return (await createCheckout(input)).url;
  try {
    const { url } = await createCheckout({ ...input, promoCode: code });
    const { plan, interval, trial } = input;
    captureServerEvent(input.userId, "promo_applied", { code, plan, interval, trial });
    return url;
  } catch (error) {
    if (!(error instanceof BillingError) || error.code !== "refused") throw error;
    log.warn("billing.promo_refused", { code, providerCode: error.details.providerCode });
    return (await createCheckout(input)).url;
  }
}

// The amount is checked here and stored with the account before Dodo hears of it; the webhook credits only that.
export async function createTopupUrl(
  user: SessionUser,
  usd: number,
  next: string | null = null,
  now = Date.now(),
  billing?: AccountBilling,
): Promise<string> {
  const mode = billingMode();
  const product = topupProductId();
  if (mode === "disabled" || !product) {
    throw new BillingError("unavailable", "Credit is not on sale");
  }
  if (!creditUsable(user)) {
    throw new BillingError("credit_not_on_plan", "Credit needs a paid plan past its trial");
  }
  if (!isTopupAmount(usd)) throw new BillingError("unavailable", `No top-up of ${usd} dollars`);
  if (mode === "mock") {
    const credited = await mockTopup(user, usd, now);
    if ("ok" in credited) throw creditFull(credited.roomCents);
    return topupDonePath(next);
  }
  const started = await startTopup(user.id, usd * 100, now);
  if (!started.ok) throw creditFull(started.roomCents);
  const customerId = (await getBillingRecord(user, billing))?.billingCustomerId ?? null;
  try {
    const { url, sessionId } = await createTopupCheckout({
      userId: user.id,
      email: user.email,
      customerId,
      productId: product,
      usd,
      topupId: started.id,
      next,
    });
    if (sessionId) await attachCheckoutSession(started.id, sessionId);
    return url;
  } catch (error) {
    await dropTopup(started.id).catch(() => {});
    throw error;
  }
}

function creditFull(roomCents: number): BillingError {
  return new BillingError("credit_full", "The balance can't take that much more", { roomCents });
}

function topupDonePath(next: string | null): string {
  const query = new URLSearchParams({ topup: "success" });
  if (next) query.set("next", next);
  return `/account?${query}`;
}

function upgradedPath(plan: PaidPlanId, trial: boolean, next: string | null): string {
  const query = new URLSearchParams({ checkout: "success", plan });
  if (trial) query.set("trial", "1");
  if (next) query.set("next", next);
  return `/account?${query}`;
}

// A paid plan only moves up in the app, on the billing period already paid for.
function refuseChangeNotOffered(user: SessionUser, plan: PaidPlanId, interval: BillingInterval) {
  const down = PLAN_ORDER.indexOf(plan) < PLAN_ORDER.indexOf(user.plan);
  const otherPeriod = user.planInterval !== null && interval !== user.planInterval;
  if (down || otherPeriod) {
    throw new BillingError("change_not_offered", `No in-app change from ${user.plan} to ${plan}`);
  }
}

type LiveSubscription = { subscriptionId: string; customerId: string; status: string };

type ExistingSubscription = LiveSubscription & {
  liveCount: number | null;
};

async function existingSubscription(
  user: SessionUser,
  record: BillingRecord | null,
): Promise<ExistingSubscription | null> {
  try {
    const live = await ourLiveSubscriptions(user, record);
    const stored = live.find(
      (candidate) => candidate.subscriptionId === record?.billingSubscriptionId,
    );
    const first = stored ?? live[0];
    return first ? { ...first, liveCount: live.length } : null;
  } catch (error) {
    if (!(error instanceof BillingError)) throw error;
    const subscriptionId = record ? chargeableSubscriptionId(record) : null;
    const customerId = record?.billingCustomerId;
    if (!isDodoId("sub", subscriptionId) || !isDodoId("cus", customerId)) return null;
    return { subscriptionId, customerId, status: record?.planStatus ?? "unknown", liveCount: null };
  }
}

// The stored subscription, or any on one of our products, under the stored or the same-email customer.
async function ourLiveSubscriptions(
  user: SessionUser,
  record: BillingRecord | null,
): Promise<LiveSubscription[]> {
  const products = new Set(paidProductIds());
  const found = await listLiveSubscriptions({
    customerId: record?.billingCustomerId ?? null,
    email: user.email,
  });
  return found
    .filter(
      (subscription) =>
        subscription.subscription_id === record?.billingSubscriptionId ||
        products.has(subscription.product_id),
    )
    .map((subscription) => ({
      subscriptionId: subscription.subscription_id,
      customerId: subscription.customer.customer_id,
      // Pending has no status word of ours; it routes to the portal like any other.
      status: internalStatus(subscription) ?? subscription.status,
    }));
}

export async function createPortalUrl(
  user: SessionUser,
  billing?: AccountBilling,
): Promise<string> {
  const mode = billingMode();
  if (mode === "disabled") throw new BillingError("unavailable", "Billing is not configured");
  if (mode === "mock") {
    if (!(await mockCancel(user.id)))
      throw new BillingError("no_subscription", "User never subscribed");
    return "/account?portal=mock";
  }
  const customerId = (await getBillingRecord(user, billing))?.billingCustomerId;
  if (!isDodoId("cus", customerId)) {
    throw new BillingError("no_subscription", "User has no Dodo customer");
  }
  return portalUrl(customerId);
}

export type DeletionCancelResult = "none" | "cancelled" | "already_ended";

// Call before deleting the account, and keep it if this throws so the user can try again.
export async function cancelSubscriptionForDeletion(
  user: SessionUser,
  now = Date.now(),
  billing?: AccountBilling,
): Promise<DeletionCancelResult> {
  const record = await getBillingRecord(user, billing);
  if (!record) return "none";
  if (billingMode() === "mock") {
    return record.plan !== "free" && (await mockCancel(user.id, now)) ? "cancelled" : "none";
  }
  const chargeable = chargeableSubscriptionId(record);
  // Old Paddle ids never go to Dodo; a checkout paid before its webhook stores nothing, so the lookup always runs.
  const stored = isDodoId("sub", chargeable) ? chargeable : null;
  if (!env().DODO_API_KEY) {
    if (!stored) return "none";
    // Only production gets here (billing is mocked elsewhere); deleting would leave Dodo charging.
    throw new BillingError("unavailable", "DODO_API_KEY is not set");
  }
  const subscriptionIds = new Set(stored ? [stored] : []);
  for (const live of await otherLiveSubscriptions(user, record))
    subscriptionIds.add(live.subscriptionId);
  if (subscriptionIds.size === 0) return "none";

  let cancelled = false;
  for (const subscriptionId of subscriptionIds) {
    cancelled = (await endSubscription(subscriptionId)) === "cancelled" || cancelled;
    await markSubscriptionCancelled(user.id, subscriptionId, now);
  }
  const result = cancelled ? "cancelled" : "already_ended";
  log.info("billing.subscription_cancelled", {
    userId: user.id,
    reason: "account_deleted",
    result,
    subscriptions: subscriptionIds.size,
  });
  return result;
}

async function otherLiveSubscriptions(
  user: SessionUser,
  record: BillingRecord,
): Promise<LiveSubscription[]> {
  try {
    return await ourLiveSubscriptions(user, record);
  } catch (error) {
    if (!(error instanceof BillingError)) throw error;
    log.error("billing.lookup_failed", error, { userId: user.id, reason: "account_deleted" });
    return [];
  }
}

export async function handleWebhook(
  rawBody: string,
  headers: Headers,
): Promise<{ status: number; message: string }> {
  const e = env();
  return processWebhook(rawBody, headers, {
    secret: e.DODO_WEBHOOK_SECRET,
    signingSecret: e.BILLING_SIGNING_SECRET,
    productIds: paidProductIds(),
    planForProduct,
    trialProductId: trialProductId(),
    topupProductId: topupProductId() ?? null,
    // Only while credit has a product: a refund of anything else needs no lookup.
    ...(topupProductId()
      ? { isTopupPayment: (id: string) => isTopupPayment(id, topupProductId() ?? null) }
      : {}),
  });
}
