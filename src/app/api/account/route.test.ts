import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { resumes, usage, users } from "@/db/schema";
import { getCurrentUser } from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import {
  AUTH_COOKIE,
  cookieJar,
  createUser,
  fakeAuth,
  resetDb,
  signInAs as signInFake,
} from "@/features/auth/lib/test-helpers";
import { dodoId, installFakeDodo, type FakeDodo } from "@/features/billing/lib/dodo-testing";
import {
  BILLING_TEST_SIGNING_SECRET,
  DODO_TEST_PRODUCTS,
  DODO_WEBHOOK_TEST_SECRET,
} from "@/features/billing/lib/dodo-webhook-testing";
import { resetEnvForTests } from "@/lib/env";
import type { Resume } from "@/features/resume/lib/schema";
import { consumeUsage } from "@/features/billing/lib/usage/testing";
import { toSessionUser } from "@/features/auth/lib/users";
import { DELETE } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

let dodo: FakeDodo;

const NOW = Date.UTC(2026, 10, 6, 12);
const CANCEL_FAILED =
  "We couldn't cancel your subscription, so your account wasn't deleted. Try again, or email us.";
const SUB_1 = dodoId("sub", 1);
const CUS_1 = dodoId("cus", 1);
const PRODUCT = DODO_TEST_PRODUCTS.proMonth;
const CANCEL_NOW = { status: "cancelled", cancel_reason: "cancelled_by_merchant" };

function useBilling(mode: "dodo" | "mock") {
  for (const [name, value] of Object.entries({
    DODO_API_KEY: mode === "dodo" ? "dodo_test_apikey_for_account_tests" : undefined,
    DODO_ENVIRONMENT: undefined,
    DODO_WEBHOOK_SECRET: DODO_WEBHOOK_TEST_SECRET,
    BILLING_SIGNING_SECRET: BILLING_TEST_SIGNING_SECRET,
    DODO_PRO_MONTH_PRODUCT_ID: PRODUCT,
    DODO_PRO_3MONTH_PRODUCT_ID: undefined,
    DODO_PRO_WEEK_PRODUCT_ID: undefined,
    DODO_PRO_TRIAL_PRODUCT_ID: undefined,
  })) {
    vi.stubEnv(name, value);
  }
  resetEnvForTests();
}

async function signInAs(
  email: string,
  billing: Partial<typeof users.$inferInsert> = {},
): Promise<SessionUser> {
  const created = await signInFake(email);
  const db = await getDb();
  const [row] = await db
    .update(users)
    .set({ ...billing, updatedAt: NOW })
    .where(eq(users.id, created.id))
    .returning();
  return row ? toSessionUser(row) : created;
}

const DATA = { id: "r1" } as unknown as Resume;

const PRO = {
  plan: "pro",
  planStatus: "active",
  billingCustomerId: CUS_1,
  billingSubscriptionId: SUB_1,
} satisfies Partial<typeof users.$inferInsert>;

const liveSubscription = (id: string, status: "active" | "on_hold" | "pending" = "active") =>
  dodo.subscriptions.push({ id, customer: CUS_1, product: PRODUCT, status });

async function userExists(id: string): Promise<boolean> {
  const db = await getDb();
  return (await db.select().from(users).where(eq(users.id, id))).length > 0;
}

beforeEach(async () => {
  useBilling("mock");
  dodo = installFakeDodo();
  await resetDb();
  cookieJar.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("DELETE /api/account", () => {
  it("deletes the account and its data, keeps other accounts, and signs out", async () => {
    const grace = await createUser("grace@example.com");
    const ada = await signInAs("ada@example.com");
    const db = await getDb();
    for (const user of [ada, grace]) {
      await db
        .insert(resumes)
        .values({ userId: user.id, id: "r1", data: DATA, createdAt: NOW, updatedAt: NOW });
      await consumeUsage({ ...user, plan: "pro" }, "fix");
    }

    const res = await DELETE();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });

    expect(await db.select().from(users).where(eq(users.id, ada.id))).toHaveLength(0);
    expect(await db.select().from(resumes).where(eq(resumes.userId, ada.id))).toHaveLength(0);
    expect(await db.select().from(usage).where(eq(usage.subject, ada.id))).toHaveLength(0);
    expect(await db.select().from(resumes).where(eq(resumes.userId, grace.id))).toHaveLength(1);
    expect(await db.select().from(usage).where(eq(usage.subject, grace.id))).toHaveLength(1);

    expect(cookieJar.get(AUTH_COOKIE)).toMatchObject({ value: "", maxAge: 0 });
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(fakeAuth.hasAuthUser(ada.id)).toBe(false);
    expect(fakeAuth.activeSessions(ada.id)).toBe(0);
    expect(fakeAuth.hasAuthUser(grace.id)).toBe(true);
  });

  it("deletes nothing when the Supabase secret key is missing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ada = await signInAs("ada@example.com");
    fakeAuth.setConfigured(true, { admin: false });
    const res = await DELETE();
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false, error: { code: "auth_unavailable" } });
    expect(await userExists(ada.id)).toBe(true);
  });

  it("can be retried when Supabase fails to delete the sign-in after the data is gone", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ada = await signInAs("ada@example.com");
    fakeAuth.failNext("deleteUser", new AuthRetryableFetchError("fetch failed", 0));

    const failed = await DELETE();
    expect(failed.status).toBe(500);
    expect(await failed.json()).toMatchObject({ error: { code: "server_error" } });
    expect(await userExists(ada.id)).toBe(false);
    expect(fakeAuth.hasAuthUser(ada.id)).toBe(true);
    await expect(getCurrentUser()).resolves.toMatchObject({ id: ada.id, plan: "free" });

    expect((await DELETE()).status).toBe(200);
    expect(fakeAuth.hasAuthUser(ada.id)).toBe(false);
    expect(await userExists(ada.id)).toBe(false);
  });
});

describe("DELETE /api/account with a subscription", () => {
  it("cancels the Dodo subscription right away first, then deletes the account", async () => {
    useBilling("dodo");
    const user = await signInAs("ada@example.com", PRO);
    liveSubscription(SUB_1);

    const res = await DELETE();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(dodo.callsTo(`PATCH /subscriptions/${SUB_1}`).map((call) => call.body)).toEqual([
      CANCEL_NOW,
    ]);
    expect(dodo.subscriptions[0]?.status).toBe("cancelled");
    expect(await userExists(user.id)).toBe(false);
    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("keeps the account and the session when the cancel fails", async () => {
    useBilling("dodo");
    const sinks = (["info", "warn", "error"] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => undefined),
    );
    const user = await signInAs("ada@example.com", PRO);
    liveSubscription(SUB_1);
    const db = await getDb();
    const resume = { userId: user.id, id: "r1", data: DATA, createdAt: NOW, updatedAt: NOW };
    await db.insert(resumes).values(resume);
    dodo.failNext(`PATCH /subscriptions/${SUB_1}`, 503);

    const res = await DELETE();
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "billing_unavailable", message: CANCEL_FAILED },
    });
    expect(await db.select().from(users).where(eq(users.id, user.id))).toMatchObject([
      { plan: "pro", planStatus: "active", billingSubscriptionId: SUB_1 },
    ]);
    expect(await db.select().from(resumes).where(eq(resumes.userId, user.id))).toHaveLength(1);
    await expect(getCurrentUser()).resolves.toMatchObject({ id: user.id });

    const output = JSON.stringify(sinks.flatMap((sink) => sink.mock.calls));
    expect(output).toContain("account.delete_blocked");
    expect(output).not.toContain("ada@example.com");
  });

  it("answers 503 and keeps everything in production when there's no Dodo key to cancel with", async () => {
    useBilling("dodo");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DODO_API_KEY", undefined);
    resetEnvForTests();
    const sinks = (["info", "warn", "error"] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => undefined),
    );
    const user = await signInAs("ada@example.com", PRO);
    const db = await getDb();
    await db
      .insert(resumes)
      .values({ userId: user.id, id: "r1", data: DATA, createdAt: NOW, updatedAt: NOW });

    const res = await DELETE();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      ok: false,
      error: {
        code: "billing_unavailable",
        message:
          "We can't cancel your subscription right now, so your account wasn't deleted. Email us and we'll do it.",
      },
    });
    expect(await db.select().from(users).where(eq(users.id, user.id))).toMatchObject([
      { plan: "pro", planStatus: "active", billingSubscriptionId: SUB_1 },
    ]);
    expect(await db.select().from(resumes).where(eq(resumes.userId, user.id))).toHaveLength(1);
    expect(fakeAuth.hasAuthUser(user.id)).toBe(true);
    await expect(getCurrentUser()).resolves.toMatchObject({ id: user.id });
    expect(dodo.calls).toEqual([]);

    const output = JSON.stringify(sinks.flatMap((sink) => sink.mock.calls));
    expect(output).toContain("billing_not_configured");
    expect(output).not.toContain("ada@example.com");
  });
});
