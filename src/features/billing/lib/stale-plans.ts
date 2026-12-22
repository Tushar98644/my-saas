import { and, asc, isNotNull, lt, ne } from "drizzle-orm";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { env } from "@/lib/env";
import { log } from "@/lib/log";
import { DAY_MS } from "@/lib/time";
import { getSubscription } from "./dodo";
import { toState } from "./dodo-events";
import { applySubscriptionState } from "./entitlements";
import { paidProductIds, planForProduct } from "./intervals";

// Dodo retries a webhook for about 27 hours. After that a missed renewal or end would leave the account as it was for
// good, so a paid plan whose period ended longer ago is read from Dodo again, once a day, and what Dodo says is kept.
const LATE_AFTER_MS = 2 * DAY_MS;
export const STALE_PLANS_BATCH = 25;

export async function rereadStalePlans({
  now,
  deadline,
}: {
  now: number;
  deadline: number;
}): Promise<number> {
  if (!env().DODO_API_KEY) return 0;
  const db = await getDb();
  const stale = await db
    .select({ userId: users.id, subscriptionId: users.billingSubscriptionId })
    .from(users)
    .where(
      and(
        ne(users.plan, "free"),
        isNotNull(users.billingSubscriptionId),
        lt(users.planPeriodEndsAt, now - LATE_AFTER_MS),
      ),
    )
    // Longest untouched first, and applying one touches it: a plan Dodo still calls late never holds back the others.
    .orderBy(asc(users.updatedAt))
    .limit(STALE_PLANS_BATCH);
  const catalog = { productIds: paidProductIds(), planForProduct };
  let settled = 0;
  for (const { userId, subscriptionId } of stale) {
    if (!subscriptionId || Date.now() >= deadline) break;
    try {
      const readAt = Date.now();
      const state = toState(await getSubscription(subscriptionId), readAt, catalog, {
        userId,
        replacesSubscriptionId: null,
      });
      const day = Math.floor(now / DAY_MS);
      const source = { eventId: `reread:${subscriptionId}:${day}`, eventType: "plan_reread" };
      const result = await applySubscriptionState(state, source, now);
      log.warn("billing.plan_reread", {
        userId,
        subscriptionId,
        status: state.status,
        outcome: result.outcome,
      });
      if (result.outcome === "applied") settled += 1;
    } catch (error) {
      // Dodo is down, doesn't know it or answers oddly: this plan stays as it is until tomorrow, and the others go on.
      log.error("billing.plan_reread_failed", error, { userId, subscriptionId });
    }
  }
  return settled;
}
