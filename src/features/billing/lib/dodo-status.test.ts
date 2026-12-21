import { describe, expect, it } from "vitest";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import {
  DodoSubscriptionSchema,
  inTrialWindow,
  internalStatus,
  isDodoId,
  periodOf,
  trialEndOf,
  type DodoSubscription,
} from "./dodo-status";

const STARTED = Date.UTC(2026, 10, 20, 9, 30, 15, 123);
const TRIAL_END = STARTED + 3 * DAY_MS;
const RENEWS = Date.UTC(2026, 11, 23, 9, 30, 15, 123);

// Dodo sends microseconds and a Z, like 2026-11-20T09:30:15.123456Z.
const iso = (ms: number) => new Date(ms).toISOString().replace("Z", "456Z");

// A paid trial in its first three days.

function subscription(overrides: Partial<DodoSubscription> = {}): DodoSubscription {
  return {
    subscription_id: "sub_Iuaq622bbmmfOGrVTqdXv",
    status: "active",
    product_id: "pdt_R8AWMPiV8RyJElcCKvAID",
    customer: { customer_id: "cus_TV52uJWWXt2yIoBBxpjaa", email: "ada@example.com" },
    metadata: {},
    created_at: iso(STARTED),
    previous_billing_date: iso(STARTED),
    next_billing_date: iso(TRIAL_END),
    trial_period_days: 3,
    cancel_at_next_billing_date: false,
    cancelled_at: null,
    ...overrides,
  };
}

const converted = (overrides: Partial<DodoSubscription> = {}) =>
  subscription({
    previous_billing_date: iso(TRIAL_END),
    next_billing_date: iso(RENEWS),
    ...overrides,
  });

describe("DodoSubscriptionSchema", () => {
  const reads = (payload: Record<string, unknown>) => DodoSubscriptionSchema.safeParse(payload);

  it("reads a payload with fields it doesn't use and a status it doesn't know", () => {
    const customer = { customer_id: "cus_TV52uJWWXt2yIoBBxpjaa", name: "Ada" };
    const payload = { ...subscription({ status: "something_new" }), scheduled_change: null };
    const parsed = reads({ ...payload, payload_type: "Subscription", customer });
    expect(parsed.data).toMatchObject({
      status: "something_new",
      customer: { customer_id: customer.customer_id },
    });
  });

  it("accepts missing or null optional fields, and refuses a payload without the ids it needs", () => {
    const { subscription_id, product_id, customer } = subscription();
    const ids = { subscription_id, product_id, customer: { customer_id: customer.customer_id } };
    const nulls = { metadata: null, previous_billing_date: null, trial_period_days: null };
    expect(reads({ ...ids, status: "pending", ...nulls }).success).toBe(true);
    for (const broken of [{ subscription_id: undefined }, { customer: {} }, { status: "" }]) {
      expect(reads({ ...subscription(), ...broken }).success).toBe(false);
    }
  });
});

describe("internalStatus", () => {
  // Its status in the trial and in a paid period, set to renew and set to cancel.
  it.each([
    ["active", "trialing", "scheduled_cancel", "active", "scheduled_cancel"],
    ["past_due", "past_due", "past_due", "past_due", "past_due"],
    ["on_hold", "on_hold", "on_hold", "on_hold", "on_hold"],
    ["paused", "paused", "paused", "paused", "paused"],
    ["cancelled", "canceled", "canceled", "canceled", "canceled"],
    ["expired", "canceled", "canceled", "canceled", "canceled"],
    ["canceled", "canceled", "canceled", "canceled", "canceled"],
    ["pending", null, null, null, null],
    ["failed", null, null, null, null],
    ["something_new", null, null, null, null],
  ])("reads %s", (status, trial, trialCancels, paid, paidCancels) => {
    const cancels = { status, cancel_at_next_billing_date: true };
    expect(internalStatus(subscription({ status }))).toBe(trial);
    expect(internalStatus(subscription(cancels))).toBe(trialCancels);
    expect(internalStatus(converted({ status }))).toBe(paid);
    expect(internalStatus(converted(cancels))).toBe(paidCancels);
  });

  it("keeps the trial's end through a cancel or a failed charge, and has none once converted", () => {
    for (const fields of [{}, { cancel_at_next_billing_date: true }, { status: "past_due" }]) {
      expect(trialEndOf(subscription(fields))).toBe(TRIAL_END);
      // trial_period_days is still 3 after the trial.
      expect(trialEndOf(converted(fields))).toBeNull();
    }
  });

  it("never treats trial_period_days 0, null or missing as a trial", () => {
    for (const trial_period_days of [0, null, undefined]) {
      const sub = subscription({ trial_period_days });
      expect(internalStatus(sub)).toBe("active");
      expect(trialEndOf(sub)).toBeNull();
    }
  });
});

describe("inTrialWindow", () => {
  const LIMIT = 3 * DAY_MS + HOUR_MS;
  const later = STARTED + 31 * DAY_MS;
  const period = (start: number, end: number) => ({
    previous_billing_date: iso(start),
    next_billing_date: iso(end),
  });

  it.each<[string, Partial<DodoSubscription>, boolean]>([
    ["exactly the trial", { next_billing_date: iso(STARTED + 3 * DAY_MS) }, true],
    ["the trial plus an hour", { next_billing_date: iso(STARTED + LIMIT) }, true],
    ["any longer", { next_billing_date: iso(STARTED + LIMIT + 1) }, false],
    [
      "a longer trial_period_days",
      { trial_period_days: 7, next_billing_date: iso(STARTED + 7 * DAY_MS) },
      true,
    ],
    ["created_at without a previous billing date", { previous_billing_date: null }, true],
    [
      "a created_at too long ago",
      { previous_billing_date: null, created_at: iso(STARTED - DAY_MS - 2 * HOUR_MS) },
      false,
    ],
    ["no next billing date", { next_billing_date: null }, false],
    ["no start", { previous_billing_date: null, created_at: null }, false],
    ["an unreadable end", { next_billing_date: "not a date" }, false],
    ["an empty period", { next_billing_date: iso(STARTED) }, false],
    ["an end before the start", { next_billing_date: iso(STARTED - DAY_MS) }, false],
    // Only the first period is a trial, however short a later one is.
    ["a 2-day period after a keep_cycle plan change", period(later, later + 2 * DAY_MS), false],
    [
      "a trial that activated a while after it was created",
      period(STARTED + LIMIT, STARTED + LIMIT + 3 * DAY_MS),
      true,
    ],
    [
      "one that activated later than that",
      period(STARTED + LIMIT + 1, STARTED + LIMIT + 1 + 3 * DAY_MS),
      false,
    ],
    ...[null, undefined, "", "not a date"].map(
      (created_at): [string, Partial<DodoSubscription>, boolean] => [
        `the period alone when created_at is ${created_at}`,
        { ...period(later, later + 2 * DAY_MS), created_at },
        true,
      ],
    ),
  ])("measures %s", (_name, fields, trial) => {
    expect(inTrialWindow(subscription(fields))).toBe(trial);
  });
});

describe("periodOf", () => {
  it("runs from the previous billing date to the next one", () => {
    expect(periodOf(converted())).toEqual({ start: TRIAL_END, end: RENEWS });
  });

  it("falls back to created_at for the start and keeps a missing end null", () => {
    const missing = { previous_billing_date: null, next_billing_date: null };
    const { next_billing_date: end } = subscription();
    const open = subscription({ ...missing, next_billing_date: end });
    expect(periodOf(open)).toEqual({ start: STARTED, end: TRIAL_END });
    expect(periodOf(subscription(missing))).toEqual({ start: STARTED, end: null });
    const undated = subscription({ ...missing, created_at: null });
    expect(periodOf(undated)).toEqual({ start: null, end: null });
  });
});

it("reads plain, offset and zone-less timestamps as the same instant", () => {
  const at = Date.UTC(2026, 10, 20, 9, 30, 15);
  for (const value of [
    "2026-11-20T09:30:15Z",
    "2026-11-20T09:30:15.000000Z",
    "2026-11-20T14:30:15+05:00",
    "2026-11-20T09:30:15",
  ]) {
    expect(periodOf(subscription({ previous_billing_date: value })).start).toBe(at);
  }
});

describe("isDodoId", () => {
  it.each([
    ["sub", "sub_Iuaq622bbmmfOGrVTqdXv", true],
    ["cus", "cus_9VuW4K7O3GHwasENg31m", true],
    ["pay", "pay_gr4RizvMOXFJ6xca3y2tU", true],
    ["pdt", "pdt_R8AWMPiV8RyJElcCKvAID", true],
    ["ref", "ref_F0gZetLvTxxBrMU2CZcmy", true],
    // A mixed-case 26-character sub_ id, which Paddle never issues.
    ["sub", "sub_01JCX7M2P3Q4R5S6T7V8W9XYZA", true],
    // Another kind's prefix.
    ["cus", "sub_Iuaq622bbmmfOGrVTqdXv", false],
    ["sub", "pay_gr4RizvMOXFJ6xca3y2tU", false],
    ["pay", "cks_Gi6KGJ2zFJo9rq9Ukifwa", false],
    // Paddle-shaped, even with Dodo's sub_ prefix.
    ["sub", "sub_01jcx7m2p3q4r5s6t7v8w9xyza", false],
    ["cus", "ctm_01jcx7m2p3q4r5s6t7v8w9xyza", false],
    // Creem leftovers and junk.
    ["cus", "cust_1ZFXSRwKu7zBbGMbMbEfV5", false],
    ["sub", "sub_creem_max", false],
    ["sub", "sub_", false],
    ["sub", "sub_short", false],
    ["sub", "sub_has-dash123", false],
    ["sub", "sub_ Iuaq622bbmm", false],
    ["sub", `sub_${"a".repeat(65)}`, false],
    ["sub", "", false],
    ["sub", null, false],
    ["sub", undefined, false],
  ] as const)("%s: %s is %s", (kind, id, valid) => {
    expect(isDodoId(kind, id)).toBe(valid);
  });
});
