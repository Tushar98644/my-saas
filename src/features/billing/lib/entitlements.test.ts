import { eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PLANS } from "@/config/plans";
import { getDb } from "@/db/client";
import { users, type UserRow } from "@/db/schema";
import { insertUserRow, resetDb } from "@/features/auth/lib/test-helpers";
import { consumeUsage } from "@/features/billing/lib/usage/testing";
import { addMonths, getUsage } from "@/features/billing/lib/usage/usage";
import { toSessionUser } from "@/features/auth/lib/users";
import {
  applySubscriptionState,
  chargeableSubscriptionId,
  claimBillingEvent,
  findBillingUserId,
  findUserQuery,
  isLiveStatus,
  markSubscriptionCancelled,
  planForStatus,
  type SubscriptionState,
} from "./entitlements";
import { eventRows, paidRows } from "./log-testing";
import { emailFingerprint } from "./paid-before";

const NOW = Date.UTC(2026, 10, 6, 12);
const RENEWS_AT = Date.UTC(2026, 11, 6, 12);
const PERIOD_STARTS_AT = Date.UTC(2026, 10, 6, 12);

let sequence = 0;
const next = (prefix: string) => `${prefix}_${++sequence}`;

async function createUser(overrides: Partial<UserRow> = {}): Promise<UserRow> {
  const at = NOW - 1000;
  const row = { id: crypto.randomUUID(), email: `${next("person")}@example.com`, createdAt: at };
  await insertUserRow({ ...row, plan: "free", updatedAt: at, ...overrides });
  return reload(row.id);
}

async function reload(id: string): Promise<UserRow> {
  const [row] = await (await getDb()).select().from(users).where(eq(users.id, id));
  return row!;
}

function subscription(overrides: Partial<SubscriptionState> = {}): SubscriptionState {
  return {
    customerId: next("ctm"),
    subscriptionId: next("sub"),
    pricePlan: "pro",
    priceInterval: "month",
    status: "active",
    renewsAt: RENEWS_AT,
    periodStartsAt: PERIOD_STARTS_AT,
    periodEndsAt: RENEWS_AT,
    eventAt: null,
    ...overrides,
  };
}

const source = () => ({ eventId: next("evt"), eventType: "subscription.updated" });

const apply = (state: Partial<SubscriptionState>, event = source(), now = NOW) =>
  applySubscriptionState(subscription(state), event, now);

const paying = (subscriptionId: string, overrides: Partial<UserRow> = {}) =>
  createUser({
    plan: "pro",
    planInterval: "month",
    planStatus: "active",
    billingSubscriptionId: subscriptionId,
    ...overrides,
  });

beforeEach(async () => {
  await resetDb();
});

describe("planForStatus", () => {
  const cases: Array<[string, "paid" | "free" | null]> = [
    ["active", "paid"],
    ["past_due", "paid"],
    ["scheduled_cancel", "paid"],
    ["paused", "free"],
    ["on_hold", "free"],
    ["canceled", "free"],
    // Inside trial days nothing is paid yet, so no plan is given.
    ["unpaid_trial", null],
    ["something_new", null],
    ["toString", null],
  ];

  it.each(cases)("maps %s to %s", (status, plan) => {
    expect(planForStatus(status)).toBe(plan);
  });

  it("counts everything but canceled as live", () => {
    expect(["active", "past_due", "paused", "on_hold"].every(isLiveStatus)).toBe(true);
    expect(isLiveStatus("canceled")).toBe(false);
    const record = {
      plan: "free" as const,
      billingCustomerId: "cus_1",
      billingSubscriptionId: "sub_1",
    };
    expect(chargeableSubscriptionId({ ...record, planStatus: "paused" })).toBe("sub_1");
    expect(chargeableSubscriptionId({ ...record, planStatus: "on_hold" })).toBe("sub_1");
    expect(chargeableSubscriptionId({ ...record, planStatus: "canceled" })).toBeNull();
  });
});

describe("applySubscriptionState", () => {
  it("grants Pro for an active subscription and stores the billing details", async () => {
    const user = await createUser();
    const state = subscription({ userId: user.id });

    const result = await apply(state);

    expect(result).toMatchObject({ outcome: "applied", userId: user.id, plan: "pro" });
    expect(await reload(user.id)).toMatchObject({
      plan: "pro",
      planStatus: "active",
      planRenewsAt: RENEWS_AT,
      billingCustomerId: state.customerId,
      billingSubscriptionId: state.subscriptionId,
      updatedAt: NOW,
    });
    expect(await paidRows()).toEqual([{ emailHash: emailFingerprint(user.email), createdAt: NOW }]);
  });

  it("keeps Pro while a failed renewal is in its grace period", async () => {
    const user = await createUser({ plan: "pro", billingSubscriptionId: "sub_grace" });
    const result = await apply({ subscriptionId: "sub_grace", status: "past_due" });
    expect(result).toMatchObject({ outcome: "applied", plan: "pro" });
    expect(await reload(user.id)).toMatchObject({ plan: "pro", planStatus: "past_due" });
  });

  it.each(["canceled", "paused", "on_hold"])(
    "takes Pro away when the subscription is %s",
    async (status) => {
      const user = await paying("sub_paid", {
        planRenewsAt: RENEWS_AT,
        billingCustomerId: "cus_paid",
      });

      const result = await apply({ customerId: "cus_paid", subscriptionId: "sub_paid", status });

      expect(result).toMatchObject({ outcome: "applied", userId: user.id, plan: "free" });
      expect(await reload(user.id)).toMatchObject({
        plan: "free",
        planStatus: status,
        planRenewsAt: null,
      });
    },
  );

  it("leaves the user alone for an unknown status", async () => {
    const user = await paying("sub_1");
    const unknown = subscription({ userId: user.id, status: "something_new" });
    expect(await apply(unknown)).toEqual({
      outcome: "ignored",
      reason: "unknown_status",
    });
    expect(await reload(user.id)).toEqual(user);
  });
});

describe("finding the user", () => {
  it("prefers the user id from custom_data", async () => {
    const buyer = await createUser();
    const someoneElse = await createUser();

    const result = await apply({ userId: buyer.id, email: someoneElse.email });

    expect(result).toMatchObject({ outcome: "applied", userId: buyer.id });
    expect((await reload(someoneElse.id)).plan).toBe("free");
  });

  it("falls back to the stored subscription id", async () => {
    const user = await createUser({ billingSubscriptionId: "sub_known" });
    const result = await apply({ subscriptionId: "sub_known" });
    expect(result).toMatchObject({ outcome: "applied", userId: user.id });
  });

  it("won't let a new subscription in by the stored customer id alone, only with our signed id", async () => {
    const user = await createUser({ billingCustomerId: "cus_known" });
    const unsigned = subscription({ customerId: "cus_known" });
    expect(await apply(unsigned)).toEqual({
      outcome: "ignored",
      reason: "unsigned",
    });
    expect(await reload(user.id)).toMatchObject({ plan: "free", billingSubscriptionId: null });

    const signed = await apply({ ...unsigned, userId: user.id });
    expect(signed).toMatchObject({ outcome: "applied", userId: user.id });
  });

  it("matches the email ignoring case and spaces, but an email match alone grants nothing", async () => {
    const user = await createUser({ email: "ada@example.com" });
    const result = await apply({ email: "  Ada@Example.COM " });
    expect(result).toEqual({ outcome: "ignored", reason: "unsigned" });
    expect((await reload(user.id)).plan).toBe("free");
  });

  it("reads the email only when no id matched and the status grants a plan", async () => {
    const user = await createUser({ email: "ada@example.com" });
    const resolveEmail = vi.fn(async () => "ADA@example.com");
    const state = subscription({ customerId: "cus_new", subscriptionId: "sub_new" });

    expect(
      await applySubscriptionState({ ...state, status: "canceled" }, source(), NOW, {
        resolveEmail,
      }),
    ).toEqual({ outcome: "ignored", reason: "no_user" });
    expect(resolveEmail).not.toHaveBeenCalled();

    expect(await applySubscriptionState(state, source(), NOW, { resolveEmail })).toEqual({
      outcome: "ignored",
      reason: "unsigned",
    });
    expect(resolveEmail).toHaveBeenCalledExactlyOnceWith("cus_new");
    expect((await reload(user.id)).plan).toBe("free");
  });

  it("ignores subscriptions it can't match to anyone", async () => {
    await createUser();
    const result = await applySubscriptionState(
      subscription({ userId: "user_gone", email: "nobody@example.com" }),
      source(),
      NOW,
      { resolveEmail: async () => null },
    );
    expect(result).toEqual({ outcome: "ignored", reason: "no_user" });
  });

  it("finds the user for a transaction the same way", async () => {
    const user = await createUser({ billingCustomerId: "cus_t" });
    expect(await findBillingUserId({ customerId: "cus_t", subscriptionId: "sub_t" })).toBe(user.id);
    expect(
      await findBillingUserId({ userId: user.id, customerId: "cus_x", subscriptionId: "sub_x" }),
    ).toBe(user.id);
    expect(await findBillingUserId({ customerId: "cus_x", subscriptionId: "sub_x" })).toBeNull();
  });

  it("can answer from indexes alone, never needing a table scan", async () => {
    const db = await getDb();
    const query = findUserQuery(db, {
      userId: crypto.randomUUID(),
      email: "ada@example.com",
      customerId: "cus_1",
      subscriptionId: "sub_1",
    });

    const plan = await db.transaction(async (tx) => {
      await tx.execute(sql`set local enable_seqscan = off`);
      return tx.execute(sql`explain ${query.getSQL()}`);
    });
    const text = JSON.stringify(plan);
    expect(text).toContain("BitmapOr");
    expect(text.match(/Bitmap Index Scan on users_/g)).toHaveLength(4);
    expect(text).not.toContain("Seq Scan");
  });
});

describe("protecting paying users", () => {
  it("won't let another subscription's end downgrade an active subscriber", async () => {
    const user = await paying("sub_paid", { billingCustomerId: "cus_1" });

    const result = await apply({
      userId: user.id,
      customerId: "cus_1",
      subscriptionId: "sub_second",
      status: "paused",
    });

    expect(result).toEqual({ outcome: "ignored", reason: "superseded", userId: user.id });
    expect(await reload(user.id)).toMatchObject({ plan: "pro", billingSubscriptionId: "sub_paid" });
  });

  it("lets a new subscription take over after the old one ended", async () => {
    const user = await createUser({ planStatus: "canceled", billingSubscriptionId: "sub_old" });
    const result = await apply({ userId: user.id, subscriptionId: "sub_new" });
    expect(result).toMatchObject({ outcome: "applied", plan: "pro" });
    expect(await reload(user.id)).toMatchObject({ plan: "pro", billingSubscriptionId: "sub_new" });
  });

  it("remembers a subscription's end even when another had taken over, and never lets it grant again", async () => {
    const user = await paying("sub_old", { billingCustomerId: "cus_1" });
    const old = subscription({ userId: user.id, customerId: "cus_1", subscriptionId: "sub_old" });
    const fresh = subscription({ userId: user.id, customerId: "cus_1", subscriptionId: "sub_new" });
    expect(await apply(fresh)).toMatchObject({
      outcome: "applied",
    });
    expect(await apply({ ...old, status: "canceled" })).toEqual({
      outcome: "ignored",
      reason: "superseded",
      userId: user.id,
    });
    expect(await apply({ ...old, status: "scheduled_cancel" })).toEqual({
      outcome: "ignored",
      reason: "superseded",
    });
    expect(await reload(user.id)).toMatchObject({
      plan: "pro",
      planStatus: "active",
      billingSubscriptionId: "sub_new",
    });
    expect(await apply({ ...fresh, status: "canceled" })).toMatchObject({
      outcome: "applied",
      plan: "free",
    });
    expect(await apply({ ...fresh, status: "past_due" })).toEqual({
      outcome: "ignored",
      reason: "superseded",
    });
    expect(await reload(user.id)).toMatchObject({ plan: "free", billingSubscriptionId: "sub_new" });
  });

  it("ignores other prices, but follows the user's own subscription to a new price", async () => {
    const stranger = await createUser();
    expect(await apply({ userId: stranger.id, pricePlan: null })).toEqual({
      outcome: "ignored",
      reason: "other_product",
    });
    expect((await reload(stranger.id)).plan).toBe("free");

    const subscriber = await createUser({ plan: "pro", billingSubscriptionId: "sub_mine" });
    const changed = await apply({
      subscriptionId: "sub_mine",
      pricePlan: null,
      status: "canceled",
    });
    expect(changed).toMatchObject({ outcome: "applied", userId: subscriber.id, plan: "free" });
  });
});

describe("idempotency", () => {
  it("drops an event older than the last one applied for the same subscription", async () => {
    const user = await createUser();
    await apply({ userId: user.id, subscriptionId: "sub_o", eventAt: 2_000 });
    const late = await apply({ subscriptionId: "sub_o", status: "canceled", eventAt: 1_000 });
    expect(late).toEqual({ outcome: "ignored", reason: "superseded", userId: user.id });
    expect(await reload(user.id)).toMatchObject({ plan: "pro", billingEventAt: 2_000 });
  });

  it("applies each event id once", async () => {
    const db = await getDb();
    const user = await createUser();
    const event = source();

    expect(await apply({ userId: user.id }, event)).toMatchObject({ outcome: "applied" });
    await db
      .update(users)
      .set({ plan: "free", planStatus: "canceled" })
      .where(eq(users.id, user.id));

    expect(await apply({ userId: user.id }, event, NOW + 1)).toEqual({ outcome: "duplicate" });
    expect(await reload(user.id)).toMatchObject({
      plan: "free",
      planStatus: "canceled",
      updatedAt: NOW,
    });
    expect(await eventRows()).toEqual([
      { id: event.eventId, type: event.eventType, receivedAt: NOW },
    ]);
  });

  it("claims a key once", async () => {
    expect(await claimBillingEvent("checkout:sub_1", "payment.succeeded", NOW)).toBe(true);
    expect(await claimBillingEvent("checkout:sub_1", "payment.succeeded", NOW + 1)).toBe(false);
    expect(await eventRows()).toEqual([
      { id: "checkout:sub_1", type: "payment.succeeded", receivedAt: NOW },
    ]);
  });
});

describe("plans from prices", () => {
  it("keeps the paid plan the user has when their own subscription moves to a price we don't list, reading an old Max yearly row as Pro", async () => {
    const subscriber = await createUser({
      plan: "max",
      planInterval: "year",
      billingSubscriptionId: "sub_max",
    });
    const moved = await apply({
      subscriptionId: "sub_max",
      pricePlan: null,
      priceInterval: null,
      status: "active",
    });
    expect(moved).toMatchObject({ outcome: "applied", userId: subscriber.id, plan: "pro" });
    expect(toSessionUser((await reload(subscriber.id))!)).toMatchObject({
      plan: "pro",
      planInterval: "3month",
    });
  });

  it("stores the price's billing interval, moves with a change, and clears it on Free", async () => {
    const user = await createUser();
    await apply({ userId: user.id, subscriptionId: "sub_i", priceInterval: "month" });
    expect(await reload(user.id)).toMatchObject({ plan: "pro", planInterval: "month" });

    await apply({ subscriptionId: "sub_i", priceInterval: "week" });
    expect(await reload(user.id)).toMatchObject({ plan: "pro", planInterval: "week" });

    await apply({ subscriptionId: "sub_i", priceInterval: "3month" });
    expect(await reload(user.id)).toMatchObject({ plan: "pro", planInterval: "3month" });

    await apply({ subscriptionId: "sub_i", priceInterval: "3month", status: "canceled" });
    expect(await reload(user.id)).toMatchObject({ plan: "free", planInterval: null });
  });

  it("clears the interval when we cancel the subscription ourselves", async () => {
    const user = await createUser({
      plan: "pro",
      planInterval: "year",
      billingSubscriptionId: "sub_gone",
    });
    await markSubscriptionCancelled(user.id, "sub_gone", NOW);
    expect(await reload(user.id)).toMatchObject({
      plan: "free",
      planInterval: null,
      planStatus: "canceled",
    });
  });
});

describe("a second live subscription", () => {
  it("is named when a paid grant takes over from a different live one", async () => {
    const user = await createUser({
      plan: "pro",
      planStatus: "past_due",
      billingSubscriptionId: "sub_live",
    });
    expect(
      await apply({ userId: user.id, subscriptionId: "sub_new", priceInterval: "3month" }),
    ).toMatchObject({ outcome: "applied", plan: "pro", otherLiveSubscriptionId: "sub_live" });
  });

  it("isn't for the same subscription, an ended one or a change of length", async () => {
    const same = await paying("s1");
    const ended = await createUser({ planStatus: "canceled", billingSubscriptionId: "s2" });
    const states = [
      subscription({ userId: same.id, subscriptionId: "s1", priceInterval: "3month" }),
      subscription({ userId: ended.id, subscriptionId: "s2_new" }),
      subscription({ userId: same.id, subscriptionId: "s1", status: "canceled" }),
    ];
    for (const state of states) {
      expect(await apply(state)).toMatchObject({
        outcome: "applied",
        otherLiveSubscriptionId: null,
      });
    }
  });
});

describe("billing periods", () => {
  const MINUTE = 60_000;
  const DAY = 24 * 60 * MINUTE;

  async function sessionOf(id: string) {
    const row = await reload(id);
    if (!row) throw new Error("user missing");
    return toSessionUser(row);
  }

  it("stores the period, keeps it through an event without dates, and clears it on Free", async () => {
    const user = await createUser();
    const state = subscription({ userId: user.id, subscriptionId: "sub_period" });
    await apply(state);
    expect(await reload(user.id)).toMatchObject({
      planPeriodStartsAt: PERIOD_STARTS_AT,
      planPeriodEndsAt: RENEWS_AT,
    });

    await apply({ ...state, periodStartsAt: null, periodEndsAt: null });
    expect(await reload(user.id)).toMatchObject({
      planPeriodStartsAt: PERIOD_STARTS_AT,
      planPeriodEndsAt: RENEWS_AT,
    });

    await apply({ ...state, status: "canceled" });
    expect(await reload(user.id)).toMatchObject({
      plan: "free",
      planPeriodStartsAt: null,
      planPeriodEndsAt: null,
    });
  });

  it("keeps what was used when monthly Pro moves to 3 months partway through, then starts over at the renewal", async () => {
    const user = await createUser();
    const pro = subscription({ userId: user.id, subscriptionId: "sub_up" });
    await apply(pro);
    const mid = NOW + 10 * DAY;
    const asPro = await sessionOf(user.id);
    for (let i = 0; i < 3; i++) await consumeUsage(asPro, "tailor", mid);

    const renewsAt = addMonths(mid, 1);
    const longer = {
      ...pro,
      priceInterval: "3month" as const,
      periodStartsAt: mid,
      periodEndsAt: renewsAt,
      renewsAt,
    };
    await applySubscriptionState(longer, source(), mid + MINUTE);
    const asLonger = await sessionOf(user.id);
    expect(asLonger).toMatchObject({ plan: "pro", planInterval: "3month" });
    expect(await getUsage(asLonger, mid + MINUTE)).toMatchObject({
      tailor: { used: 3, limit: PLANS.pro.limits.tailor },
    });

    const renewal = {
      ...longer,
      periodStartsAt: renewsAt,
      periodEndsAt: addMonths(mid, 2),
      renewsAt: addMonths(mid, 2),
    };
    await applySubscriptionState(renewal, source(), renewsAt + MINUTE);
    const renewed = await sessionOf(user.id);
    expect((await getUsage(renewed, renewsAt + MINUTE)).tailor.used).toBe(0);
    expect((await getUsage(renewed, renewsAt - MINUTE)).tailor.used).toBe(3);
  });

  it("keeps this month's count for a row paid before billing periods", async () => {
    const user = await paying("sub_old", { planRenewsAt: RENEWS_AT });
    const asOld = await sessionOf(user.id);
    const mid = NOW + 10 * DAY;
    for (let i = 0; i < 2; i++) await consumeUsage(asOld, "fix", mid);
    await applySubscriptionState(
      subscription({ subscriptionId: "sub_old", status: "scheduled_cancel", renewsAt: null }),
      source(),
      mid,
    );
    const dated = await sessionOf(user.id);
    expect(dated).toMatchObject({
      planPeriodStartsAt: PERIOD_STARTS_AT,
      planPeriodEndsAt: RENEWS_AT,
    });
    expect((await getUsage(dated, mid)).fix.used).toBe(2);
  });
});
