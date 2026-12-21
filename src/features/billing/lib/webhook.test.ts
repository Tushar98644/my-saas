import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BillingInterval, PaidPlanId } from "@/config/plans";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { captureServerEvent } from "@/lib/analytics/server";
import { insertUserRow, resetDb } from "@/features/auth/lib/test-helpers";
import { resetEnvForTests } from "@/lib/env";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { signBillingId } from "./billing-sign";
import { cancelSubscription, getSubscription, refundPayment, succeededPayments } from "./dodo";
import { DodoSubscriptionSchema } from "./dodo-status";
import { dodoId } from "./dodo-testing";
import {
  AFTER_TRIAL,
  BILLING_TEST_SIGNING_SECRET,
  DODO_TEST_IDS,
  DODO_TEST_PRODUCTS,
  DODO_WEBHOOK_TEST_SECRET,
  ON_TRIAL,
  TEST_DATES,
  disputeEvent,
  dodoTime,
  paymentEvent,
  refundEvent,
  standardWebhookHeaders,
  subscriptionEvent,
  subscriptionPayload,
  type PaymentFields,
  type SubscriptionFields,
} from "./dodo-webhook-testing";
import { chargeableSubscriptionId } from "./entitlements";
import { BillingError } from "./errors";
import { addTrialHistory, eventRows, replacementRows, trialRows } from "./log-testing";
import { retryPendingReplacements } from "./replacements";
import { emailFingerprint } from "./trial";
import { processWebhook, type WebhookConfig } from "./webhook";

vi.mock("@/lib/analytics/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analytics/server")>()),
  captureServerEvent: vi.fn(),
}));
vi.mock("@/features/billing/lib/dodo", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./dodo")>()),
  cancelSubscription: vi.fn(),
  getSubscription: vi.fn(),
  succeededPayments: vi.fn(),
  refundPayment: vi.fn(),
}));

const captured = vi.mocked(captureServerEvent);
const cancel = vi.mocked(cancelSubscription);
const refund = vi.mocked(refundPayment);
const payments = vi.mocked(succeededPayments);
const lookup = vi.mocked(getSubscription);

const SECRET = DODO_WEBHOOK_TEST_SECRET;
const SIGNING = BILLING_TEST_SIGNING_SECRET;
const { proMonth: PRO_MONTH, proTrial: PRO_TRIAL, pro3Month: PRO_3MONTH } = DODO_TEST_PRODUCTS;
const CUS = DODO_TEST_IDS.customer;
const SUB = DODO_TEST_IDS.subscription;
const PAY = DODO_TEST_IDS.payment;
const PAY_TRIAL = dodoId("pay", "trial");
const OTHER_SECRET = `whsec_${Buffer.from("someone-elses-endpoint").toString("base64")}`;

const PRODUCTS: Record<string, { plan: PaidPlanId; interval: BillingInterval }> = {
  [PRO_MONTH]: { plan: "pro", interval: "month" },
  [PRO_TRIAL]: { plan: "pro", interval: "month" },
  [PRO_3MONTH]: { plan: "pro", interval: "3month" },
};

const CONFIG: WebhookConfig = {
  secret: SECRET,
  signingSecret: SIGNING,
  productIds: Object.keys(PRODUCTS),
  planForProduct: (id) => PRODUCTS[id] ?? null,
  trialProductId: PRO_TRIAL,
};

const APPLIED = { status: 200, message: "applied" };
const IGNORED = { status: 200, message: "ignored" };
const DUPLICATE = { status: 200, message: "duplicate" };
const INVALID = { status: 401, message: "invalid_signature" };
const MALFORMED = { status: 500, message: "malformed" };
const RETRY = { status: 500, message: "retry" };

const cus = (name: string | number) => dodoId("cus", name);
const sub = (name: string | number) => dodoId("sub", name);
const SUB2 = sub(2);
const CUS2 = cus(2);

type Row = typeof users.$inferSelect;

const USER = "3b1f0c52-6a47-4d0e-9d55-0e6c1f7a2b10";
const mine = { metadata: { user_id: USER } };

function deliver(body: string, headers = standardWebhookHeaders(body, SECRET), config = CONFIG) {
  return processWebhook(body, headers, config);
}

const event = (type: string, fields: SubscriptionFields = {}, at?: number | string) =>
  subscriptionEvent(type, fields, at === undefined ? {} : { timestamp: at });

const send = (type: string, fields: SubscriptionFields = {}, at?: number | string) =>
  deliver(event(type, fields, at));

const sendAs = (id: string, body: string) =>
  deliver(body, standardWebhookHeaders(body, SECRET, { id }));

const paid = (fields: PaymentFields = {}) => paymentEvent("payment.succeeded", fields);

// A JSON body with a valid signature but a payload of our choosing.
const rawEvent = (type: string, data: unknown) =>
  JSON.stringify({ type, timestamp: dodoTime(Date.now()), data });

async function reload(id = USER): Promise<Row | undefined> {
  const [row] = await (await getDb()).select().from(users).where(eq(users.id, id));
  return row;
}

async function createUser(overrides: Partial<typeof users.$inferInsert> = {}): Promise<Row> {
  const row = { id: USER, email: "ada@example.com", plan: "free" as const, createdAt: 1 };
  await insertUserRow({ ...row, updatedAt: 1, ...overrides });
  return (await reload(overrides.id))!;
}

const tracked = (overrides: Partial<typeof users.$inferInsert> = {}) =>
  createUser({
    plan: "pro",
    planInterval: "month",
    planStatus: "active",
    billingCustomerId: CUS,
    billingSubscriptionId: SUB,
    ...overrides,
  });

const recordedIds = async () => (await eventRows()).map((row) => row.id).sort();

const LEVELS = ["info", "warn", "error"] as const;

beforeEach(async () => {
  captured.mockReset();
  cancel.mockReset();
  cancel.mockResolvedValue("cancelled");
  refund.mockReset();
  refund.mockResolvedValue("refunded");
  payments.mockReset();
  payments.mockResolvedValue([PAY_TRIAL]);
  for (const level of LEVELS) vi.spyOn(console, level).mockImplementation(() => undefined);
  await resetDb();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// The calls of one log event, or every call at that level without a name.
const calls = (level: (typeof LEVELS)[number], name = "") =>
  vi.mocked(console[level]).mock.calls.filter((call) => String(call[0]).includes(name));
const logged = (level: (typeof LEVELS)[number], name = "") => JSON.stringify(calls(level, name));

// verifyWebhook's own cases are in dodo-events.test.ts.
describe("signature", () => {
  it("accepts a body signed with the endpoint's secret, and answers 401 for another's or a stale one, changing nothing", async () => {
    await createUser();
    const body = event("subscription.active", mine);
    const stale = Math.floor(Date.now() / 1000) - 301;
    for (const headers of [
      standardWebhookHeaders(body, OTHER_SECRET),
      standardWebhookHeaders(body, SECRET, { timestamp: stale }),
      new Headers(),
    ]) {
      expect(await deliver(body, headers)).toEqual(INVALID);
    }
    expect(logged("warn", "billing.webhook_invalid")).toContain("stale");
    expect((await reload())?.plan).toBe("free");
    expect(await recordedIds()).toEqual([]);
    expect(await deliver(body)).toEqual(APPLIED);
    expect((await reload())?.plan).toBe("pro");
  });

  it("answers 503 without a usable webhook secret or signing secret, and 413 for an oversized body before checking it", async () => {
    const body = event("subscription.active");
    for (const missing of [
      { secret: "" },
      { secret: undefined },
      { secret: "whsec_not base64!" },
      { signingSecret: undefined },
      { signingSecret: "" },
    ]) {
      const answer = await deliver(body, undefined, { ...CONFIG, ...missing });
      expect(answer).toEqual({ status: 503, message: "not_configured" });
    }
    const huge = "x".repeat(300 * 1024);
    expect(await deliver(huge, new Headers())).toEqual({ status: 413, message: "too_large" });
    expect(await recordedIds()).toEqual([]);
  });

  it("asks for a retry when a signed body can't be read", async () => {
    for (const body of [
      "not json",
      JSON.stringify({ business_id: DODO_TEST_IDS.business, data: {} }),
      rawEvent("subscription.updated", { subscription_id: 7 }),
      rawEvent("subscription.active", { subscription_id: SUB, status: "active" }),
      rawEvent("payment.succeeded", { payment_id: PAY }),
      rawEvent("payment.failed", { payment_id: 7 }),
      rawEvent("refund.succeeded", { refund_id: 7 }),
      rawEvent("dispute.opened", { dispute_id: DODO_TEST_IDS.dispute, payment_id: PAY }),
    ]) {
      expect(await deliver(body)).toEqual(MALFORMED);
    }
    expect(logged("error", "billing.webhook_malformed")).toContain("msg_");
    expect(await recordedIds()).toEqual([]);
  });
});

describe("idempotency and order", () => {
  const cancelling = { cancel_at_next_billing_date: true };
  const a = { subscription_id: sub("a"), ...mine };
  const b = { subscription_id: sub("b"), ...mine };

  it("applies an event once: a redelivery with the same webhook-id is a duplicate", async () => {
    await createUser();
    const body = event("subscription.active", { product_id: PRO_TRIAL, ...ON_TRIAL, ...mine });
    expect(await sendAs("msg_trial_1", body)).toEqual(APPLIED);
    expect(await sendAs("msg_trial_1", body)).toEqual(DUPLICATE);
    expect(await recordedIds()).toEqual(["msg_trial_1"]);
  });

  it("ignores an older event for the same subscription, and applies one from the same moment", async () => {
    await createUser();
    const at = Date.parse("2026-11-11T10:00:02.000Z");
    const onTrial = { product_id: PRO_TRIAL, ...ON_TRIAL };
    const after = { product_id: PRO_TRIAL, ...AFTER_TRIAL };
    expect(await send("subscription.renewed", { ...after, ...mine }, at)).toEqual(APPLIED);
    expect(await send("subscription.active", onTrial, at - 1_000)).toEqual(IGNORED);
    const row = { planStatus: "active", trialEndsAt: null, billingEventAt: at };
    expect(await reload()).toMatchObject(row);
    expect(await send("subscription.updated", { ...after, ...cancelling }, at)).toEqual(APPLIED);
    expect((await reload())?.planStatus).toBe("scheduled_cancel");
  });

  it("ignores a late redelivery: the newer event already wrote the state Dodo now sends", async () => {
    await tracked({ billingEventAt: 1_000 });
    expect(await send("subscription.updated", cancelling, 3_000)).toEqual(APPLIED);
    // Dodo retries the older renewal with the subscription as it is now.
    expect(await send("subscription.renewed", cancelling, 2_000)).toEqual(IGNORED);
    const row = { planStatus: "scheduled_cancel", billingEventAt: 3_000 };
    expect(await reload()).toMatchObject(row);
  });

  it("reads Dodo's microsecond timestamps", async () => {
    await createUser();
    const renews = { ...mine, next_billing_date: "2026-12-08T10:00:00.654321Z" };
    expect(await send("subscription.active", renews, "2026-11-08T10:00:02.123456Z")).toEqual(
      APPLIED,
    );
    expect(await reload()).toMatchObject({
      billingEventAt: Date.parse("2026-11-08T10:00:02.123Z"),
      planRenewsAt: Date.parse("2026-12-08T10:00:00.654Z"),
    });
    expect(await send("subscription.cancelled", {}, "2026-11-08T10:00:02.122999Z")).toEqual(
      IGNORED,
    );
    expect((await reload())?.plan).toBe("pro");
  });

  it("compares times only against the tracked subscription", async () => {
    await tracked({ billingEventAt: Date.parse("2026-11-09T00:00:00.000Z") });
    const other = { subscription_id: sub(2), product_id: PRO_3MONTH, ...mine };
    expect(await send("subscription.active", other, "2026-11-08T00:00:00.000Z")).toEqual(APPLIED);
    expect(await reload()).toMatchObject({ plan: "pro", billingSubscriptionId: sub(2) });
  });

  it("ignores a late paid event of a subscription that ended, so the next one's cancel still moves the user to Free", async () => {
    await createUser();
    expect(await send("subscription.active", a, 1_000)).toEqual(APPLIED);
    expect(await send("subscription.cancelled", a, 3_000)).toEqual(APPLIED);
    expect(await send("subscription.active", b, 4_000)).toEqual(APPLIED);
    expect(await send("subscription.updated", { ...a, ...cancelling }, 2_000)).toEqual(IGNORED);
    const live = { plan: "pro", planStatus: "active", billingEventAt: 4_000 };
    expect(await reload()).toMatchObject({ ...live, billingSubscriptionId: sub("b") });
    expect(await send("subscription.cancelled", b, 5_000)).toEqual(APPLIED);
    const ended = { plan: "free", planStatus: "canceled", billingSubscriptionId: sub("b") };
    expect(await reload()).toMatchObject(ended);
    expect(console.error).not.toHaveBeenCalled();
  });

  it("keeps a 3-month Pro bought after monthly Pro ended when Pro's scheduled cancel is retried late, and its on_hold still means Free", async () => {
    await createUser();
    const { start, monthEnd, yearEnd } = TEST_DATES;
    const s1 = { subscription_id: sub(1), ...mine };
    const s2 = {
      subscription_id: sub(2),
      product_id: PRO_3MONTH,
      created_at: dodoTime(monthEnd + HOUR_MS),
      previous_billing_date: dodoTime(monthEnd + HOUR_MS),
      next_billing_date: dodoTime(yearEnd),
      ...mine,
    };
    const scheduled = event("subscription.updated", { ...s1, ...cancelling }, start + 20 * DAY_MS);
    expect(await send("subscription.active", s1, start)).toEqual(APPLIED);
    expect(await send("subscription.cancelled", s1, monthEnd)).toEqual(APPLIED);
    expect(await send("subscription.active", s2, monthEnd + HOUR_MS)).toEqual(APPLIED);
    expect(await deliver(scheduled)).toEqual(IGNORED);
    const live = { plan: "pro", planInterval: "3month", planStatus: "active" };
    const row = { ...live, planRenewsAt: yearEnd, billingSubscriptionId: sub(2) };
    expect(await reload()).toMatchObject(row);
    expect(await send("subscription.on_hold", s2, monthEnd + 2 * HOUR_MS)).toEqual(APPLIED);
    const held = { plan: "free", planStatus: "on_hold", billingSubscriptionId: sub(2) };
    expect(await reload()).toMatchObject(held);
    expect(console.error).not.toHaveBeenCalled();
  });

  it("ignores an ended subscription's paid event however late it comes, even without a readable time", async () => {
    await createUser();
    const scheduled = { ...a, ...cancelling };
    expect(await send("subscription.active", a, 1_000)).toEqual(APPLIED);
    expect(await send("subscription.cancelled", a, 3_000)).toEqual(APPLIED);
    expect(await send("subscription.updated", scheduled, "not a date")).toEqual(IGNORED);
    expect(await reload()).toMatchObject({ plan: "free", billingSubscriptionId: sub("a") });
    expect(await send("subscription.active", b, 4_000)).toEqual(APPLIED);
    expect(await send("subscription.cancelled", b, 5_000)).toEqual(APPLIED);
    expect(await send("subscription.updated", scheduled, 2_000)).toEqual(IGNORED);
    const ended = { plan: "free", planStatus: "canceled", billingSubscriptionId: sub("b") };
    expect(await reload()).toMatchObject(ended);
  });

  it("skips the order check for an event whose time is missing or can't be read", async () => {
    const stored = Date.parse("2026-11-09T00:00:00.000Z");
    await tracked({ billingEventAt: stored });
    for (const at of ["not a date", ""]) {
      const change = { product_id: PRO_3MONTH };
      expect(await send("subscription.plan_changed", change, at)).toEqual(APPLIED);
      expect(await reload()).toMatchObject({ planInterval: "3month", billingEventAt: stored });
    }
  });
});

// How Dodo's statuses are read is toState's, in dodo-events.test.ts; these check the row it writes.
describe("statuses", () => {
  const { start, trialEnd, monthEnd, monthAfterTrial } = TEST_DATES;
  const trialing = { planStatus: "trialing", trialEndsAt: trialEnd } as const;
  const nothingRenews = { planInterval: null, planRenewsAt: null, planPeriodEndsAt: null };

  type Case = [
    name: string,
    before: Partial<typeof users.$inferInsert> | null,
    type: string,
    fields: SubscriptionFields,
    after: Partial<Row>,
    history?: "trial" | "paid",
  ];
  it.each<Case>([
    [
      "a paid trial's first period is trialing: Pro until next_billing_date, written down as a trial",
      null,
      "subscription.active",
      { product_id: PRO_TRIAL, ...ON_TRIAL, ...mine },
      {
        plan: "pro",
        planInterval: "month",
        ...trialing,
        planRenewsAt: trialEnd,
        planPeriodStartsAt: start,
        planPeriodEndsAt: trialEnd,
        billingCustomerId: CUS,
        billingSubscriptionId: SUB,
      },
      "trial",
    ],
    [
      "the first full charge ends the trial and starts the paid period",
      trialing,
      "subscription.renewed",
      { product_id: PRO_TRIAL, ...AFTER_TRIAL, payment_id: PAY },
      {
        plan: "pro",
        planStatus: "active",
        trialEndsAt: null,
        planRenewsAt: monthAfterTrial,
        planPeriodStartsAt: trialEnd,
        planPeriodEndsAt: monthAfterTrial,
      },
      "paid",
    ],
    [
      "a cancel at the next billing date keeps the plan with nothing renewing",
      { planRenewsAt: 9 },
      "subscription.updated",
      { cancel_at_next_billing_date: true },
      { plan: "pro", planStatus: "scheduled_cancel", planRenewsAt: null, trialEndsAt: null },
    ],
    ...["paused", "cancelled", "expired"].map((ending): Case => [
      `${ending} drops the plan to Free`,
      { trialEndsAt: 5, planRenewsAt: 9, planPeriodEndsAt: 9 },
      `subscription.${ending}`,
      { cancelled_at: dodoTime(monthEnd) },
      {
        plan: "free",
        planStatus: ending === "paused" ? "paused" : "canceled",
        trialEndsAt: null,
        ...nothingRenews,
      },
    ]),
  ])("%s", async (_name, before, type, fields, after, history) => {
    await (before ? tracked(before) : createUser());
    expect(await send(type, fields)).toEqual(APPLIED);
    expect(await reload()).toMatchObject(after);
    if (history) {
      const emailHash = emailFingerprint("ada@example.com");
      expect(await trialRows()).toMatchObject([{ emailHash, kind: history }]);
    }
    expect(await replacementRows()).toEqual([]);
  });

  it("on_hold after the grace period moves the user to Free, keeps the subscription chargeable, and a fixed card brings the plan back", async () => {
    await tracked({ planRenewsAt: 9, planPeriodEndsAt: 9 });
    expect(await send("subscription.on_hold", {}, 1_000)).toEqual(APPLIED);
    const held = (await reload())!;
    expect(held).toMatchObject({ plan: "free", planStatus: "on_hold", ...nothingRenews });
    expect(chargeableSubscriptionId(held)).toBe(SUB);
    expect(await send("subscription.active", {}, 2_000)).toEqual(APPLIED);
    expect(await reload()).toMatchObject({ plan: "pro", planStatus: "active" });
  });

  it("ignores pending, failed and statuses Dodo may add later, without recording them", async () => {
    await createUser();
    for (const [type, status] of [
      ["subscription.updated", "pending"],
      ["subscription.failed", "failed"],
      ["subscription.updated", "something_new"],
    ] as const) {
      expect(await send(type, { status, ...mine })).toEqual(IGNORED);
    }
    expect((await reload())?.plan).toBe("free");
    expect(await recordedIds()).toEqual([]);
    const warned = logged("warn", "billing.webhook_ignored");
    expect(warned).toContain("dodo:something_new");
    expect(warned).not.toMatch(/dodo:(pending|failed)/);
    expect(logged("info", "billing.webhook_ignored")).toContain("dodo:pending");
  });

  it("never lets another product, someone else's subscription or an event it doesn't use take a paid plan away", async () => {
    await tracked();
    const ebook = { subscription_id: sub("ebook"), product_id: dodoId("pdt", "ebook") };
    expect(await send("subscription.active", ebook)).toEqual(IGNORED);
    const old = { subscription_id: sub("old") };
    expect(await send("subscription.cancelled", old)).toEqual(IGNORED);
    for (const type of ["customer.created", "dunning.started", "subscription.created"]) {
      expect(await send(type)).toEqual(IGNORED);
    }
    expect(await reload()).toMatchObject({ plan: "pro", billingSubscriptionId: SUB });
    expect(await recordedIds()).toEqual([]);
  });

  it("warns when a trial-product subscription isn't seen as a trial in its first days, and still applies it", async () => {
    await createUser();
    const from = (at: number, days: number) => ({
      created_at: dodoTime(at),
      previous_billing_date: dodoTime(at),
      next_billing_date: dodoTime(at + days * DAY_MS),
    });
    const missed = event("subscription.active", {
      product_id: PRO_TRIAL,
      trial_period_days: 0,
      ...from(Date.now() - DAY_MS, 30),
      ...mine,
    });
    expect(await sendAs("msg_missed", missed)).toEqual(APPLIED);
    expect(await sendAs("msg_missed", missed)).toEqual(DUPLICATE);
    expect((await reload())?.planStatus).toBe("active");
    expect(logged("warn", "billing.trial_not_detected")).toContain(SUB);

    const id = crypto.randomUUID();
    await tracked({ id, email: "t@example.com", billingSubscriptionId: sub("t") });
    const recentTrial = { trial_period_days: 3, ...from(Date.now() - HOUR_MS, 3) };
    for (const dates of [recentTrial, AFTER_TRIAL]) {
      const fields = { subscription_id: sub("t"), product_id: PRO_TRIAL, ...dates };
      expect(await send("subscription.updated", fields)).toEqual(APPLIED);
    }
    expect((await reload(id))?.planStatus).toBe("active");
    expect(calls("warn", "billing.trial_not_detected")).toHaveLength(1);
    expect(logged("warn")).not.toContain("ada@example.com");
  });
});

describe("finding the user", () => {
  const stranger = { subscription_id: sub(9), customer: { customer_id: cus(9) } };

  it("won't take a user_id that isn't a uuid, nor let an unsigned new subscription in by customer id", async () => {
    await createUser({ billingCustomerId: CUS });
    const metadata = { user_id: "1 or 1=1" };
    expect(await send("subscription.active", { metadata })).toEqual(IGNORED);
    expect(await reload()).toMatchObject({ plan: "free", billingSubscriptionId: null });
  });

  it("reads the customer's email only for an unmatched paid status, and an email match alone grants nothing", async () => {
    await createUser({ email: "maya@example.com" });
    const customerEmail = vi.fn(async () => "  Maya@Example.com ");
    const config = { ...CONFIG, customerEmail };
    const active = event("subscription.active", stranger);
    expect(await deliver(active, undefined, config)).toEqual(IGNORED);
    expect(customerEmail).toHaveBeenCalledExactlyOnceWith(cus(9));
    expect(await reload()).toMatchObject({ plan: "free", billingCustomerId: null });
    const ended = event("subscription.cancelled", { subscription_id: sub("x") });
    expect(await deliver(ended, undefined, config)).toEqual(IGNORED);
    expect(customerEmail).toHaveBeenCalledTimes(1);
  });

  it("asks for a retry when the email can't be read, and records nothing", async () => {
    await createUser();
    const customerEmail = async () => Promise.reject(new Error("timeout"));
    const active = event("subscription.active", stranger);
    expect(await deliver(active, undefined, { ...CONFIG, customerEmail })).toEqual(RETRY);
    expect(await recordedIds()).toEqual([]);
  });

  it("ignores a subscription it can't match to anyone, as a dashboard test event's is", async () => {
    await createUser();
    for (const product_id of [dodoId("pdt", "simulated"), PRO_MONTH]) {
      expect(await send("subscription.active", { ...stranger, product_id })).toEqual(IGNORED);
    }
  });
});

describe("signed metadata", () => {
  const attacker = {
    subscription_id: sub("attacker"),
    customer: { customer_id: cus("attacker") },
  };
  const forged = { user_id: USER, user_sig: undefined };

  it("ignores a user_id without our signature, as a payment link's metadata would carry, so it grants nobody anything", async () => {
    const victim = await createUser();
    const signatures = [
      undefined,
      "0".repeat(64),
      signBillingId(USER, "someone_elses_secret"),
      signBillingId(USER, SECRET),
      signBillingId(crypto.randomUUID(), SIGNING),
      signBillingId(USER, SIGNING).toUpperCase(),
      42,
    ];
    for (const [index, user_sig] of signatures.entries()) {
      const metadata = { user_id: USER, user_sig };
      const body = event("subscription.active", { ...attacker, product_id: PRO_3MONTH, metadata });
      expect(await sendAs(`msg_forged_${index}`, body)).toEqual(IGNORED);
      expect(logged("warn", "billing.unsigned_custom_data")).toContain(`msg_forged_${index}`);
    }
    expect(await reload()).toEqual(victim);
    expect(await recordedIds()).toEqual([]);
    expect(logged("warn", "billing.unsigned_custom_data")).toContain("user_id");
    expect(logged("warn")).not.toContain(victim.email);
  });

  it("won't let a forged user_id move a paying user's plan or tracking, or end it", async () => {
    const victim = await tracked();
    for (const fields of [
      { product_id: PRO_3MONTH },
      { product_id: PRO_TRIAL, ...ON_TRIAL },
      { status: "cancelled" },
    ]) {
      const body = { ...attacker, ...fields, metadata: forged };
      expect(await send("subscription.updated", body)).toEqual(IGNORED);
    }
    expect(await reload()).toEqual(victim);
    expect(cancel).not.toHaveBeenCalled();
  });

  it("follows the stored subscription for an unsigned user_id, but a new subscription by customer id alone grants nothing", async () => {
    const [bySub, byCus] = [crypto.randomUUID(), crypto.randomUUID()];
    await createUser({ email: "named@example.com" });
    const known = { billingSubscriptionId: sub("known") };
    await createUser({ id: bySub, email: "sub@example.com", ...known });
    await createUser({ id: byCus, email: "cus@example.com", billingCustomerId: cus("known") });
    const stored = { subscription_id: sub("known"), metadata: forged };
    expect(await send("subscription.active", stored)).toEqual(APPLIED);
    const customer = { customer_id: cus("known") };
    const fresh = { subscription_id: sub("other"), customer, metadata: forged };
    expect(await send("subscription.active", fresh)).toEqual(IGNORED);
    expect((await reload(bySub))?.plan).toBe("pro");
    expect(await reload(byCus)).toMatchObject({ plan: "free", billingSubscriptionId: null });
    expect((await reload())?.plan).toBe("free");
    expect(logged("error", "billing.unsigned_subscription")).toContain(sub("other"));
  });

  it("logs nothing when metadata carries no ids", async () => {
    await tracked();
    for (const metadata of [null, {}]) {
      expect(await send("subscription.updated", { metadata })).toEqual(APPLIED);
    }
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("credits a checkout only to a signed user_id", async () => {
    await createUser();
    const choice = { plan: "max", interval: "year", trial: "false" };
    const metadata = { user_id: USER, user_sig: "f".repeat(64), ...choice };
    expect(await deliver(paid({ ...attacker, metadata }))).toEqual(IGNORED);
    expect(captured).not.toHaveBeenCalled();
    expect(logged("warn", "billing.unsigned_custom_data")).toContain(PAY);
  });
});

describe("checkout_completed analytics", () => {
  const choice = { plan: "pro", interval: "3month", trial: "false" };
  const checkout = (extra: Record<string, unknown> = {}) => ({
    metadata: { user_id: USER, ...choice, ...extra },
  });
  const sent = (props: Record<string, unknown>) => [
    USER,
    "checkout_completed",
    props,
    { set: { plan: "pro" } },
  ];

  it("fires once for the payment that started a subscription, however often it's delivered", async () => {
    await createUser();
    const body = paid({ total_amount: 25_520, tax: 2_320, ...checkout() });
    expect(await deliver(body)).toEqual(APPLIED);
    expect(await deliver(body)).toEqual(DUPLICATE);
    const replayed = paid({ payment_id: dodoId("pay", "replayed"), ...checkout() });
    expect(await deliver(replayed)).toEqual(DUPLICATE);
    expect(captured.mock.calls).toEqual([sent({ plan: "pro", trial: false, usd: 232 })]);
    expect(await recordedIds()).toEqual([`checkout:${SUB}`]);
    expect((await reload())?.plan).toBe("free");
  });

  it("reads the old Max yearly plan as Pro, a trial as a string or a boolean and a launch code, and never guesses a price", async () => {
    await createUser({ billingCustomerId: CUS, billingSubscriptionId: SUB });
    const month = { interval: "month" };
    const cases: [PaymentFields, Record<string, unknown>][] = [
      [
        { total_amount: 25_520, tax: 2_320, ...checkout({ plan: "max", interval: "year" }) },
        { trial: false, usd: 232 },
      ],
      [checkout({ ...month, trial: "true" }), { trial: true, usd: 1 }],
      [checkout({ ...month, trial: true }), { trial: true, usd: 1 }],
      [
        { total_amount: 750, tax: 0, ...checkout({ ...month, promo: "launch" }) },
        { trial: false, usd: 7.5, promo: "LAUNCH" },
      ],
      [
        { currency: "EUR", ...checkout({ promo: "REDDIT" }) },
        { trial: false, promo: "REDDIT" },
      ],
      [checkout({ promo: "not a code" }), { trial: false, usd: 1 }],
    ];
    for (const [index, [fields]] of cases.entries()) {
      const ids = { payment_id: dodoId("pay", index), subscription_id: sub(`s${index}`) };
      expect(await deliver(paid({ ...ids, ...fields }))).toEqual(APPLIED);
    }
    // Without a user_id, the stored subscription says who paid.
    expect(await deliver(paid({ metadata: choice }))).toEqual(APPLIED);
    expect(captured.mock.calls).toEqual(
      [...cases.map(([, props]) => props), { trial: false, usd: 1 }].map((props) =>
        sent({ plan: "pro", ...props }),
      ),
    );
  });

  it("ignores renewals, other products, payments without a subscription and strangers", async () => {
    await createUser();
    const stranger = { subscription_id: sub(9), customer: { customer_id: cus(9) } };
    for (const body of [
      paid({ charge_type: "renewal", ...checkout() }),
      paid({ charge_type: "on_demand", ...checkout() }),
      paid({ charge_type: null, ...checkout() }),
      paid(checkout({ plan: "ebook" })),
      paid(checkout({ interval: "2week" })),
      paid(mine),
      paid({ subscription_id: null, ...checkout() }),
      paid({ ...stranger, metadata: choice }),
      paymentEvent("payment.processing", checkout()),
    ]) {
      expect(await deliver(body)).toEqual(IGNORED);
    }
    expect(captured).not.toHaveBeenCalled();
    expect(await recordedIds()).toEqual([]);
  });

  it("is never fired by subscription events, which only set the person's plan", async () => {
    await createUser();
    expect(await send("subscription.active", checkout())).toEqual(APPLIED);
    expect(captured.mock.calls).toEqual([[USER, "$set", {}, { set: { plan: "pro" } }]]);
  });
});

describe("a declined plan-change charge", () => {
  const declined = paymentEvent("payment.failed", { charge_type: "plan_change" });

  it("is logged once with its ids and changes no plan; other failed payments aren't logged", async () => {
    const user = await tracked();
    expect(await sendAs("msg_declined", declined)).toEqual(APPLIED);
    expect(await sendAs("msg_declined", declined)).toEqual(DUPLICATE);
    for (const charge_type of ["renewal", "new"]) {
      const other = paymentEvent("payment.failed", { charge_type });
      expect(await sendAs(`msg_${charge_type}`, other)).toEqual(APPLIED);
    }
    expect(await reload()).toEqual(user);
    expect(calls("warn", "billing.plan_change_payment_failed")).toHaveLength(1);
    const text = logged("warn", "billing.plan_change_payment_failed");
    for (const value of ["msg_declined", PAY, SUB]) expect(text).toContain(value);
    expect(text).not.toContain("ada@example.com");
    expect(await recordedIds()).toEqual(["msg_declined", "msg_new", "msg_renewal"]);
  });

  it("is still logged when no account matches it", async () => {
    expect(await deliver(declined)).toEqual(APPLIED);
    expect(calls("warn", "billing.plan_change_payment_failed")).toHaveLength(1);
    expect(captured).not.toHaveBeenCalled();
  });
});

describe("one trial per person", () => {
  const second = { subscription_id: SUB2, customer: { customer_id: CUS2 } };
  const trial = { ...second, product_id: PRO_TRIAL, ...ON_TRIAL, ...mine };
  const choice = { plan: "pro", interval: "month", trial: "true" };
  const trialCharge = (payment_id = PAY_TRIAL, owner: Record<string, unknown> = mine.metadata) =>
    paid({ payment_id, ...second, metadata: { ...owner, ...choice } });

  beforeEach(() => {
    vi.stubEnv("DODO_API_KEY", "dodo_test_apikey");
    resetEnvForTests();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetEnvForTests();
  });

  const hadTrial = (email = "ada@example.com") =>
    addTrialHistory({ emailHash: emailFingerprint(email), kind: "trial", createdAt: 1 });

  // Someone whose email already had a trial, back for another.
  async function trialAgain(overrides: Partial<typeof users.$inferInsert> = {}) {
    await hadTrial();
    return createUser(overrides);
  }
  const ended = {
    planStatus: "canceled",
    billingCustomerId: CUS,
    billingSubscriptionId: SUB,
  } as const;

  it("cancels a second trial by the same user at once, refunds its charge, and grants and records nothing on them", async () => {
    const user = await trialAgain(ended);
    expect(await sendAs("msg_again", event("subscription.active", trial))).toEqual(IGNORED);
    expect(cancel).toHaveBeenCalledExactlyOnceWith(SUB2, { immediately: true });
    expect(await replacementRows()).toMatchObject([
      { replacedSubscriptionId: SUB2, userId: USER, cancelledAt: expect.any(Number) },
    ]);
    // A paid trial's charge goes back in full when the trial is refused.
    expect(payments).toHaveBeenCalledExactlyOnceWith(SUB2);
    expect(refund).toHaveBeenCalledExactlyOnceWith(PAY_TRIAL);
    expect(await recordedIds()).toContain(`refund:${PAY_TRIAL}`);
    const reused = logged("warn", "billing.trial_reused");
    for (const id of ["msg_again", USER, SUB2]) expect(reused).toContain(id);
    expect(logged("warn")).not.toContain(user.email);

    for (const [type, dates] of [
      ["subscription.updated", ON_TRIAL],
      ["subscription.renewed", AFTER_TRIAL],
      ["subscription.cancelled", ON_TRIAL],
    ] as const) {
      expect(await send(type, { ...trial, ...dates })).toEqual(IGNORED);
    }
    expect(await reload()).toEqual(user);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("cancels a trial by an email that already had one, even on a new account", async () => {
    const user = await createUser({ email: "maya@example.com" });
    await hadTrial(" Maya@Example.com");
    expect(await send("subscription.active", trial)).toEqual(IGNORED);
    expect(await reload()).toEqual(user);
    expect(cancel).toHaveBeenCalledExactlyOnceWith(SUB2, { immediately: true });
  });

  it("cancels a second trial checkout by someone already paying, and keeps their plan", async () => {
    const user = await tracked();
    expect(await send("subscription.active", trial)).toEqual(IGNORED);
    expect(await reload()).toEqual(user);
    expect(cancel).toHaveBeenCalledExactlyOnceWith(SUB2, { immediately: true });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("still refuses a second trial when its refund fails, logs it, and lets a later payment.succeeded refund it", async () => {
    refund.mockRejectedValueOnce(new BillingError("refused", "Dodo refused the refund request"));
    await trialAgain();
    expect(await send("subscription.active", trial)).toEqual(IGNORED);
    expect(cancel).toHaveBeenCalledExactlyOnceWith(SUB2, { immediately: true });
    expect(calls("error", "billing.reused_trial_refund_failed")).toHaveLength(1);
    expect(await deliver(trialCharge(PAY_TRIAL, {}))).toEqual(IGNORED);
    expect(refund.mock.calls).toEqual([[PAY_TRIAL], [PAY_TRIAL]]);
  });

  it("refunds a refused trial's charge that succeeds after the cancel, once however often it's delivered", async () => {
    payments.mockResolvedValue([]);
    await trialAgain();
    await send("subscription.active", trial);
    expect(refund).not.toHaveBeenCalled();
    const late = trialCharge(dodoId("pay", "late"));
    expect(await deliver(late)).toEqual(IGNORED);
    expect(await deliver(late)).toEqual(IGNORED);
    expect(refund).toHaveBeenCalledExactlyOnceWith(dodoId("pay", "late"));
    expect(captured).not.toHaveBeenCalled();
  });

  it("refunds exactly once when payment.succeeded comes before the subscription, even if Dodo already refunded it", async () => {
    refund.mockResolvedValueOnce("already_refunded");
    await trialAgain();
    expect(await deliver(trialCharge())).toEqual(APPLIED);
    expect(refund).not.toHaveBeenCalled();
    expect(await send("subscription.active", trial)).toEqual(IGNORED);
    expect(cancel).toHaveBeenCalledExactlyOnceWith(SUB2, { immediately: true });
    expect(await deliver(trialCharge())).toEqual(IGNORED);
    expect(refund).toHaveBeenCalledExactlyOnceWith(PAY_TRIAL);
  });

  it("also refuses a trial that went past_due unpaid inside its window, or has a cancel scheduled", async () => {
    const user = await trialAgain();
    expect(await send("subscription.past_due", trial)).toEqual(IGNORED);
    const third = { ...trial, subscription_id: sub(3), cancel_at_next_billing_date: true };
    expect(await send("subscription.updated", third)).toEqual(IGNORED);
    expect(await reload()).toEqual(user);
    expect(cancel.mock.calls.map(([id]) => id)).toEqual([SUB2, sub(3)]);
  });

  it.each<[string, SubscriptionFields]>([
    ["a trial-product subscription that was paid for", { ...trial, ...AFTER_TRIAL }],
    ["a paid product", { ...trial, product_id: PRO_MONTH, trial_period_days: 0 }],
  ])("keeps %s and only later fell past_due", async (_name, fields) => {
    await trialAgain(ended);
    expect(await send("subscription.past_due", fields)).toEqual(APPLIED);
    const row = { plan: "pro", planStatus: "past_due", billingSubscriptionId: SUB2 };
    expect(await reload()).toMatchObject(row);
    expect(cancel).not.toHaveBeenCalled();
    expect(await replacementRows()).toEqual([]);
  });

  it("lets one first trial through when its events arrive together, and its failed first charge stays its own", async () => {
    await createUser();
    const first = { ...trial, subscription_id: SUB, customer: { customer_id: CUS } };
    const results = await Promise.all([
      send("subscription.active", first, TEST_DATES.start),
      send("subscription.updated", first, TEST_DATES.start),
    ]);
    expect(results).toEqual([APPLIED, APPLIED]);
    const row = { plan: "pro", planStatus: "trialing", billingSubscriptionId: SUB };
    expect(await reload()).toMatchObject(row);
    expect(await send("subscription.past_due", first)).toEqual(APPLIED);
    expect((await reload())?.planStatus).toBe("past_due");
    expect(cancel).not.toHaveBeenCalled();
    expect(await replacementRows()).toEqual([]);
  });

  it.each([
    [new BillingError("provider_error", "Dodo is down"), 1],
    [new Error("socket hang up"), 0],
  ])(
    "answers 200 when the cancel fails, and leaves the cancel and refund to the daily retry (%s)",
    async (failure, attempts) => {
      await trialAgain();
      cancel.mockRejectedValueOnce(failure);
      expect(await send("subscription.active", trial)).toEqual(IGNORED);
      expect(await replacementRows()).toMatchObject([{ attempts, cancelledAt: null }]);
      expect(calls("error", "billing.replace_cancel_failed")).toHaveLength(1);
      expect(refund).not.toHaveBeenCalled();

      const now = Date.now();
      expect(await retryPendingReplacements({ now, deadline: now + 30_000, limit: 10 })).toBe(1);
      expect(cancel).toHaveBeenCalledTimes(2);
      expect(await replacementRows()).toMatchObject([{ attempts: attempts + 1, cancelledAt: now }]);
      expect(refund).toHaveBeenCalledExactlyOnceWith(PAY_TRIAL);
      expect((await reload())?.plan).toBe("free");
    },
  );
});

describe("a subscription signed for a deleted account", () => {
  const deleted = "6f1c2b9e-3d4a-4e5f-8a7b-9c0d1e2f3a4b";
  let current: SubscriptionFields = {};

  const orphan = (fields: SubscriptionFields = {}): SubscriptionFields => ({
    subscription_id: SUB2,
    customer: { customer_id: CUS2 },
    product_id: PRO_TRIAL,
    ...ON_TRIAL,
    metadata: { user_id: deleted },
    ...fields,
  });
  const charge = (payment_id: string) =>
    paid({
      payment_id,
      subscription_id: SUB2,
      customer: { customer_id: CUS2 },
      charge_type: "renewal",
      metadata: { user_id: deleted },
    });

  async function nothingCancelled() {
    expect(cancel).not.toHaveBeenCalled();
    expect(refund).not.toHaveBeenCalled();
    expect((await recordedIds()).filter((id) => id.startsWith("orphan:"))).toEqual([]);
    expect(calls("error", "billing.orphan_subscription_cancelled")).toEqual([]);
  }

  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DODO_API_KEY", "dodo_test_apikey");
    resetEnvForTests();
    current = {};
    lookup.mockReset();
    // Dodo's own state: active until a cancel goes through.
    lookup.mockImplementation(async () =>
      DodoSubscriptionSchema.parse(subscriptionPayload("subscription.active", orphan(current))),
    );
    cancel.mockImplementation(async () => {
      current = { status: "cancelled" };
      return "cancelled";
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetEnvForTests();
  });

  it("is cancelled at once and its charge refunded, once however often its events come", async () => {
    const body = event("subscription.active", orphan());
    expect(await sendAs("msg_orphan", body)).toEqual(IGNORED);
    expect(lookup).toHaveBeenCalledExactlyOnceWith(SUB2);
    expect(cancel).toHaveBeenCalledExactlyOnceWith(SUB2, { immediately: true });
    expect(payments).toHaveBeenCalledExactlyOnceWith(SUB2);
    expect(refund).toHaveBeenCalledExactlyOnceWith(PAY_TRIAL);
    expect(await recordedIds()).toContain(`orphan:${SUB2}`);
    const flagged = logged("error", "billing.orphan_subscription_cancelled");
    for (const id of ["msg_orphan", deleted, SUB2]) expect(flagged).toContain(id);
    for (const level of LEVELS) expect(logged(level)).not.toContain("ada@example.com");

    expect(await sendAs("msg_orphan", body)).toEqual(IGNORED);
    expect(await send("subscription.renewed", orphan(AFTER_TRIAL))).toEqual(IGNORED);
    const late = dodoId("pay", "late");
    for (const id of [PAY_TRIAL, late, late]) expect(await deliver(charge(id))).toEqual(IGNORED);
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(refund.mock.calls).toEqual([[PAY_TRIAL], [late]]);
    expect(calls("error", "billing.orphan_subscription_cancelled")).toHaveLength(1);
    expect(await (await getDb()).select().from(users)).toEqual([]);
    expect(await replacementRows()).toEqual([]);
  });

  it("is cancelled when it is on hold too, and Dodo's redelivery retries a cancel that failed", async () => {
    current = { status: "on_hold" };
    cancel.mockRejectedValueOnce(new BillingError("provider_error", "Dodo is down"));
    const body = event("subscription.on_hold", orphan());
    expect(await sendAs("msg_hold", body)).toEqual(RETRY);
    expect(logged("error", "billing.orphan_cancel_failed")).toContain(SUB2);
    expect(refund).not.toHaveBeenCalled();
    expect(await sendAs("msg_hold", body)).toEqual(IGNORED);
    expect(cancel).toHaveBeenCalledTimes(2);
    expect(refund).toHaveBeenCalledExactlyOnceWith(PAY_TRIAL);
  });

  it("keeps its charges when Dodo says it already ended or is set to end, as after the deletion's own cancel", async () => {
    for (const fields of [{ status: "cancelled" }, { cancel_at_next_billing_date: true }]) {
      current = fields;
      expect(await send("subscription.updated", orphan())).toEqual(IGNORED);
    }
    expect(await deliver(charge(dodoId("pay", "earlier")))).toEqual(IGNORED);
    expect(payments).not.toHaveBeenCalled();
    await nothingCancelled();
  });

  it("asks for a retry, writing nothing, when Dodo can't say whether it can still charge", async () => {
    lookup.mockRejectedValueOnce(new BillingError("provider_error", "Dodo lookup failed"));
    const body = event("subscription.active", orphan());
    expect(await sendAs("msg_retry", body)).toEqual(RETRY);
    await nothingCancelled();
    expect(await sendAs("msg_retry", body)).toEqual(IGNORED);
    expect(cancel).toHaveBeenCalledExactlyOnceWith(SUB2, { immediately: true });
  });

  it("does nothing but log for an unsigned or forged user_id, or one that is pending, failed or ended", async () => {
    for (const fields of [
      { metadata: { user_id: deleted, user_sig: undefined } },
      { metadata: { user_id: deleted, user_sig: signBillingId(deleted, OTHER_SECRET) } },
      { status: "pending" },
      { status: "failed" },
      { status: "cancelled" },
      { status: "expired" },
    ]) {
      expect(await send("subscription.updated", orphan(fields))).toEqual(IGNORED);
    }
    expect(lookup).not.toHaveBeenCalled();
    await nothingCancelled();
    expect(logged("warn", "billing.unsigned_custom_data")).toContain("user_id");
  });

  it("is only logged outside production, where another database may share the signing secret", async () => {
    vi.stubEnv("NODE_ENV", "test");
    resetEnvForTests();
    expect(await send("subscription.active", orphan())).toEqual(IGNORED);
    expect(await deliver(charge(PAY_TRIAL))).toEqual(IGNORED);
    expect(lookup).not.toHaveBeenCalled();
    await nothingCancelled();
    expect(logged("warn", "billing.webhook_ignored")).toContain("no_user");
  });
});

describe("a second live subscription", () => {
  it("is logged as an error when a paid grant takes over from a live one, and still applies", async () => {
    const user = await tracked();
    const second = { subscription_id: SUB2, product_id: PRO_3MONTH, ...mine };
    expect(await send("subscription.active", second)).toEqual(APPLIED);
    expect(await reload()).toMatchObject({ plan: "pro", billingSubscriptionId: SUB2 });
    const entry = logged("error", "billing.second_live_subscription");
    for (const id of [USER, SUB, SUB2]) expect(entry).toContain(id);
    expect(logged("error")).not.toContain(user.email);
  });

  it("isn't logged for the tracked subscription itself, or after the tracked one ended", async () => {
    await tracked();
    const change = { product_id: PRO_3MONTH };
    expect(await send("subscription.plan_changed", change)).toEqual(APPLIED);
    expect(await send("subscription.cancelled")).toEqual(APPLIED);
    const fresh = { subscription_id: sub("new"), ...mine };
    expect(await send("subscription.active", fresh)).toEqual(APPLIED);
    expect(console.error).not.toHaveBeenCalled();
  });
});

describe("refunds and disputes", () => {
  const { refund: REF, dispute: DSP } = DODO_TEST_IDS;

  it("logs each refund and dispute with its ids once, and changes no plan", async () => {
    const user = await tracked();
    const refunded = refundEvent("refund.succeeded", { payment_id: dodoId("pay", 7) });
    const partial = { refund_id: dodoId("ref", 2), is_partial: true, amount: 50 };
    expect(await sendAs("msg_1", refunded)).toEqual(APPLIED);
    expect(await sendAs("msg_1", refunded)).toEqual(DUPLICATE);
    expect(await sendAs("msg_2", refundEvent("refund.failed", partial))).toEqual(APPLIED);
    expect(await sendAs("msg_3", disputeEvent("dispute.opened"))).toEqual(APPLIED);
    const lost = disputeEvent("dispute.lost", { is_resolved_by_rdr: true });
    expect(await sendAs("msg_4", lost)).toEqual(APPLIED);

    expect(await reload()).toEqual(user);
    const ids = [`dispute_lost:${DSP}`, "msg_1", "msg_2", "msg_3", "msg_4"];
    expect(await recordedIds()).toEqual(ids);
    expect(calls("warn", "billing.adjustment")).toHaveLength(4);
    const text = logged("warn", "billing.adjustment");
    for (const id of [REF, dodoId("ref", 2), dodoId("pay", 7), DSP, PAY]) {
      expect(text).toContain(id);
    }
    for (const word of ["dispute_opened", "dispute_lost", "succeeded", "failed"]) {
      expect(text).toContain(word);
    }
    expect(text).toMatch(/\\?"rdr\\?":true/);
    expect(text).toMatch(/\\?"partial\\?":true/);
    expect(text).not.toContain("ada@example.com");
  });

  it("moves the user to Free when Dodo cancels the subscription after a dispute", async () => {
    await tracked();
    expect(await deliver(disputeEvent("dispute.opened"))).toEqual(APPLIED);
    expect((await reload())?.plan).toBe("pro");
    const byDodo = { cancelled_by: null, cancelled_at: dodoTime(Date.now()) };
    expect(await send("subscription.cancelled", byDodo)).toEqual(APPLIED);
    expect(await reload()).toMatchObject({ plan: "free", planStatus: "canceled" });
  });
});
