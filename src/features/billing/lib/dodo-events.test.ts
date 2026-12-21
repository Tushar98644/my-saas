import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BillingInterval, PaidPlanId } from "@/config/plans";
import { DAY_MS } from "@/lib/time";
import { signBillingId } from "./billing-sign";
import {
  classify,
  DodoDisputeSchema,
  DodoPaymentSchema,
  DodoRefundSchema,
  HANDLED_EVENT_TYPES,
  metadataIds,
  readEnvelope,
  toState,
  verifyWebhook,
  webhookKey,
  type ProductCatalog,
  type TrustedIds,
} from "./dodo-events";
import { DodoSubscriptionSchema } from "./dodo-status";
import { planForStatus, type SubscriptionState } from "./entitlements";
import {
  AFTER_TRIAL,
  BILLING_TEST_SIGNING_SECRET,
  DODO_TEST_IDS,
  DODO_TEST_PRODUCTS,
  DODO_WEBHOOK_TEST_SECRET,
  disputeEvent,
  dodoTime,
  ON_TRIAL,
  paymentEvent,
  refundEvent,
  standardWebhookHeaders,
  standardWebhookSignature,
  subscriptionEvent,
  TEST_DATES,
  type SubscriptionFields,
} from "./dodo-webhook-testing";

afterEach(() => {
  vi.restoreAllMocks();
});

// Svix's published Standard Webhooks example; Dodo signs the same way.
const VECTOR = {
  secret: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw",
  id: "msg_p5jXN8AQM9LWM0D4loKWxJek",
  timestamp: 1614265330,
  body: '{"test": 2432232314}',
  signature: "v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=",
};
const VECTOR_LIKE = subscriptionEvent("subscription.active", { metadata: { plan: "pro" } });
const AT_VECTOR = VECTOR.timestamp * 1000;
const VALID = { check: "valid", eventId: VECTOR.id };
const refused = (check: string) => ({ check, eventId: null });
const secretOf = (text: string) => `whsec_${Buffer.from(text).toString("base64")}`;

function vectorHeaders(overrides: Record<string, string | null> = {}): Headers {
  const headers = new Headers({
    "webhook-id": VECTOR.id,
    "webhook-timestamp": String(VECTOR.timestamp),
    "webhook-signature": VECTOR.signature,
  });
  for (const [name, value] of Object.entries(overrides)) {
    if (value === null) headers.delete(name);
    else headers.set(name, value);
  }
  return headers;
}

function verify(headers: Headers, body = VECTOR.body, secret = VECTOR.secret, now = AT_VECTOR) {
  return verifyWebhook(body, headers, secret, now);
}

const PLANS: Record<string, { plan: PaidPlanId; interval: BillingInterval }> = {
  [DODO_TEST_PRODUCTS.proWeek]: { plan: "pro", interval: "week" },
  [DODO_TEST_PRODUCTS.proMonth]: { plan: "pro", interval: "month" },
  [DODO_TEST_PRODUCTS.pro3Month]: { plan: "pro", interval: "3month" },
  [DODO_TEST_PRODUCTS.proTrial]: { plan: "pro", interval: "month" },
  // How src/features/billing/lib/intervals.ts reads the old products.
  [DODO_TEST_PRODUCTS.legacyMaxMonthly]: { plan: "pro", interval: "month" },
  [DODO_TEST_PRODUCTS.legacyMaxYearly]: { plan: "pro", interval: "3month" },
};

const CATALOG: ProductCatalog = {
  productIds: Object.keys(PLANS),
  planForProduct: (id) => PLANS[id] ?? null,
};

const NO_IDS: TrustedIds = { userId: undefined, replacesSubscriptionId: null };

describe("verifyWebhook", () => {
  it("accepts the published example, the signature our test builders make too", () => {
    expect(verify(vectorHeaders())).toEqual(VALID);
    const { id, timestamp, body, secret, signature } = VECTOR;
    expect(standardWebhookSignature(body, secret, id, timestamp)).toBe(signature);
  });
  it("takes the secret with or without whsec_, and with stray whitespace from the env", () => {
    for (const secret of [
      VECTOR.secret,
      VECTOR.secret.slice("whsec_".length),
      ` ${VECTOR.secret}\n`,
    ]) {
      expect(verify(vectorHeaders(), VECTOR.body, secret)).toEqual(VALID);
    }
  });

  it("treats an empty or undecodable secret as malformed", () => {
    for (const secret of [
      "",
      "   ",
      "whsec_",
      "whsec_not base64!",
      "whsec_MfKQ-9r8GKYq",
      "whsec_A",
      "whsec_AAAA===",
    ]) {
      expect(verify(vectorHeaders(), VECTOR.body, secret)).toEqual(refused("malformed"));
      expect(webhookKey(secret)).toBeNull();
    }
  });

  it("accepts any matching v1 entry among several, skipping other versions", () => {
    const other = standardWebhookSignature(
      VECTOR.body,
      secretOf("someone else's key"),
      VECTOR.id,
      VECTOR.timestamp,
    );
    for (const header of [
      `${other} ${VECTOR.signature}`,
      `${VECTOR.signature} ${other}`,
      `v1a,${"A".repeat(86)}== ${VECTOR.signature}`,
      `v2,${VECTOR.signature.slice(3)} ${VECTOR.signature}`,
      `${VECTOR.signature}  ${other}`,
    ]) {
      expect(verify(vectorHeaders({ "webhook-signature": header }))).toEqual(VALID);
    }
  });

  it("refuses a wrong key, a changed body, id or timestamp as a mismatch", () => {
    const other = secretOf("someone else's key");
    const later = { "webhook-timestamp": String(VECTOR.timestamp + 1) };
    for (const answer of [
      verify(vectorHeaders(), VECTOR.body, other),
      verify(vectorHeaders(), '{"test": 2432232315}'),
      verify(vectorHeaders(), `${VECTOR.body} `),
      verify(vectorHeaders({ "webhook-id": `${VECTOR.id}x` })),
      verify(vectorHeaders(later)),
    ]) {
      expect(answer).toEqual(refused("mismatch"));
    }
  });

  it("refuses the same JSON encoded differently, so only the raw body verifies", () => {
    const { data, ...envelope } = JSON.parse(VECTOR_LIKE);
    const headers = standardWebhookHeaders(VECTOR_LIKE, DODO_WEBHOOK_TEST_SECRET, {
      timestamp: VECTOR.timestamp,
    });
    const check = (body: string) => verify(headers, body, DODO_WEBHOOK_TEST_SECRET).check;
    expect(check(VECTOR_LIKE)).toBe("valid");
    for (const reencoded of [
      JSON.stringify({ ...envelope, data }, null, 2),
      JSON.stringify({ data, ...envelope }),
      VECTOR_LIKE.replace('"type"', '"\\u0074ype"'),
    ]) {
      expect(JSON.parse(reencoded)).toEqual(JSON.parse(VECTOR_LIKE));
      expect(check(reencoded)).toBe("mismatch");
    }
  });

  it("answers missing for each absent or empty header", () => {
    for (const name of ["webhook-id", "webhook-timestamp", "webhook-signature"]) {
      for (const value of [null, ""]) {
        expect(verify(vectorHeaders({ [name]: value }))).toEqual(refused("missing"));
      }
    }
    expect(verify(new Headers())).toEqual(refused("missing"));
  });

  it("answers malformed for a garbled signature, timestamp or id", () => {
    const value = VECTOR.signature.slice(3);
    const malformed = refused("malformed");
    for (const header of [
      value,
      "v1,",
      "v1,abc",
      `v1,${"%".repeat(43)}=`,
      `v2,${value}`,
      `v1a,${value}`,
      `V1,${value}`,
      `v1=${value}`,
      `v1, ${value}`,
      `v1,${Buffer.alloc(31, 7).toString("base64")}`,
      `v1,${Buffer.alloc(33, 7).toString("base64")}`,
      `v1,${value.replace("=", "")}==`,
    ]) {
      expect(verify(vectorHeaders({ "webhook-signature": header }))).toEqual(malformed);
    }
    for (const timestamp of ["abc", "-1614265330", "1614265330.5", "1e9", "1".repeat(13)]) {
      expect(verify(vectorHeaders({ "webhook-timestamp": timestamp }))).toEqual(malformed);
    }
    expect(verify(vectorHeaders({ "webhook-id": "m".repeat(256) }))).toEqual(malformed);
    expect(verify(vectorHeaders({ "webhook-id": "m".repeat(255) }))).toEqual(refused("mismatch"));
  });

  it("refuses a signature header over 2048 characters, even with a matching entry", () => {
    const filler = (length: number) => `${VECTOR.signature} ${"x".repeat(length)}`;
    const fits = filler(2048 - VECTOR.signature.length - 1);
    expect(fits).toHaveLength(2048);
    expect(verify(vectorHeaders({ "webhook-signature": fits }))).toEqual(VALID);
    expect(verify(vectorHeaders({ "webhook-signature": `${fits}x` }))).toEqual(
      refused("malformed"),
    );
  });

  it("refuses a delivery more than five minutes from now either way, once its signature matches", () => {
    for (const now of [AT_VECTOR - 300_000, AT_VECTOR + 300_000]) {
      expect(verify(vectorHeaders(), VECTOR.body, VECTOR.secret, now)).toEqual(VALID);
    }
    for (const now of [AT_VECTOR - 300_001, AT_VECTOR + 300_001, AT_VECTOR + 30 * DAY_MS]) {
      expect(verify(vectorHeaders(), VECTOR.body, VECTOR.secret, now)).toEqual(refused("stale"));
    }
    expect(
      verify(vectorHeaders(), VECTOR.body, secretOf("someone else's key"), AT_VECTOR + DAY_MS),
    ).toEqual(refused("mismatch"));
  });
});

describe("readEnvelope", () => {
  it("reads the type, its kind, the event time to the millisecond and the data", () => {
    const body = subscriptionEvent(
      "subscription.renewed",
      {},
      { timestamp: "2025-08-04T05:36:41.609359Z" },
    );
    const read = readEnvelope(body);
    expect(read).toMatchObject({
      ok: true,
      event: {
        type: "subscription.renewed",
        kind: "subscription",
        eventAt: Date.UTC(2025, 7, 4, 5, 36, 41, 609),
        data: { subscription_id: DODO_TEST_IDS.subscription, status: "active" },
      },
    });
  });

  it("keeps envelopes with fields it doesn't know, and reads a time without a zone as UTC", () => {
    const read = readEnvelope(
      JSON.stringify({
        business_id: DODO_TEST_IDS.business,
        brand_id: DODO_TEST_IDS.business,
        type: "invoice.paid",
        timestamp: "2026-11-20T09:30:15.123456",
        data: { payload_type: "Invoice" },
      }),
    );
    expect(read).toMatchObject({
      ok: true,
      event: { kind: "other", eventAt: Date.UTC(2026, 10, 20, 9, 30, 15, 123) },
    });
  });

  it("leaves the event time empty when it is missing or unreadable", () => {
    for (const timestamp of [undefined, null, "", "yesterday"]) {
      const read = readEnvelope(
        JSON.stringify({ type: "subscription.updated", timestamp, data: {} }),
      );
      expect(read).toMatchObject({ ok: true, event: { eventAt: null } });
    }
  });

  it("refuses a body that isn't a Dodo envelope", () => {
    expect(readEnvelope("not json")).toEqual({ ok: false, problem: "json" });
    expect(readEnvelope(JSON.stringify({ timestamp: dodoTime(0), data: {} }))).toEqual({
      ok: false,
      problem: "type",
    });
    for (const body of [
      "[]",
      "null",
      '"subscription.active"',
      JSON.stringify({ type: "", data: {} }),
      JSON.stringify({ type: "x".repeat(101), data: {} }),
      JSON.stringify({ type: "subscription.active", timestamp: "x".repeat(65), data: {} }),
      JSON.stringify({ type: "subscription.active", timestamp: 1_800_000_000, data: {} }),
      JSON.stringify({ type: "subscription.active", business_id: 7, data: {} }),
    ]) {
      expect(readEnvelope(body)).toMatchObject({ ok: false });
    }
  });
});

describe("classify", () => {
  it.each([
    ["subscription", HANDLED_EVENT_TYPES.filter((type) => type.startsWith("subscription."))],
    ["payment_succeeded", ["payment.succeeded"]],
    ["payment_failed", ["payment.failed"]],
    ["refund", ["refund.succeeded", "refund.failed"]],
    [
      "dispute",
      ["opened", "challenged", "accepted", "cancelled", "expired", "won", "lost"].map(
        (status) => `dispute.${status}`,
      ),
    ],
    [
      "other",
      [
        "payment.processing",
        "payment.cancelled",
        "invoice.paid",
        "dunning.started",
        "subscription.trialing",
        "subscription.created",
        "Subscription.Active",
        "",
      ],
    ],
  ])("sorts %s events", (kind, types) => {
    for (const type of types) expect([type, classify(type)]).toEqual([type, kind]);
  });

  it("handles each of the 23 event types the endpoint subscribes to", () => {
    expect(new Set(HANDLED_EVENT_TYPES).size).toBe(23);
    expect(HANDLED_EVENT_TYPES.filter((type) => classify(type) === "other")).toEqual([]);
  });
});

describe("payload schemas", () => {
  const dataOf = (body: string): Record<string, unknown> => JSON.parse(body).data;

  it("reads a payment, dropping the fields it doesn't use", () => {
    const data = dataOf(paymentEvent("payment.succeeded", { metadata: { plan: "pro" } }));
    expect(DodoPaymentSchema.parse(data)).toEqual({
      payment_id: DODO_TEST_IDS.payment,
      subscription_id: DODO_TEST_IDS.subscription,
      status: "succeeded",
      charge_type: "new",
      metadata: { plan: "pro" },
      customer: { customer_id: DODO_TEST_IDS.customer },
    });
  });

  it("reads a refund and a dispute, whose amount is a string", () => {
    const refund = refundEvent("refund.failed", {
      amount: null,
      currency: null,
      is_partial: true,
    });
    expect(DodoRefundSchema.parse(dataOf(refund))).toEqual({
      refund_id: DODO_TEST_IDS.refund,
      payment_id: DODO_TEST_IDS.payment,
      status: "failed",
      is_partial: true,
      amount: null,
      currency: null,
    });
    const dispute = disputeEvent("dispute.lost", { is_resolved_by_rdr: true });
    expect(DodoDisputeSchema.parse(dataOf(dispute))).toEqual({
      dispute_id: DODO_TEST_IDS.dispute,
      payment_id: DODO_TEST_IDS.payment,
      dispute_status: "dispute_lost",
      dispute_stage: "dispute",
      amount: "1500",
      currency: "USD",
      is_resolved_by_rdr: true,
    });
  });

  const none = { subscription_id: null, charge_type: null, metadata: null, status: null };
  it.each([
    ["payment", DodoPaymentSchema, paymentEvent(), none, true],
    ["payment", DodoPaymentSchema, paymentEvent(), { charge_type: "something_new" }, true],
    ["payment", DodoPaymentSchema, paymentEvent(), { payment_id: undefined }, false],
    ["payment", DodoPaymentSchema, paymentEvent(), { customer: {} }, false],
    ["payment", DodoPaymentSchema, paymentEvent(), { customer: null }, false],
    ["refund", DodoRefundSchema, refundEvent(), { refund_id: undefined }, false],
    ["refund", DodoRefundSchema, refundEvent(), { payment_id: "" }, false],
    ["dispute", DodoDisputeSchema, disputeEvent(), { is_resolved_by_rdr: undefined }, true],
    ["dispute", DodoDisputeSchema, disputeEvent(), { amount: 1500 }, true],
    ["dispute", DodoDisputeSchema, disputeEvent(), { dispute_id: undefined }, false],
  ])("a %s: %#", (_kind, schema, event, fields, reads) => {
    expect(schema.safeParse({ ...dataOf(event), ...fields }).success).toBe(reads);
  });
});

describe("toState", () => {
  const EVENT_AT = TEST_DATES.start + 60_000;
  const trial: SubscriptionFields = { product_id: DODO_TEST_PRODUCTS.proTrial, ...ON_TRIAL };
  const converted: SubscriptionFields = { product_id: DODO_TEST_PRODUCTS.proTrial, ...AFTER_TRIAL };

  function stateOf(
    type: string,
    fields: SubscriptionFields = {},
    ids = NO_IDS,
    catalog = CATALOG,
    eventAt: number | null = EVENT_AT,
  ) {
    const data = JSON.parse(subscriptionEvent(type, fields)).data;
    return toState(DodoSubscriptionSchema.parse(data), eventAt, catalog, ids);
  }

  it("makes a paid trial's first event an unpaid Pro trial that ends at the next billing date", () => {
    expect(stateOf("subscription.active", trial)).toEqual({
      userId: undefined,
      customerId: DODO_TEST_IDS.customer,
      subscriptionId: DODO_TEST_IDS.subscription,
      pricePlan: "pro",
      priceInterval: "month",
      status: "trialing",
      renewsAt: TEST_DATES.trialEnd,
      periodStartsAt: TEST_DATES.start,
      periodEndsAt: TEST_DATES.trialEnd,
      trialEndsAt: TEST_DATES.trialEnd,
      eventAt: EVENT_AT,
      replacesSubscriptionId: null,
      unpaidTrial: true,
    });
  });

  // The statuses are internalStatus's, in dodo-status.test.ts.
  const { proWeek, pro3Month, legacyMaxYearly } = DODO_TEST_PRODUCTS;
  const paid = { trialEndsAt: null, unpaidTrial: false };
  const cancels = { cancel_at_next_billing_date: true };
  const { start, trialEnd, monthAfterTrial, yearEnd } = TEST_DATES;
  const changedAt = start + DAY_MS;
  type Case = [
    name: string,
    type: string,
    fields: SubscriptionFields,
    state: Partial<SubscriptionState>,
    plan: "paid" | "free" | null,
  ];
  it.each<Case>([
    [
      "ends the trial once the first full month is billed",
      "subscription.renewed",
      converted,
      {
        status: "active",
        renewsAt: monthAfterTrial,
        periodStartsAt: trialEnd,
        periodEndsAt: monthAfterTrial,
        ...paid,
      },
      "paid",
    ],
    [
      "keeps the trial end on a trial set to cancel, with nothing renewing",
      "subscription.updated",
      { ...trial, ...cancels },
      { renewsAt: null, periodEndsAt: trialEnd, trialEndsAt: trialEnd, unpaidTrial: true },
      "paid",
    ],
    [
      "keeps a subscription set to cancel paid to the period end",
      "subscription.updated",
      { ...converted, ...cancels },
      { renewsAt: null, periodEndsAt: monthAfterTrial, ...paid },
      "paid",
    ],
    [
      "counts a failed first full charge in the grace period as an unpaid trial that stays paid",
      "subscription.past_due",
      trial,
      { status: "past_due", renewsAt: trialEnd, trialEndsAt: trialEnd, unpaidTrial: true },
      "paid",
    ],
    [
      "keeps a failed renewal paid in the grace period",
      "subscription.past_due",
      converted,
      { status: "past_due", ...paid },
      "paid",
    ],
    [
      "moves on_hold to Free, even inside the trial window",
      "subscription.on_hold",
      trial,
      { status: "on_hold", unpaidTrial: false },
      "free",
    ],
    ["moves paused to Free", "subscription.paused", converted, { status: "paused" }, "free"],
    ["brings unpaused back", "subscription.unpaused", converted, { status: "active" }, "paid"],
    [
      "ends a cancelled subscription with nothing renewing",
      "subscription.cancelled",
      { ...converted, cancelled_at: dodoTime(trialEnd) },
      { status: "canceled", renewsAt: null, unpaidTrial: false },
      "free",
    ],
    [
      "ends an expired trial with nothing renewing",
      "subscription.expired",
      trial,
      { status: "canceled", renewsAt: null, unpaidTrial: false },
      "free",
    ],
    ...["pending", "failed", "trialing", "scheduled_cancel", "something_new"].map(
      (status): Case => [
        `gives ${status} a status no plan maps to`,
        "subscription.updated",
        { ...trial, status },
        { status: `dodo:${status}`, unpaidTrial: false },
        null,
      ],
    ),
    [
      "names no plan for someone else's product",
      "subscription.active",
      { product_id: "pdt_SomeoneElsesProduct" },
      { status: "active", pricePlan: null, priceInterval: null },
      "paid",
    ],
    [
      "reads Pro for 1 week",
      "subscription.active",
      { product_id: proWeek, next_billing_date: dodoTime(start + 7 * DAY_MS) },
      { pricePlan: "pro", priceInterval: "week", renewsAt: start + 7 * DAY_MS },
      "paid",
    ],
    [
      "reads an old Max yearly subscription as Pro for 3 months",
      "subscription.active",
      { product_id: legacyMaxYearly, next_billing_date: dodoTime(yearEnd) },
      { pricePlan: "pro", priceInterval: "3month", renewsAt: yearEnd, ...paid },
      "paid",
    ],
    // Whether Dodo zeroes trial_period_days after the change or leaves it.
    ...[0, 3].map((trial_period_days): Case => [
      `ends the trial at once when it changes to another length with a full charge (${trial_period_days})`,
      "subscription.plan_changed",
      {
        ...trial,
        product_id: pro3Month,
        trial_period_days,
        previous_billing_date: dodoTime(changedAt),
        next_billing_date: dodoTime(changedAt + 91 * DAY_MS),
      },
      { pricePlan: "pro", priceInterval: "3month", status: "active", ...paid },
      "paid",
    ]),
    [
      "keeps a converted trial paid when an in-place change leaves a 2-day period before renewal",
      "subscription.plan_changed",
      {
        ...converted,
        product_id: pro3Month,
        previous_billing_date: dodoTime(monthAfterTrial - 2 * DAY_MS),
        next_billing_date: dodoTime(monthAfterTrial),
      },
      { status: "active", renewsAt: monthAfterTrial, ...paid },
      "paid",
    ],
    [
      "starts the period at created_at when there is no previous billing date",
      "subscription.active",
      { ...trial, previous_billing_date: null },
      { status: "trialing", periodStartsAt: start, unpaidTrial: true },
      "paid",
    ],
  ])("%s", (_name, type, fields, expected, plan) => {
    const state = stateOf(type, fields);
    expect(state).toMatchObject(expected);
    expect(planForStatus(state.status)).toBe(plan);
  });

  it("names a plan only for the products this mode lists", () => {
    const monthOnly = { ...CATALOG, productIds: [DODO_TEST_PRODUCTS.proMonth] };
    const unplanned = { ...CATALOG, planForProduct: () => undefined };
    for (const catalog of [monthOnly, unplanned]) {
      expect(
        stateOf("subscription.active", { product_id: legacyMaxYearly }, NO_IDS, catalog),
      ).toMatchObject({ pricePlan: null, priceInterval: null });
    }
  });

  it("carries the trusted ids and the event time as given", () => {
    const ids = { userId: crypto.randomUUID(), replacesSubscriptionId: "sub_TheTrialItReplaces01" };
    const state = stateOf("subscription.active", {}, ids, CATALOG, null);
    expect(state).toMatchObject({ ...ids, eventAt: null });
  });
});

describe("metadataIds", () => {
  const SECRET = BILLING_TEST_SIGNING_SECRET;
  const REPLACED = "sub_TheTrialItReplaces01";
  const userId = crypto.randomUUID();
  const signed = (id: string) => signBillingId(id, SECRET);
  const ids = (metadata: Record<string, unknown> | null | undefined, secret = SECRET) =>
    metadataIds(metadata, secret, {
      eventId: "msg_metadata",
      eventType: "subscription.active",
      subscriptionId: DODO_TEST_IDS.subscription,
    });
  const warnings = () => JSON.stringify(vi.mocked(console.warn).mock.calls);

  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  it("trusts the ids our server signed, and logs nothing for them or for metadata without ids", () => {
    const user = { user_id: userId, user_sig: signed(userId), plan: "pro" };
    const trial = { replaces_subscription_id: REPLACED, replaces_sig: signed(REPLACED) };
    expect(ids({ ...user, ...trial })).toEqual({ userId, replacesSubscriptionId: REPLACED });
    const nulls = { user_id: null, replaces_subscription_id: null };
    for (const none of [undefined, null, {}, { plan: "pro", trial: "1" }, nulls]) {
      expect(ids(none)).toEqual(NO_IDS);
    }
    expect(console.warn).not.toHaveBeenCalled();
  });

  it("drops forged or unsigned ids and logs which keys, never the values", () => {
    for (const user_sig of [
      undefined,
      "0".repeat(64),
      signBillingId(userId, "someone_else's_secret"),
      signed(crypto.randomUUID()),
      signed(userId).toUpperCase(),
      42,
    ]) {
      expect(ids({ user_id: userId, user_sig })).toEqual(NO_IDS);
    }
    const trial = { replaces_subscription_id: REPLACED };
    expect(ids({ ...trial, replaces_sig: signed(userId) })).toEqual(NO_IDS);
    expect(ids({ user_id: userId, ...trial })).toEqual(NO_IDS);
    // One line for each, naming both keys when both are forged.
    expect(console.warn).toHaveBeenCalledTimes(8);
    const logged = warnings();
    for (const keys of ["user_id", "replaces_subscription_id", "user_id,replaces_subscription_id"])
      expect(logged).toContain(`"keys":"${keys}"`);
    expect(logged).toContain("billing.unsigned_custom_data");
    expect(logged).toContain("msg_metadata");
    expect(logged).not.toContain(userId);
    expect(logged).not.toContain(REPLACED);
  });

  it("trusts only string ids, and nothing without a signing secret", () => {
    for (const value of [42, true, { id: "x" }, ["x"], ""]) {
      expect(ids({ user_id: value, user_sig: signed(String(value)) })).toEqual(NO_IDS);
    }
    expect(console.warn).toHaveBeenCalledTimes(5);
    expect(ids({ user_id: userId, user_sig: signBillingId(userId, "") }, "")).toEqual(NO_IDS);
  });
});
