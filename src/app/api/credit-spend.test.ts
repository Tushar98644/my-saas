import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AI_TOKEN_BUDGETS, PLANS } from "@/config/plans";
import { creditCents } from "@/config/topup";
import { getDb } from "@/db/client";
import { usage, users } from "@/db/schema";
import type { ApiErrorBody, FixRequestBody } from "@/lib/api/types";
import {
  cookieJar,
  jsonRequest,
  resetDb,
  setPlan,
  signInAs,
} from "@/features/auth/lib/test-helpers";
import type { SessionUser } from "@/features/auth/lib/types";
import { resetEnvForTests } from "@/lib/env";
import { AI_TOKENS, getUsage, monthKey } from "@/features/billing/lib/usage/usage";
import { POST as fixRoute } from "./fix/route";
import { claimAiRead } from "./import/ai-reads";
import { runPaid, takeAccountUnit } from "./metered-free";
import { payerFor } from "@/features/billing/lib/usage/testing";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock("@/lib/ai/moderation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai/moderation")>()),
  checkContent: async () => ({ allowed: true, categories: [] }),
}));

const NOW = Date.UTC(2026, 10, 7, 12);
const FIX = creditCents("fix") ?? 0;
const DRAFT = creditCents("draft") ?? 0;
const IMPORT = creditCents("import") ?? 0;
const BODY: FixRequestBody = {
  bullet: "Responsible for managing the company blog",
  role: { title: "Marketing Manager", company: "Northwind" },
};

const fix = () => fixRoute(jsonRequest("/api/fix", BODY));

async function setBalance(user: SessionUser, cents: number) {
  await (await getDb()).update(users).set({ creditCents: cents }).where(eq(users.id, user.id));
}

async function balanceOf(user: SessionUser): Promise<number> {
  const [row] = await (
    await getDb()
  )
    .select({ cents: users.creditCents })
    .from(users)
    .where(eq(users.id, user.id));
  return row?.cents ?? -1;
}

async function spendAllowance(user: SessionUser, feature: string, count: number) {
  await (
    await getDb()
  )
    .insert(usage)
    .values({ subject: user.id, feature, period: monthKey(NOW), count })
    .onConflictDoUpdate({ target: [usage.subject, usage.feature, usage.period], set: { count } });
}

function creditOn(on = true) {
  vi.stubEnv("DODO_TOPUP_PRODUCT_ID", on ? "pdt_TopupCredit00000001" : "");
  resetEnvForTests();
}

beforeEach(async () => {
  vi.setSystemTime(NOW);
  delete process.env.OPENROUTER_API_KEY;
  creditOn();
  await resetDb();
  cookieJar.clear();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetEnvForTests();
});

describe("a metered call past the allowance", () => {
  it("runs on credit when the balance covers it, and says what it cost", async () => {
    const user = await setPlan(await signInAs("pro@example.com"), "pro");
    await spendAllowance(user, "fix", PLANS.pro.limits.fix);
    await setBalance(user, 10);
    const res = await fix();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      ok: true,
      creditSpent: { cents: FIX, balanceCents: 10 - FIX },
    });
    expect(await balanceOf(user)).toBe(10 - FIX);
  });

  it("answers limit_reached as before when the balance doesn't cover it", async () => {
    const user = await setPlan(await signInAs("pro@example.com"), "pro");
    await spendAllowance(user, "fix", PLANS.pro.limits.fix);
    await setBalance(user, 1);
    const res = await fix();
    expect(res.status).toBe(429);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe("limit_reached");
    expect(await balanceOf(user)).toBe(1);
  });

  it("runs on credit once the AI budget is spent, and without credit says so as before", async () => {
    const user = await setPlan(await signInAs("pro@example.com"), "pro");
    await spendAllowance(user, AI_TOKENS, AI_TOKEN_BUDGETS.pro);
    await setBalance(user, FIX);
    expect((await fix()).status).toBe(200);
    expect(await balanceOf(user)).toBe(0);
    const res = await fix();
    expect(res.status).toBe(429);
    expect(((await res.json()) as ApiErrorBody).error.reason).toBe("ai_budget");
  });

  it("leaves the balance alone while the allowance lasts, and while credit is off", async () => {
    const user = await setPlan(await signInAs("pro@example.com"), "pro");
    await setBalance(user, 100);
    const res = await fix();
    expect(await res.json()).not.toHaveProperty("creditSpent");
    creditOn(false);
    await spendAllowance(user, "fix", PLANS.pro.limits.fix);
    expect((await fix()).status).toBe(429);
    expect(await balanceOf(user)).toBe(100);
  });

  it("never spends a Free account's balance", async () => {
    const user = await signInAs("free@example.com");
    await spendAllowance(user, "fix", PLANS.free.limits.fix);
    await setBalance(user, 100);
    expect((await fix()).status).toBe(429);
    expect(await balanceOf(user)).toBe(100);
  });
});

describe("other metered work", () => {
  it("pays a draft from credit past its allowance", async () => {
    const user = await setPlan(await signInAs("pro@example.com"), "pro");
    await spendAllowance(user, "draft", PLANS.pro.limits.draft);
    await setBalance(user, 100);
    const payer = await payerFor(user, NOW);
    const unit = await takeAccountUnit(payer, "draft");
    if (unit instanceof Response) throw new Error("refused");
    expect(unit.credit).toEqual({ cents: DRAFT, balanceCents: 100 - DRAFT });
    await runPaid(payer, "draft", unit, async () => ({ usedAI: false }));
    expect(await balanceOf(user)).toBe(100);
  });

  it("spends credit on an AI read only when the person asked for one", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
    resetEnvForTests();
    const user = await setPlan(await signInAs("pro@example.com"), "pro");
    await spendAllowance(user, "import", PLANS.pro.limits.import);
    await setBalance(user, 100);
    const payer = await payerFor(user, NOW);
    expect(await claimAiRead(payer)).toEqual({ unit: null, limited: true });
    expect(await balanceOf(user)).toBe(100);
    const asked = await claimAiRead(payer, { credit: true });
    expect(asked.unit).toMatchObject({
      credit: { cents: IMPORT, balanceCents: 100 - IMPORT },
    });
  });
});

describe("a call that delivered nothing", () => {
  it("always gives its credit back, while allowance units keep the 3-a-day cap", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
    resetEnvForTests();
    // Cut off before the answer was complete: billed by the provider, with nothing to show.
    const truncated = {
      choices: [{ finish_reason: "length", message: { content: "{" } }],
      usage: { prompt_tokens: 900, completion_tokens: 4_000 },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(truncated)),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const user = await setPlan(await signInAs("pro@example.com"), "pro");
    for (let i = 0; i < 5; i++) expect((await fix()).status).toBe(502);
    expect((await getUsage(user, NOW)).fix.used).toBe(2);

    await spendAllowance(user, "fix", PLANS.pro.limits.fix);
    await setBalance(user, 10);
    for (let i = 0; i < 5; i++) expect((await fix()).status).toBe(502);
    expect(await balanceOf(user)).toBe(10);
  });
});
