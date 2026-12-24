import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AI_TOKEN_BUDGET, PLANS } from "@/config/plans";
import { creditCents } from "@/config/topup";
import { getDb } from "@/db/client";
import { billingLog, usage, users } from "@/db/schema";
import { mePayload } from "@/app/api/me/payload";
import { buildDataExport } from "@/features/account/lib/data-export";
import type { SessionUser } from "@/features/auth/lib/types";
import { createUser, resetDb, setPlan } from "@/features/auth/lib/test-helpers";
import { resetEnvForTests } from "@/lib/env";
import { AI_TOKENS, resolvePeriod } from "@/features/billing/lib/usage/usage";
import { takeUnitOrCredit } from "@/features/billing/lib/usage/testing";
import { deleteUserData } from "@/features/auth/lib/users";
import { creditUsable } from "./credit";
import { creditOffered } from "./intervals";

const NOW = Date.UTC(2026, 10, 23, 12);
const DAY = 86_400_000;
const TAILOR = creditCents("tailor") ?? 0;

function useEnv(values: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  resetEnvForTests();
}

async function paidUser(email: string, plan: "pro" | "max" = "pro"): Promise<SessionUser> {
  const user = await setPlan(await createUser(email), plan);
  const db = await getDb();
  await db
    .update(users)
    .set({ planPeriodStartsAt: NOW - DAY, planPeriodEndsAt: NOW + 29 * DAY })
    .where(eq(users.id, user.id));
  return { ...user, planPeriodStartsAt: NOW - DAY, planPeriodEndsAt: NOW + 29 * DAY };
}

async function balanceOf(userId: string): Promise<number> {
  const [row] = await (
    await getDb()
  )
    .select({ cents: users.creditCents })
    .from(users)
    .where(eq(users.id, userId));
  return row?.cents ?? -1;
}

async function setBalance(userId: string, cents: number): Promise<void> {
  await (await getDb()).update(users).set({ creditCents: cents }).where(eq(users.id, userId));
}

async function spendAllowance(user: SessionUser, feature: string, count: number): Promise<void> {
  const period = resolvePeriod(user, NOW).key;
  await (await getDb()).insert(usage).values({ subject: user.id, feature, period, count });
}

async function paidTopup(user: SessionUser, usd: number, paymentId: string) {
  const cents = usd * 100;
  await (
    await getDb()
  )
    .insert(billingLog)
    .values({ kind: "topup", key: paymentId, userId: user.id, ref: "", cents, at: NOW });
  await setBalance(user.id, cents);
}

beforeEach(async () => {
  useEnv({ DODO_TOPUP_PRODUCT_ID: "pdt_TopupCredit00000001" });
  await resetDb();
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("who can use credit", () => {
  it("stays hidden until the top-up product is set", async () => {
    const pro = await paidUser("pro@example.com");
    useEnv({ DODO_TOPUP_PRODUCT_ID: undefined });
    expect(creditOffered()).toBe(false);
    expect(creditUsable(pro)).toBe(false);
    useEnv({ DODO_TOPUP_PRODUCT_ID: "pdt_TopupCredit00000001" });
    expect(creditOffered()).toBe(true);
    expect(creditUsable(pro)).toBe(true);
  });

  it("is only for Pro and the old Max, never Free", async () => {
    const free = await createUser("free@example.com");
    const max = await paidUser("max@example.com", "max");
    expect(creditUsable(free)).toBe(false);
    expect(creditUsable(max)).toBe(true);
  });
});

describe("spending credit", () => {
  it("uses the month's allowance first, then credit, and gives a failed call's credit back once", async () => {
    const pro = await paidUser("pro@example.com");
    await setBalance(pro.id, 100);
    const fromPlan = await takeUnitOrCredit(pro, "tailor", NOW);
    expect(fromPlan).toMatchObject({ allowed: true, credit: null });
    expect(await balanceOf(pro.id)).toBe(100);

    await (
      await getDb()
    )
      .update(usage)
      .set({ count: PLANS.pro.limits.tailor })
      .where(and(eq(usage.subject, pro.id), eq(usage.feature, "tailor")));
    const paid = await takeUnitOrCredit(pro, "tailor", NOW);
    expect(paid).toMatchObject({
      allowed: true,
      credit: { cents: TAILOR, balanceCents: 100 - TAILOR },
    });
    expect(await balanceOf(pro.id)).toBe(100 - TAILOR);
    if (!paid.allowed) throw new Error("not allowed");
    await paid.giveBack();
    await paid.giveBack();
    expect(await balanceOf(pro.id)).toBe(100);
  });

  it("pays from credit once the AI budget runs out, even with allowance left", async () => {
    const pro = await paidUser("pro@example.com");
    await setBalance(pro.id, 50);
    await spendAllowance(pro, AI_TOKENS, AI_TOKEN_BUDGET);
    const paid = await takeUnitOrCredit(pro, "fix", NOW);
    expect(paid).toMatchObject({ allowed: true, credit: { cents: creditCents("fix") } });
    await setBalance(pro.id, 0);
    expect(await takeUnitOrCredit(pro, "fix", NOW)).toMatchObject({
      allowed: false,
      budget: true,
    });
  });

  it("refuses Free even with a balance", async () => {
    const free = await createUser("free@example.com");
    await setBalance(free.id, 1000);
    await spendAllowance(free, "fix", 1_000);
    expect(await takeUnitOrCredit(free, "fix", NOW)).toMatchObject({ allowed: false });
    expect(await balanceOf(free.id)).toBe(1000);
  });

  it("never lets two requests spend the same cents", async () => {
    const pro = await paidUser("pro@example.com");
    await setBalance(pro.id, TAILOR);
    await spendAllowance(pro, "tailor", PLANS.pro.limits.tailor);
    const results = await Promise.all([1, 2, 3].map(() => takeUnitOrCredit(pro, "tailor", NOW)));
    expect(results.filter((result) => result.allowed)).toHaveLength(1);
    expect(await balanceOf(pro.id)).toBe(0);
    const spends = await (
      await getDb()
    )
      .select()
      .from(billingLog)
      .where(and(eq(billingLog.userId, pro.id), eq(billingLog.kind, "credit_spend")));
    expect(spends).toHaveLength(1);
  });
});

describe("the account's credit", () => {
  it("comes with /api/me only while credit is on sale", async () => {
    const pro = await paidUser("pro@example.com");
    await paidTopup(pro, 10, "pay_TopupPayment00000001");
    vi.setSystemTime(NOW + 1_000);
    expect((await mePayload(pro)).billing.credit).toEqual({
      balanceCents: 1000,
      monthCents: 1000,
      usable: true,
    });
    useEnv({ DODO_TOPUP_PRODUCT_ID: undefined });
    expect((await mePayload(pro)).billing).not.toHaveProperty("credit");
    vi.useRealTimers();
  });

  it("is in the data export, and goes with the account", async () => {
    const pro = await paidUser("pro@example.com");
    await paidTopup(pro, 10, "pay_TopupPayment00000001");
    await spendAllowance(pro, "tailor", PLANS.pro.limits.tailor);
    await takeUnitOrCredit(pro, "tailor", NOW + 5);

    const zip = await buildDataExport(pro.id, NOW);
    const credit = JSON.parse((await zip.file("credit.json")?.async("string")) ?? "null");
    expect(credit).toEqual({
      balanceCents: 1000 - TAILOR,
      entries: [
        { at: NOW, kind: "added", cents: 1000, what: "pay_TopupPayment00000001" },
        { at: NOW + 5, kind: "spent", cents: TAILOR, what: "tailor" },
      ],
    });

    await deleteUserData(pro.id);
    const left = await (
      await getDb()
    )
      .select()
      .from(billingLog)
      .where(eq(billingLog.userId, pro.id));
    expect(left).toEqual([]);
  });

  it("leaves credit.json out of an export with no credit", async () => {
    const pro = await paidUser("pro@example.com");
    const zip = await buildDataExport(pro.id, NOW);
    expect(zip.file("credit.json")).toBeNull();
  });
});
