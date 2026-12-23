import { getDb } from "@/db/client";
import { billingLog } from "@/db/schema";
import { log } from "@/lib/log";
import { cancelSubscription, getSubscription, refundPayment, succeededPayments } from "./dodo";
import { internalStatus } from "./dodo-status";
import { claimBillingEvent, isLiveStatus } from "./entitlements";
import { BillingError } from "./errors";
import { eventKey } from "./log";

// A subscription paid for an account that was deleted meanwhile: cancelled here, and its charges refunded.

export type OrphanOutcome = "cancelled" | "rechecked" | "kept";

const orphanKey = (subscriptionId: string) => `orphan:${subscriptionId}`;

export async function settleOrphan(
  subscriptionId: string,
  userId: string,
  now = Date.now(),
): Promise<OrphanOutcome> {
  const status = internalStatus(await getSubscription(subscriptionId));
  const chargeable = status !== null && status !== "scheduled_cancel" && isLiveStatus(status);
  // One that ended or is set to end without us, as after the deletion's own cancel, keeps its charges.
  if (!chargeable && !(await isOrphan(subscriptionId))) return "kept";
  if (chargeable) {
    await claimBillingEvent(orphanKey(subscriptionId), "orphan_subscription", now);
    await cancelNow(subscriptionId);
  }
  await refundOrphan(subscriptionId, userId, undefined, now);
  return chargeable ? "cancelled" : "rechecked";
}

export async function isOrphan(subscriptionId: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db
    .select({ id: billingLog.key })
    .from(billingLog)
    .where(eventKey(orphanKey(subscriptionId)))
    .limit(1);
  return row !== undefined;
}

async function cancelNow(subscriptionId: string): Promise<void> {
  try {
    await cancelSubscription(subscriptionId, { immediately: true });
  } catch (error) {
    if (!(error instanceof BillingError) || error.code !== "refused") throw error;
    // Dodo refuses to cancel a subscription that has already ended.
    const current = await getSubscription(subscriptionId);
    if (internalStatus(current) !== "canceled" && current.status !== "failed") throw error;
  }
}

// Refunds each succeeded charge once, whether the cancel or Dodo's payment.succeeded gets there first; a failed refund
// frees its claim and is logged for a refund by hand.
export async function refundOrphan(
  subscriptionId: string,
  userId: string | null,
  known?: readonly string[],
  now = Date.now(),
): Promise<void> {
  const fields = { userId, subscriptionId };
  let ids: readonly string[];
  try {
    ids = known ?? (await succeededPayments(subscriptionId));
  } catch (error) {
    log.error("billing.orphan_refund_failed", error, fields);
    return;
  }
  const db = await getDb();
  for (const paymentId of ids) {
    const claim = `refund:${paymentId}`;
    if (!(await claimBillingEvent(claim, "orphan_refund", now))) continue;
    try {
      // Already refunded, or a refund under way, keeps the claim: asking again would add nothing.
      const outcome = await refundPayment(paymentId);
      log.info("billing.orphan_refunded", { ...fields, paymentId, outcome });
    } catch (error) {
      await db.delete(billingLog).where(eventKey(claim));
      log.error("billing.orphan_refund_failed", error, { ...fields, paymentId });
    }
  }
}
