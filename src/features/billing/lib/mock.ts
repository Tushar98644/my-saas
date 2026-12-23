import { and, eq, isNotNull, or } from "drizzle-orm";
import { soldAccount, type BillingInterval, type PaidPlanId } from "@/config/plans";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { addPeriod, carryUsageOver, type PeriodAccount } from "@/features/billing/lib/usage/usage";
import { recordPaid } from "./paid-before";

export const MOCK_STATUS = {
  active: "mock_active",
  cancelled: "mock_cancelled",
} as const;

export async function mockSubscribe(
  userId: string,
  plan: PaidPlanId = "pro",
  interval: BillingInterval = "month",
  now = Date.now(),
): Promise<void> {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [found] = await tx
      .select({
        id: users.id,
        plan: users.plan,
        planInterval: users.planInterval,
        planRenewsAt: users.planRenewsAt,
        planPeriodStartsAt: users.planPeriodStartsAt,
        planPeriodEndsAt: users.planPeriodEndsAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!found) return;
    const before = soldAccount(found);
    const after: PeriodAccount = {
      ...before,
      plan,
      planInterval: interval,
      planRenewsAt: null,
      ...mockPeriod(before, interval, now),
    };
    const [row] = await tx
      .update(users)
      .set({
        plan,
        planInterval: interval,
        planStatus: MOCK_STATUS.active,
        planRenewsAt: null,
        planPeriodStartsAt: after.planPeriodStartsAt,
        planPeriodEndsAt: after.planPeriodEndsAt,
        updatedAt: now,
      })
      .where(eq(users.id, userId))
      .returning({ email: users.email });
    if (!row) return;
    await carryUsageOver(tx, before, after, now);
    await recordPaid(tx, row.email, now);
  });
}

function mockPeriod(
  before: PeriodAccount,
  interval: BillingInterval,
  now: number,
): Pick<PeriodAccount, "planPeriodStartsAt" | "planPeriodEndsAt"> {
  const running =
    before.plan !== "free" &&
    before.planPeriodStartsAt != null &&
    before.planPeriodEndsAt != null &&
    before.planPeriodEndsAt > now;
  if (running) {
    return {
      planPeriodStartsAt: before.planPeriodStartsAt,
      planPeriodEndsAt: before.planPeriodEndsAt,
    };
  }
  return { planPeriodStartsAt: now, planPeriodEndsAt: addPeriod(now, interval) };
}

export async function mockCancel(userId: string, now = Date.now()): Promise<boolean> {
  const db = await getDb();
  const rows = await db
    .update(users)
    .set({
      plan: "free",
      planInterval: null,
      planStatus: MOCK_STATUS.cancelled,
      planRenewsAt: null,
      planPeriodStartsAt: null,
      planPeriodEndsAt: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(users.id, userId),
        or(isNotNull(users.planStatus), isNotNull(users.billingCustomerId)),
      ),
    )
    .returning({ id: users.id });
  return rows.length > 0;
}
