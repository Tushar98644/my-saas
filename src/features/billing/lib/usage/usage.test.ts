import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FEATURES, PLANS, PRO_TRIAL, type Feature } from "@/config/plans";
import { getDb } from "@/db/client";
import { usage } from "@/db/schema";
import { createUser, resetDb } from "@/features/auth/lib/test-helpers";
import type { SessionUser } from "@/features/auth/lib/types";
import { log } from "@/lib/log";
import {
  addMonths,
  AI_TOKENS,
  billingMonth,
  carryUsageOver,
  cycleKey,
  getUsage,
  getUsageState,
  monthKey,
  monthWindow,
  TRIAL_PERIOD_KEY,
} from "./usage";
import { consumeUsage, refundUsage } from "./testing";

const NOV = Date.UTC(2026, 10, 15, 12);
const DEC = Date.UTC(2026, 11, 1, 0, 0, 1);
const RENEWS_AT = Date.UTC(2026, 10, 19, 9, 30, 15, 123);
// How weekly plans keyed their rows before they were removed.
const OLD_WEEK_KEY = "week:2026-11-19T09:30:00.000Z";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY_MS = 24 * HOUR;
const TRIAL_END = Date.UTC(2026, 10, 17, 12);
const P_START = Date.UTC(2026, 10, 10, 9, 30);
const P_END = Date.UTC(2026, 11, 10, 9, 30);
const P_NEXT = Date.UTC(2027, 0, 10, 9, 30);

let free: SessionUser;
let pro: SessionUser;
let trial: SessionUser;

async function storedCount(
  user: SessionUser,
  feature: Feature,
  now = NOV,
  period = monthKey(now),
): Promise<number | null> {
  const db = await getDb();
  const [row] = await db
    .select({ count: usage.count })
    .from(usage)
    .where(and(eq(usage.subject, user.id), eq(usage.feature, feature), eq(usage.period, period)))
    .limit(1);
  return row?.count ?? null;
}

const trialCount = (feature: Feature) => storedCount(trial, feature, NOV, TRIAL_PERIOD_KEY);

async function consumeTimes(user: SessionUser, feature: Feature, times: number, now = NOV) {
  for (let i = 0; i < times; i++) await consumeUsage(user, feature, now);
}

afterEach(() => {
  vi.restoreAllMocks();
});

beforeEach(async () => {
  await resetDb();
  free = await createUser("free@example.com");
  pro = { ...(await createUser("pro@example.com")), plan: "pro" };
  trial = {
    ...(await createUser("trial@example.com")),
    plan: "pro",
    planInterval: "month",
    planRenewsAt: TRIAL_END,
    trialEndsAt: TRIAL_END,
  };
});

describe("periods", () => {
  it("uses UTC calendar months", () => {
    expect(monthKey(Date.UTC(2026, 0, 31, 23, 59, 59))).toBe("2026-01");
    expect(monthKey(Date.UTC(2026, 11, 1))).toBe("2026-12");
  });
});

describe("getUsage", () => {
  it("starts at zero with the plan's limits: only tailored versions and line fixes on Free", async () => {
    const zero = (limits: Record<Feature, number>) =>
      Object.fromEntries(FEATURES.map((feature) => [feature, { used: 0, limit: limits[feature] }]));
    expect(await getUsage(free, NOV)).toEqual(zero(PLANS.free.limits));
    expect(FEATURES.filter((feature) => PLANS.free.limits[feature] > 0)).toEqual(["tailor", "fix"]);
    expect(await getUsage(pro, NOV)).toEqual(zero(PLANS.pro.limits));
    expect(await getUsage(trial, NOV)).toEqual(zero(PRO_TRIAL.limits));
  });
});

describe("Free", () => {
  it("takes no unit for anything but tailored versions and line fixes, and leaves no row behind", async () => {
    for (const feature of FEATURES.filter(
      (candidate) => candidate !== "fix" && candidate !== "tailor",
    )) {
      const result = await consumeUsage(free, feature, NOV);
      expect(result.allowed).toBe(false);
      expect(result.usage[feature]).toEqual({ used: 0, limit: 0 });
      expect(await storedCount(free, feature)).toBeNull();
    }
  });

  it("takes 2 tailored versions a calendar month, then refuses until the next one", async () => {
    expect(PLANS.free.limits.tailor).toBe(2);
    await consumeTimes(free, "tailor", PLANS.free.limits.tailor);
    const blocked = await consumeUsage(free, "tailor", NOV);
    expect(blocked.allowed).toBe(false);
    expect(blocked.usage.tailor).toEqual({ used: 2, limit: 2 });
    expect(blocked.period).toEqual({ kind: "month", resetsAt: Date.UTC(2026, 11, 1) });
    expect(await storedCount(free, "tailor")).toBe(2);

    expect((await consumeUsage(free, "tailor", DEC)).allowed).toBe(true);
    expect((await getUsage(free, DEC)).tailor).toEqual({ used: 1, limit: 2 });
  });

  it("adds invite extras to Free's tailored versions", async () => {
    const db = await getDb();
    await db
      .insert(usage)
      .values({ subject: free.id, feature: "tailor", period: monthKey(NOV), bonus: 2 });
    expect((await getUsage(free, NOV)).tailor).toEqual({ used: 0, limit: 4 });
    await consumeTimes(free, "tailor", 4);
    expect((await consumeUsage(free, "tailor", NOV)).allowed).toBe(false);
    expect(await storedCount(free, "tailor")).toBe(4);
  });

  it("takes 3 line fixes a calendar month, plus invite extras on top", async () => {
    const db = await getDb();
    await db
      .insert(usage)
      .values({ subject: free.id, feature: "fix", period: monthKey(NOV), bonus: 10 });
    await consumeTimes(free, "fix", PLANS.free.limits.fix + 10);
    const blocked = await consumeUsage(free, "fix", NOV);
    expect(blocked.allowed).toBe(false);
    expect(blocked.usage.fix).toEqual({ used: 13, limit: 13 });
    expect(blocked.period).toEqual({ kind: "month", resetsAt: Date.UTC(2026, 11, 1) });
    expect(await storedCount(free, "fix")).toBe(13);

    expect((await consumeUsage(free, "fix", DEC)).allowed).toBe(true);
    expect((await getUsage(free, DEC)).fix).toEqual({ used: 1, limit: 3 });
  });
});

describe("the trial", () => {
  it("counts in its own fixed period, which ends with the trial", async () => {
    const state = await getUsageState(trial, NOV);
    expect(state.period).toEqual({ kind: "trial", resetsAt: TRIAL_END });
    expect(PRO_TRIAL.limits).toEqual({
      tailor: 10,
      letter: 15,
      fix: 50,
      import: 5,
      draft: 3,
    });
  });

  it("never opens a second allowance: not when the month turns, nor when the end date moves", async () => {
    await consumeTimes(trial, "tailor", PRO_TRIAL.limits.tailor);
    expect((await consumeUsage(trial, "tailor", DEC)).allowed).toBe(false);
    const moved = { ...trial, trialEndsAt: TRIAL_END + 2 * HOUR };
    expect((await consumeUsage(moved, "tailor", NOV)).allowed).toBe(false);
    expect(await trialCount("tailor")).toBe(PRO_TRIAL.limits.tailor);
    expect(await storedCount(trial, "tailor")).toBeNull();
  });

  it("gives way to the full Pro allowance once the first payment ends it", async () => {
    await consumeTimes(trial, "tailor", PRO_TRIAL.limits.tailor);
    const paid: SessionUser = { ...trial, trialEndsAt: null };
    const result = await consumeUsage(paid, "tailor", NOV);
    expect(result.allowed).toBe(true);
    expect(result.usage.tailor).toEqual({ used: 1, limit: PLANS.pro.limits.tailor });
    expect(result.period.kind).toBe("month");
  });
});

describe("consumeUsage", () => {
  it("takes one unit and returns the fresh snapshot", async () => {
    const result = await consumeUsage(pro, "fix", NOV);
    expect(result.allowed).toBe(true);
    expect(result.usage.fix).toEqual({ used: 1, limit: PLANS.pro.limits.fix });
    expect(result.usage.tailor.used).toBe(0);
  });

  it("lets exactly `limit` of many parallel calls through", async () => {
    for (const feature of ["fix", "tailor", "letter"] as const) {
      const limit = PRO_TRIAL.limits[feature];
      const results = await Promise.all(
        Array.from({ length: limit + 5 }, () => consumeUsage(trial, feature, NOV)),
      );
      expect(results.filter((result) => result.allowed)).toHaveLength(limit);
      expect(await trialCount(feature)).toBe(limit);
    }
  });

  it("leaves the count unchanged once the limit is reached", async () => {
    await consumeTimes(trial, "tailor", PRO_TRIAL.limits.tailor);
    const blocked = await consumeUsage(trial, "tailor", NOV);
    expect(blocked.allowed).toBe(false);
    expect(blocked.usage.tailor).toEqual({ used: 10, limit: 10 });
    expect(await trialCount("tailor")).toBe(10);
  });

  it("keeps features and months apart", async () => {
    await consumeTimes(pro, "tailor", 3);
    expect((await consumeUsage(pro, "fix", NOV)).allowed).toBe(true);
    const nextMonth = await consumeUsage(pro, "tailor", DEC);
    expect(nextMonth.allowed).toBe(true);
    expect(nextMonth.usage.tailor.used).toBe(1);
  });

  it("meters cover letters and answers on their own allowance", async () => {
    await consumeTimes(trial, "letter", PRO_TRIAL.limits.letter);
    const blocked = await consumeUsage(trial, "letter", NOV);
    expect(blocked.allowed).toBe(false);
    expect(blocked.usage.letter).toEqual({ used: 15, limit: 15 });
    expect(blocked.usage.tailor.used).toBe(0);
    expect((await consumeUsage(trial, "tailor", NOV)).allowed).toBe(true);
  });

  it("applies the plan the user has now: a drop to Free caps the month at Free's limit and keeps the old count", async () => {
    await consumeTimes(pro, "tailor", 5);
    const downgraded: SessionUser = { ...pro, plan: "free" };
    expect((await getUsage(downgraded, NOV)).tailor).toEqual({ used: 2, limit: 2 });
    expect((await consumeUsage(downgraded, "tailor", NOV)).allowed).toBe(false);
    expect(await storedCount(pro, "tailor")).toBe(5);
  });
});

describe("refundUsage", () => {
  it("gives a unit back so the next call is allowed again, on the trial too", async () => {
    await consumeTimes(trial, "tailor", PRO_TRIAL.limits.tailor);
    await refundUsage(trial, "tailor", NOV);
    expect((await getUsage(trial, NOV)).tailor.used).toBe(9);
    expect((await consumeUsage(trial, "tailor", NOV)).allowed).toBe(true);
  });

  it("never goes below zero", async () => {
    await refundUsage(pro, "fix", NOV);
    expect(await storedCount(pro, "fix")).toBeNull();

    await consumeUsage(pro, "fix", NOV);
    await Promise.all([1, 2, 3].map(() => refundUsage(pro, "fix", NOV)));
    expect(await storedCount(pro, "fix")).toBe(0);
    expect((await getUsage(pro, NOV)).fix.used).toBe(0);
  });
});

describe("rows left from weekly plans", () => {
  const dated = (overrides: Partial<SessionUser> = {}): SessionUser => ({
    ...pro,
    planInterval: "month",
    planRenewsAt: P_END,
    planPeriodStartsAt: P_START,
    planPeriodEndsAt: P_END,
    ...overrides,
  });

  async function oldWeek(user: SessionUser, count: number, bonus = 0) {
    const db = await getDb();
    const features = [...FEATURES, AI_TOKENS];
    await db.insert(usage).values(
      features.map((feature) => ({
        subject: user.id,
        feature,
        period: OLD_WEEK_KEY,
        count,
        bonus,
      })),
    );
  }

  it("count for nothing on a paid plan, dated or not, nor on Free", async () => {
    vi.spyOn(log, "warn").mockImplementation(() => {});
    const undated: SessionUser = { ...pro, planInterval: "month", planRenewsAt: RENEWS_AT };
    const yearly = dated({ planInterval: "3month" });
    await oldWeek(pro, 30, 2);
    await oldWeek(free, 1, 2);

    for (const user of [dated(), undated, yearly]) {
      const state = await getUsageState(user, NOV);
      expect(state.period.kind).toBe("month");
      expect(state.usage.tailor).toEqual({ used: 0, limit: PLANS.pro.limits.tailor });
      expect(state.aiBudget).toEqual({ used: 0, limit: 5_000_000 });
    }
    expect((await getUsageState(free, NOV)).usage.fix).toEqual({
      used: 0,
      limit: PLANS.free.limits.fix,
    });
  });

  it("are left alone while the month's allowance is used and given back", async () => {
    await oldWeek(pro, 30, 2);
    await oldWeek(free, 1);
    const taken = await consumeUsage(dated(), "tailor", NOV);
    expect(taken).toMatchObject({
      allowed: true,
      usage: { tailor: { used: 1, limit: PLANS.pro.limits.tailor } },
    });
    await consumeTimes(free, "fix", PLANS.free.limits.fix);
    expect((await consumeUsage(free, "fix", NOV)).allowed).toBe(false);
    await refundUsage(dated(), "tailor", NOV);
    expect(await storedCount(pro, "tailor", NOV, cycleKey(P_START))).toBe(0);
    expect(await storedCount(pro, "tailor", NOV, OLD_WEEK_KEY)).toBe(30);
    expect(await storedCount(free, "fix", NOV, OLD_WEEK_KEY)).toBe(1);
  });

  it("aren't carried into a new billing month", async () => {
    await oldWeek(pro, 30, 2);
    const max = dated({
      planInterval: "3month",
      planPeriodStartsAt: NOV - HOUR,
      planPeriodEndsAt: addMonths(NOV - HOUR, 1),
    });
    await carryUsageOver(await getDb(), dated(), max, NOV);
    expect((await getUsage(max, NOV)).tailor).toEqual({ used: 0, limit: PLANS.pro.limits.tailor });
  });
});

describe("billing months", () => {
  it("move by whole months, keeping the day and clamping it to a short month's last", () => {
    const jan31 = Date.UTC(2026, 0, 31, 9, 30);
    expect(addMonths(jan31, 1)).toBe(Date.UTC(2026, 1, 28, 9, 30));
    expect(addMonths(jan31, 2)).toBe(Date.UTC(2026, 2, 31, 9, 30));
    expect(addMonths(jan31, 3)).toBe(Date.UTC(2026, 3, 30, 9, 30));
    expect(addMonths(jan31, 12)).toBe(Date.UTC(2027, 0, 31, 9, 30));
    expect(addMonths(jan31, -2)).toBe(Date.UTC(2025, 10, 30, 9, 30));
    expect(addMonths(Date.UTC(2026, 10, 17), 1)).toBe(Date.UTC(2026, 11, 17));
  });

  it("know leap years", () => {
    expect(addMonths(Date.UTC(2028, 0, 31), 1)).toBe(Date.UTC(2028, 1, 29));
    expect(addMonths(Date.UTC(2027, 0, 31), 1)).toBe(Date.UTC(2027, 1, 28));
    const leapDay = Date.UTC(2028, 1, 29, 12);
    expect(addMonths(leapDay, 1)).toBe(Date.UTC(2028, 2, 29, 12));
    expect(addMonths(leapDay, 12)).toBe(Date.UTC(2029, 1, 28, 12));
    expect(addMonths(leapDay, 48)).toBe(Date.UTC(2032, 1, 29, 12));
  });

  it("find the month holding now from an anchor on either side of it", () => {
    const anchor = Date.UTC(2026, 0, 31, 9, 30);
    const feb28 = Date.UTC(2026, 1, 28, 9, 30);
    expect(monthWindow(anchor, feb28 - 1)).toEqual({ start: anchor, end: feb28 });
    expect(monthWindow(anchor, feb28)).toEqual({ start: feb28, end: Date.UTC(2026, 2, 31, 9, 30) });
    expect(monthWindow(anchor, Date.UTC(2026, 3, 1))).toEqual({
      start: Date.UTC(2026, 2, 31, 9, 30),
      end: Date.UTC(2026, 3, 30, 9, 30),
    });
    expect(monthWindow(anchor, Date.UTC(2025, 11, 31, 9, 29))).toEqual({
      start: Date.UTC(2025, 10, 30, 9, 30),
      end: Date.UTC(2025, 11, 31, 9, 30),
    });
  });

  it("run a monthly plan from one renewal to the next, as Creem reported them", () => {
    const monthly = {
      planInterval: "month" as const,
      planPeriodStartsAt: P_START,
      planPeriodEndsAt: P_END,
    };
    expect(billingMonth(monthly, NOV)).toEqual({ start: P_START, end: P_END });
    expect(billingMonth(monthly, DEC)).toEqual({ start: P_START, end: P_END });
    expect(billingMonth(monthly, P_END + HOUR)).toEqual({ start: P_END, end: P_NEXT });
    expect(billingMonth({ ...monthly, planPeriodStartsAt: P_START + 123 }, NOV)).toEqual({
      start: P_START,
      end: P_END,
    });
  });

  it("give a 3-month plan (and a legacy yearly one) monthly windows on the day its period started, clamped in short months", () => {
    const yearly = {
      planInterval: "3month" as const,
      planPeriodStartsAt: Date.UTC(2026, 0, 31, 9, 30),
      planPeriodEndsAt: Date.UTC(2027, 0, 31, 9, 30),
    };
    expect(billingMonth(yearly, Date.UTC(2026, 1, 10))).toEqual({
      start: Date.UTC(2026, 0, 31, 9, 30),
      end: Date.UTC(2026, 1, 28, 9, 30),
    });
    expect(billingMonth(yearly, NOV)).toEqual({
      start: Date.UTC(2026, 9, 31, 9, 30),
      end: Date.UTC(2026, 10, 30, 9, 30),
    });
    expect(billingMonth(yearly, Date.UTC(2026, 11, 31, 10))).toEqual({
      start: Date.UTC(2026, 11, 31, 9, 30),
      end: Date.UTC(2027, 0, 31, 9, 30),
    });
  });

  it("give a weekly plan its own billing period, then the next one", () => {
    const end = P_START + 7 * 24 * HOUR;
    const weekly = {
      planInterval: "week" as const,
      planPeriodStartsAt: P_START,
      planPeriodEndsAt: end,
    };
    expect(billingMonth(weekly, P_START + HOUR)).toEqual({ start: P_START, end });
  });

  it("are unknown until a webhook stores the period", () => {
    expect(
      billingMonth(
        { planInterval: "month", planPeriodStartsAt: null, planPeriodEndsAt: null },
        NOV,
      ),
    ).toBeNull();
    expect(billingMonth({ planInterval: "3month" }, NOV)).toBeNull();
  });
});

describe("monthly and yearly subscribers", () => {
  const dated = (overrides: Partial<SessionUser> = {}): SessionUser => ({
    ...pro,
    planInterval: "month",
    planRenewsAt: P_END,
    planPeriodStartsAt: P_START,
    planPeriodEndsAt: P_END,
    ...overrides,
  });

  async function useAll(user: SessionUser, feature: Feature, key: string) {
    const db = await getDb();
    await db
      .insert(usage)
      .values({ subject: user.id, feature, period: key, count: PLANS[user.plan].limits[feature] });
  }

  it("count in the billing period and say its end is the renewal", async () => {
    const state = await getUsageState(dated(), NOV);
    expect(state.period).toEqual({ kind: "month", resetsAt: P_END, renews: true });
    await consumeUsage(dated(), "tailor", NOV);
    expect(await storedCount(pro, "tailor", NOV, cycleKey(P_START))).toBe(1);
    expect(await storedCount(pro, "tailor", NOV)).toBeNull();
  });

  it("keep counting past the 1st and start over when the plan renews", async () => {
    const user = dated();
    await useAll(user, "tailor", cycleKey(P_START));
    expect((await consumeUsage(user, "tailor", NOV)).allowed).toBe(false);
    expect((await consumeUsage(user, "tailor", DEC)).allowed).toBe(false);
    expect((await consumeUsage(user, "tailor", P_END - MINUTE)).allowed).toBe(false);

    const renewed = dated({
      planPeriodStartsAt: P_END,
      planPeriodEndsAt: P_NEXT,
      planRenewsAt: P_NEXT,
    });
    const next = await consumeUsage(renewed, "tailor", P_END + MINUTE);
    expect(next).toMatchObject({ allowed: true, usage: { tailor: { used: 1, limit: 150 } } });
    expect(next.period).toEqual({ kind: "month", resetsAt: P_NEXT, renews: true });
    const late = await consumeUsage(user, "tailor", P_END + MINUTE);
    expect(late).toMatchObject({ allowed: true, usage: { tailor: { used: 2 } } });
  });

  it("give 3-month plans monthly limits that reset on the day the period started", async () => {
    const yearStart = Date.UTC(2026, 0, 31, 9, 30);
    const yearly = dated({
      planInterval: "3month",
      planPeriodStartsAt: yearStart,
      planPeriodEndsAt: addMonths(yearStart, 12),
      planRenewsAt: addMonths(yearStart, 12),
    });
    const state = await getUsageState(yearly, NOV);
    expect(state.period).toEqual({
      kind: "month",
      resetsAt: Date.UTC(2026, 10, 30, 9, 30),
      renews: false,
    });
    expect(state.usage.tailor).toEqual({ used: 0, limit: PLANS.pro.limits.tailor });
    await useAll(yearly, "tailor", cycleKey(Date.UTC(2026, 9, 31, 9, 30)));
    expect((await consumeUsage(yearly, "tailor", NOV)).allowed).toBe(false);
    expect((await consumeUsage(yearly, "tailor", Date.UTC(2026, 10, 30, 9, 30))).allowed).toBe(
      true,
    );
  });

  it("fall back to the calendar month, and log it, while no period is stored", async () => {
    const warn = vi.spyOn(log, "warn").mockImplementation(() => {});
    const old = dated({ planPeriodStartsAt: null, planPeriodEndsAt: null });
    const state = await getUsageState(old, NOV);
    expect(state.period).toEqual({ kind: "month", resetsAt: DEC - 1000 });
    expect(state.usage.tailor).toEqual({ used: 0, limit: PLANS.pro.limits.tailor });
    expect(warn).toHaveBeenCalledWith("usage.period_fallback", {
      userId: pro.id,
      interval: "month",
    });
    await useAll(old, "fix", monthKey(NOV));
    expect((await consumeUsage(old, "fix", NOV)).allowed).toBe(false);
    warn.mockClear();
    await getUsageState(free, NOV);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("carryUsageOver", () => {
  const monthly = (overrides: Partial<SessionUser> = {}): SessionUser => ({
    ...pro,
    planInterval: "month",
    planRenewsAt: P_END,
    planPeriodStartsAt: P_START,
    planPeriodEndsAt: P_END,
    ...overrides,
  });
  const periodFrom = (at: number): Partial<SessionUser> => ({
    planPeriodStartsAt: at,
    planPeriodEndsAt: addMonths(at, 1),
    planRenewsAt: addMonths(at, 1),
  });

  it("keeps the count when monthly Pro moves to 3 months partway through, and back, without doubling it", async () => {
    const db = await getDb();
    const user = monthly();
    await consumeTimes(user, "tailor", 5, NOV);
    const sameDates: SessionUser = { ...user, planInterval: "3month" };
    await carryUsageOver(db, user, sameDates, NOV);
    expect((await getUsage(sameDates, NOV)).tailor).toEqual({
      used: 5,
      limit: PLANS.pro.limits.tailor,
    });

    const max = monthly({ planInterval: "3month", ...periodFrom(NOV - HOUR) });
    await carryUsageOver(db, user, max, NOV);
    expect((await getUsage(max, NOV)).tailor).toEqual({ used: 5, limit: PLANS.pro.limits.tailor });
    await consumeUsage(max, "tailor", NOV);

    const down = monthly(periodFrom(NOV));
    await carryUsageOver(db, max, down, NOV + MINUTE);
    await carryUsageOver(db, max, down, NOV + MINUTE);
    expect((await getUsage(down, NOV + MINUTE)).tailor).toEqual({
      used: 6,
      limit: PLANS.pro.limits.tailor,
    });
  });

  it("starts over on a renewal, even one Creem dates a few minutes early", async () => {
    const db = await getDb();
    const user = monthly();
    await consumeTimes(user, "tailor", 5, NOV);
    const renewed = monthly({
      planPeriodStartsAt: P_END - 5 * MINUTE,
      planPeriodEndsAt: P_NEXT,
      planRenewsAt: P_NEXT,
    });
    await carryUsageOver(db, user, renewed, P_END - 4 * MINUTE);
    expect((await getUsage(renewed, P_END - 4 * MINUTE)).tailor.used).toBe(0);
  });

  it("carries a late renewal's first days over instead of counting them twice", async () => {
    const db = await getDb();
    const user = monthly();
    await consumeTimes(user, "tailor", 3, P_END + 2 * DAY_MS);
    const paid = monthly(periodFrom(P_END + 2 * DAY_MS + HOUR));
    await carryUsageOver(db, user, paid, P_END + 2 * DAY_MS + HOUR);
    expect((await getUsage(paid, P_END + 2 * DAY_MS + HOUR)).tailor.used).toBe(3);
  });

  it("moves a row from calendar months to billing months without losing this month's count", async () => {
    vi.spyOn(log, "warn").mockImplementation(() => {});
    const db = await getDb();
    const old = monthly({ planPeriodStartsAt: null, planPeriodEndsAt: null });
    await consumeTimes(old, "fix", 4, NOV);
    const dated = monthly();
    await carryUsageOver(db, old, dated, NOV);
    expect((await getUsage(dated, NOV)).fix.used).toBe(4);
    await carryUsageOver(db, old, dated, NOV);
    expect((await getUsage(dated, NOV)).fix.used).toBe(4);
  });

  it("starts a migrated row fresh when its first dated webhook is the renewal", async () => {
    vi.spyOn(log, "warn").mockImplementation(() => {});
    const db = await getDb();
    const old = monthly({ planPeriodStartsAt: null, planPeriodEndsAt: null });
    await consumeTimes(old, "fix", 4, P_END - HOUR);
    const renewed = monthly({
      planPeriodStartsAt: P_END,
      planPeriodEndsAt: P_NEXT,
      planRenewsAt: P_NEXT,
    });
    await carryUsageOver(db, old, renewed, P_END + MINUTE);
    expect((await getUsage(renewed, P_END + MINUTE)).fix.used).toBe(0);
  });

  it("carries Free's invite extras into a monthly plan", async () => {
    const db = await getDb();
    await db
      .insert(usage)
      .values({ subject: free.id, feature: "tailor", period: monthKey(NOV), bonus: 3 });
    const bought: SessionUser = { ...free, plan: "pro", planInterval: "month", ...periodFrom(NOV) };
    await carryUsageOver(db, free, bought, NOV);
    expect((await getUsage(bought, NOV)).tailor).toEqual({
      used: 0,
      limit: PLANS.pro.limits.tailor + 3,
    });
  });

  it("starts Pro's line fixes fresh after Free's 3, keeping Free's invite extras", async () => {
    const db = await getDb();
    await db
      .insert(usage)
      .values({ subject: free.id, feature: "fix", period: monthKey(NOV), bonus: 10 });
    await consumeTimes(free, "fix", PLANS.free.limits.fix);
    const bought: SessionUser = { ...free, plan: "pro", planInterval: "month", ...periodFrom(NOV) };
    await carryUsageOver(db, free, bought, NOV);
    expect((await getUsage(bought, NOV)).fix).toEqual({
      used: 0,
      limit: PLANS.pro.limits.fix + 10,
    });
    expect(await storedCount(free, "fix")).toBe(3);
  });

  it("starts the full allowance fresh when a trial's first payment lands", async () => {
    const db = await getDb();
    await consumeTimes(trial, "tailor", 4, NOV);
    const paid: SessionUser = { ...trial, trialEndsAt: null, ...periodFrom(TRIAL_END) };
    await carryUsageOver(db, trial, paid, TRIAL_END + MINUTE);
    expect((await getUsage(paid, TRIAL_END + MINUTE)).tailor.used).toBe(0);
  });

  it("carries Free's invite extras into a trial, and on into the first paid month", async () => {
    const db = await getDb();
    await db.insert(usage).values([
      { subject: free.id, feature: "fix", period: monthKey(NOV), bonus: 10 },
      { subject: free.id, feature: "tailor", period: monthKey(NOV), bonus: 2 },
    ]);
    const trialing: SessionUser = {
      ...free,
      plan: "pro",
      planInterval: "month",
      trialEndsAt: TRIAL_END,
      planRenewsAt: TRIAL_END,
    };
    await carryUsageOver(db, free, trialing, NOV);
    await carryUsageOver(db, free, trialing, NOV);
    expect((await getUsage(trialing, NOV)).fix).toEqual({
      used: 0,
      limit: PRO_TRIAL.limits.fix + 10,
    });
    expect((await getUsage(trialing, NOV)).tailor).toEqual({
      used: 0,
      limit: PRO_TRIAL.limits.tailor + 2,
    });

    await consumeTimes(trialing, "tailor", PRO_TRIAL.limits.tailor + 1, NOV);
    const paid: SessionUser = { ...trialing, trialEndsAt: null, ...periodFrom(TRIAL_END) };
    await carryUsageOver(db, trialing, paid, TRIAL_END + MINUTE);
    const usageNow = await getUsage(paid, TRIAL_END + MINUTE);
    expect(usageNow.tailor).toEqual({ used: 0, limit: PLANS.pro.limits.tailor + 1 });
    expect(usageNow.fix).toEqual({ used: 0, limit: PLANS.pro.limits.fix + 10 });
  });

  it("moves up only the invite extras Free hasn't spent", async () => {
    const db = await getDb();
    await db.insert(usage).values([
      { subject: free.id, feature: "fix", period: monthKey(NOV), bonus: 10 },
      { subject: free.id, feature: "tailor", period: monthKey(NOV), bonus: 2 },
    ]);
    await consumeTimes(free, "fix", PLANS.free.limits.fix + 4);
    const bought: SessionUser = { ...free, plan: "pro", planInterval: "month", ...periodFrom(NOV) };
    await carryUsageOver(db, free, bought, NOV);
    const usageNow = await getUsage(bought, NOV);
    expect(usageNow.fix).toEqual({ used: 0, limit: PLANS.pro.limits.fix + 6 });
    expect(usageNow.tailor).toEqual({ used: 0, limit: PLANS.pro.limits.tailor + 2 });
    expect((await getUsage(free, NOV)).fix).toEqual({ used: 7, limit: 7 });
  });

  it("moves Free's extras instead of copying them, so a lapsed trial can't spend them twice", async () => {
    const db = await getDb();
    await db.insert(usage).values([
      { subject: free.id, feature: "fix", period: monthKey(NOV), bonus: 10 },
      { subject: free.id, feature: "tailor", period: monthKey(NOV), bonus: 2 },
    ]);
    await consumeTimes(free, "fix", PLANS.free.limits.fix + 4);
    const trialing: SessionUser = {
      ...free,
      plan: "pro",
      planInterval: "month",
      trialEndsAt: TRIAL_END,
      planRenewsAt: TRIAL_END,
    };
    await carryUsageOver(db, free, trialing, NOV);
    await consumeTimes(trialing, "fix", PRO_TRIAL.limits.fix + 6, NOV);
    expect((await consumeUsage(trialing, "fix", NOV)).allowed).toBe(false);

    await carryUsageOver(db, trialing, free, NOV + HOUR);
    expect((await getUsage(free, NOV + HOUR)).fix).toEqual({ used: 7, limit: 7 });
    expect((await consumeUsage(free, "fix", NOV + HOUR)).allowed).toBe(false);

    const bought: SessionUser = {
      ...free,
      plan: "pro",
      planInterval: "month",
      ...periodFrom(NOV + 2 * HOUR),
    };
    await carryUsageOver(db, free, bought, NOV + 2 * HOUR);
    const usageNow = await getUsage(bought, NOV + 2 * HOUR);
    expect(usageNow.fix).toEqual({ used: 0, limit: PLANS.pro.limits.fix });
    expect(usageNow.tailor).toEqual({ used: 0, limit: PLANS.pro.limits.tailor });
  });
});
