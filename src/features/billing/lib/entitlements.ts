import { and, eq, isNull, lte, ne, or } from "drizzle-orm";
import {
  soldAccount,
  soldPlan,
  type BillingInterval,
  type PaidPlanId,
  type PlanId,
} from "@/config/plans";
import { getDb, type Db } from "@/db/client";
import { billingLog, users, type UserRow } from "@/db/schema";
import { normalizeEmail } from "@/features/auth/lib/policy";
import type { AccountBilling, SessionUser } from "@/features/auth/lib/types";
import { carryUsageOver, type PeriodAccount } from "@/features/billing/lib/usage/usage";
import { isUserId } from "@/features/auth/lib/users";
import { eventKey, eventRow } from "./log";
import { recordPaid } from "./paid-before";

type StatusGrant = "paid" | "free";

// The app's own status words; the billing adapter maps the provider's statuses onto them.
const PLAN_BY_STATUS: Record<string, StatusGrant> = {
  active: "paid",
  past_due: "paid",
  scheduled_cancel: "paid",
  canceled: "free",
  paused: "free",
  // Payment failed after the grace period: Free, but still live, so it can still be charged.
  on_hold: "free",
};

export function isEndedStatus(status: string): boolean {
  return status === "canceled";
}

export function isLiveStatus(status: string): boolean {
  return !isEndedStatus(status);
}

export function planForStatus(status: string): StatusGrant | null {
  return Object.hasOwn(PLAN_BY_STATUS, status) ? (PLAN_BY_STATUS[status] ?? null) : null;
}

export type SubscriptionState = {
  userId?: string;
  email?: string;
  customerId: string;
  subscriptionId: string;
  pricePlan: PaidPlanId | null;
  priceInterval: BillingInterval | null;
  status: string;
  renewsAt: number | null;
  periodStartsAt: number | null;
  periodEndsAt: number | null;
  eventAt: number | null;
};

export type WebhookSource = { eventId: string; eventType: string };

export type ApplyOptions = {
  resolveEmail?: (customerId: string) => Promise<string | null>;
};

export type IgnoreReason =
  "unknown_status" | "no_user" | "other_product" | "superseded" | "unsigned";

export type ApplyResult =
  | {
      outcome: "applied";
      userId: string;
      plan: PlanId;
      interval: BillingInterval | null;
      // status is this subscription's own status before, null when it wasn't the tracked one.
      before: { plan: PlanId; status: string | null };
      // A different live subscription the user was on before this one took over.
      otherLiveSubscriptionId: string | null;
    }
  | { outcome: "duplicate" }
  // userId: recorded for this user, but a newer event had already set the state.
  | { outcome: "ignored"; reason: IgnoreReason; userId?: string };

export type UserLookup = {
  userId?: string;
  email?: string;
  customerId: string;
  subscriptionId?: string;
};

const LOOKUP_LIMIT = 10;

export function findUserQuery(db: Db, lookup: UserLookup) {
  return db
    .select({
      id: users.id,
      email: users.email,
      plan: users.plan,
      planInterval: users.planInterval,
      planStatus: users.planStatus,
      planRenewsAt: users.planRenewsAt,
      planPeriodStartsAt: users.planPeriodStartsAt,
      planPeriodEndsAt: users.planPeriodEndsAt,
      billingCustomerId: users.billingCustomerId,
      billingSubscriptionId: users.billingSubscriptionId,
    })
    .from(users)
    .where(
      or(
        // Checkout metadata is free-form; a value that isn't a uuid can't be one of our ids.
        lookup.userId && isUserId(lookup.userId) ? eq(users.id, lookup.userId) : undefined,
        lookup.subscriptionId ? eq(users.billingSubscriptionId, lookup.subscriptionId) : undefined,
        eq(users.billingCustomerId, lookup.customerId),
        lookup.email ? eq(users.email, lookup.email) : undefined,
      ),
    )
    .limit(LOOKUP_LIMIT);
}

async function findUser(db: Db, lookup: UserLookup) {
  const email = lookup.email ? normalizeEmail(lookup.email) : undefined;
  const rows = (await findUserQuery(db, { ...lookup, email })).map(soldAccount);
  return (
    rows.find((row) => lookup.userId !== undefined && row.id === lookup.userId) ??
    rows.find(
      (row) =>
        lookup.subscriptionId !== undefined && row.billingSubscriptionId === lookup.subscriptionId,
    ) ??
    rows.find((row) => row.billingCustomerId === lookup.customerId) ??
    rows.find((row) => email !== undefined && row.email === email) ??
    null
  );
}

export type BillingUser = { id: string; plan: PlanId };

export async function findBillingUser(lookup: UserLookup): Promise<BillingUser | null> {
  const user = await findUser(await getDb(), lookup);
  return user ? { id: user.id, plan: user.plan } : null;
}

export async function findBillingUserId(lookup: UserLookup): Promise<string | null> {
  return (await findBillingUser(lookup))?.id ?? null;
}

export async function applySubscriptionState(
  state: SubscriptionState,
  source: WebhookSource,
  now = Date.now(),
  options: ApplyOptions = {},
): Promise<ApplyResult> {
  const grant = planForStatus(state.status);
  if (grant === null) return { outcome: "ignored", reason: "unknown_status" };

  const db = await getDb();
  // Dodo never revives an ended subscription, so a paid event of one is a late retry, whatever its time.
  if (grant === "paid" && (await hasEnded(db, state.subscriptionId))) {
    return { outcome: "ignored", reason: "superseded" };
  }
  let user = await findUser(db, state);
  // An event may carry no email, so it's read only when nothing else matched.
  if (!user && grant === "paid" && !state.email && options.resolveEmail) {
    const email = await options.resolveEmail(state.customerId);
    if (email) user = await findUser(db, { ...state, email });
  }
  if (!user) return { outcome: "ignored", reason: "no_user" };
  // Other products in the same billing account must not grant a plan.
  const own = user.billingSubscriptionId === state.subscriptionId;
  // A customer is reused for any checkout typing their email, so a new subscription needs our signed id.
  if (!own && state.userId !== user.id) return { outcome: "ignored", reason: "unsigned" };
  if (state.pricePlan === null && !own) {
    return { outcome: "ignored", reason: "other_product" };
  }
  const plan: PlanId =
    grant === "free" ? "free" : (state.pricePlan ?? (user.plan === "free" ? "pro" : user.plan));
  const planInterval: BillingInterval | null =
    plan === "free" ? null : (state.priceInterval ?? user.planInterval);
  const before = { plan: user.plan, status: own ? user.planStatus : null };
  const tracked = chargeableSubscriptionId(user);
  const otherLiveSubscriptionId =
    plan !== "free" && tracked !== state.subscriptionId ? tracked : null;
  const periodOf = (reported: number | null, stored: number | null) =>
    plan === "free" ? null : (reported ?? (own ? stored : null));
  const after: PeriodAccount = {
    id: user.id,
    plan,
    planInterval,
    planRenewsAt: plan === "free" ? null : state.renewsAt,
    planPeriodStartsAt: periodOf(state.periodStartsAt, user.planPeriodStartsAt),
    planPeriodEndsAt: periodOf(state.periodEndsAt, user.planPeriodEndsAt),
  };

  // Event id first: a redelivery changes nothing and a parallel one waits on the unique key.
  return db.transaction(async (tx): Promise<ApplyResult> => {
    const recorded = await tx
      .insert(billingLog)
      .values(eventRow(source.eventId, source.eventType, now))
      .onConflictDoNothing()
      .returning({ id: billingLog.key });
    if (recorded.length === 0) return { outcome: "duplicate" };
    // Kept apart from the user row, which forgets this subscription once another takes over.
    if (isEndedStatus(state.status)) {
      await tx
        .insert(billingLog)
        .values(eventRow(endedKey(state.subscriptionId), "subscription_ended", now))
        .onConflictDoNothing();
    }
    const updated = await tx
      .update(users)
      .set({
        plan,
        planInterval,
        planStatus: state.status,
        planRenewsAt: after.planRenewsAt,
        planPeriodStartsAt: after.planPeriodStartsAt,
        planPeriodEndsAt: after.planPeriodEndsAt,
        billingCustomerId: state.customerId,
        billingSubscriptionId: state.subscriptionId,
        ...(state.eventAt === null ? {} : { billingEventAt: state.eventAt }),
        updatedAt: now,
      })
      .where(
        and(
          eq(users.id, user.id),
          // Only the tracked subscription can take a paid plan away.
          plan === "free"
            ? or(eq(users.plan, "free"), eq(users.billingSubscriptionId, state.subscriptionId))
            : undefined,
          // Webhooks don't arrive in order, so an older event must not undo a newer one.
          state.eventAt === null
            ? undefined
            : or(
                isNull(users.billingSubscriptionId),
                ne(users.billingSubscriptionId, state.subscriptionId),
                isNull(users.billingEventAt),
                lte(users.billingEventAt, state.eventAt),
              ),
        ),
      )
      .returning({ id: users.id, email: users.email });
    const [row] = updated;
    if (!row) return { outcome: "ignored", reason: "superseded", userId: user.id };
    await carryUsageOver(tx, user, after, now);
    if (plan !== "free") await recordPaid(tx, row.email, now);
    return {
      outcome: "applied",
      userId: user.id,
      plan,
      interval: planInterval,
      before,
      otherLiveSubscriptionId,
    };
  });
}

// Once per key: false when it was already claimed.
export async function claimBillingEvent(
  id: string,
  type: string,
  now = Date.now(),
): Promise<boolean> {
  const db = await getDb();
  const claimed = await db
    .insert(billingLog)
    .values(eventRow(id, type, now))
    .onConflictDoNothing()
    .returning({ id: billingLog.key });
  return claimed.length > 0;
}

const endedKey = (subscriptionId: string) => `ended:${subscriptionId}`;

async function hasEnded(db: Db, subscriptionId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: billingLog.key })
    .from(billingLog)
    .where(eventKey(endedKey(subscriptionId)))
    .limit(1);
  return row !== undefined;
}

export type BillingRecord = Pick<
  UserRow,
  "plan" | "planStatus" | "billingCustomerId" | "billingSubscriptionId"
>;

// known: the row's billing fields as the session read them in this request, so the row isn't read again.
export async function getBillingRecord(
  { id: userId, plan }: Pick<SessionUser, "id" | "plan">,
  known?: AccountBilling,
): Promise<BillingRecord | null> {
  if (known) return { plan, ...known };
  const db = await getDb();
  const [row] = await db
    .select({
      plan: users.plan,
      planStatus: users.planStatus,
      billingCustomerId: users.billingCustomerId,
      billingSubscriptionId: users.billingSubscriptionId,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row ? soldPlan(row) : null;
}

export function chargeableSubscriptionId(record: BillingRecord): string | null {
  const { billingSubscriptionId, planStatus } = record;
  if (!billingSubscriptionId) return null;
  return planStatus !== null && isEndedStatus(planStatus) ? null : billingSubscriptionId;
}

export async function markSubscriptionCancelled(
  userId: string,
  subscriptionId: string,
  now = Date.now(),
): Promise<void> {
  const db = await getDb();
  await db
    .update(users)
    .set({
      plan: "free",
      planInterval: null,
      planStatus: "canceled",
      planRenewsAt: null,
      planPeriodStartsAt: null,
      planPeriodEndsAt: null,
      updatedAt: now,
    })
    .where(and(eq(users.id, userId), eq(users.billingSubscriptionId, subscriptionId)));
}
