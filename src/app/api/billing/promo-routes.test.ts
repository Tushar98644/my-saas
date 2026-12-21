import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { captureServerEvent } from "@/lib/analytics/server";
import { getCurrentUser } from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import { insertUserRow, resetDb } from "@/features/auth/lib/test-helpers";
import { dodoId, installFakeDodo, type FakeDodo } from "@/features/billing/lib/dodo-testing";
import { resetPromoCacheForTests } from "@/features/billing/lib/promo";
import { PROMO_COOKIE } from "@/features/billing/lib/promo-code";
import { resetEnvForTests } from "@/lib/env";
import { rateLimit } from "@/lib/limits/rate-limit";
import { toSessionUser } from "@/features/auth/lib/users";
import { POST as checkout } from "./checkout/route";
import { GET as promoRoute } from "./promo/route";
import { trialSwitch } from "@/features/billing/lib/intervals";

// These tests cover the $1 trial, which is switched off on the site.
beforeEach(() => {
  trialSwitch.on = true;
});
afterEach(() => {
  trialSwitch.on = false;
});

vi.mock("@/features/auth/lib/session", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/limits/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/limits/rate-limit")>()),
  rateLimit: vi.fn(),
}));
vi.mock("@/lib/analytics/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analytics/server")>()),
  captureServerEvent: vi.fn(),
}));

const currentUser = vi.mocked(getCurrentUser);
const limiter = vi.mocked(rateLimit);
const captured = vi.mocked(captureServerEvent);

const APP_URL = "https://otto.example";
const PRO_MONTH = dodoId("pdt", "promonth");
const PRO_TRIAL = dodoId("pdt", "protrial");
const PRO_3MONTH = dodoId("pdt", "pro3month");

const DODO = {
  NEXT_PUBLIC_APP_URL: APP_URL,
  DODO_API_KEY: "dodo_test_apikey_for_promo_route_tests",
  DODO_ENVIRONMENT: undefined,
  DODO_WEBHOOK_SECRET: `whsec_${Buffer.from("otto-promo-route-webhook-key").toString("base64")}`,
  BILLING_SIGNING_SECRET: "billing_signing_secret_for_promo_route_tests",
  DODO_PRO_MONTH_PRODUCT_ID: PRO_MONTH,
  DODO_PRO_3MONTH_PRODUCT_ID: PRO_3MONTH,
  DODO_PRO_TRIAL_PRODUCT_ID: PRO_TRIAL,
};

let dodo: FakeDodo;
let sequence = 0;

function useEnv(values: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  resetEnvForTests();
}

async function signIn(overrides: Partial<typeof users.$inferInsert> = {}): Promise<SessionUser> {
  sequence += 1;
  const row = {
    id: crypto.randomUUID(),
    email: `promo${sequence}@example.com`,
    plan: "free" as const,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
  await insertUserRow(row);
  const db = await getDb();
  const [stored] = await db.select().from(users).where(eq(users.id, row.id));
  const user = toSessionUser(stored!);
  currentUser.mockResolvedValue(user);
  return user;
}

function checkoutRequest(cookie: string | null, body?: unknown): Request {
  const headers = new Headers();
  if (cookie) headers.set("cookie", cookie);
  if (body !== undefined) headers.set("content-type", "application/json");
  return new Request(`${APP_URL}/api/billing/checkout`, {
    method: "POST",
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

const sent = (index = 0) => dodo.checkouts[index]?.body as Record<string, unknown>;
const promoEvents = () => captured.mock.calls.filter(([, event]) => event === "promo_applied");

beforeEach(async () => {
  useEnv(DODO);
  dodo = installFakeDodo();
  resetPromoCacheForTests();
  currentUser.mockReset();
  limiter.mockReset();
  limiter.mockResolvedValue({ allowed: true, remaining: 19, retryAfterMs: 0 });
  captured.mockReset();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  await resetDb();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("POST /api/billing/checkout with a launch code", () => {
  it("puts a code Dodo accepts on the trial checkout, in the metadata, and tells PostHog", async () => {
    dodo.discounts.push({ code: "PRODUCTHUNT", amount: 5000, subscription_cycles: 3 });
    const user = await signIn();
    const res = await checkout(checkoutRequest(`otto_did=d; ${PROMO_COOKIE}=PRODUCTHUNT`));

    expect(res.status).toBe(200);
    expect(sent().product_cart).toEqual([{ product_id: PRO_TRIAL, quantity: 1 }]);
    expect(sent().discount_codes).toEqual(["PRODUCTHUNT"]);
    expect(sent().metadata).toMatchObject({ promo: "PRODUCTHUNT", trial: "true" });
    expect(sent().feature_flags).toMatchObject({ allow_discount_code: false });
    expect(promoEvents()).toEqual([
      [
        user.id,
        "promo_applied",
        { code: "PRODUCTHUNT", plan: "pro", interval: "month", trial: true },
      ],
    ]);
  });

  it("opens the plain checkout for a code Dodo doesn't know or says is used up", async () => {
    dodo.discounts.push({ code: "GONE", amount: 5000, usage_limit: 10, times_used: 10 });
    await signIn();
    await checkout(checkoutRequest(`${PROMO_COOKIE}=NOPE`));
    await checkout(checkoutRequest(`${PROMO_COOKIE}=GONE`));
    for (const index of [0, 1]) {
      expect(sent(index)).not.toHaveProperty("discount_codes");
      expect(sent(index).metadata).not.toHaveProperty("promo");
    }
    expect(promoEvents()).toEqual([]);
  });

  it("asks Dodo nothing about codes without a promo cookie", async () => {
    await signIn();
    await checkout(checkoutRequest("otto_did=d"));
    expect(dodo.callsTo("GET /discounts")).toEqual([]);
    expect(sent()).not.toHaveProperty("discount_codes");
  });

  it("opens the same checkout without the code when Dodo refuses it", async () => {
    dodo.discounts.push({ code: "HALF", amount: 5000 });
    dodo.failNext("POST /checkouts", 422, 1, "TOTAL_PAYMENT_AMOUNT_BELOW_MINIMUM_AMOUNT");
    await signIn();
    const res = await checkout(checkoutRequest(`${PROMO_COOKIE}=HALF`));

    expect(res.status).toBe(200);
    const posts = dodo.callsTo("POST /checkouts");
    expect(posts).toHaveLength(2);
    expect(posts[0]?.body).toMatchObject({ discount_codes: ["HALF"] });
    expect(posts[1]?.body).not.toHaveProperty("discount_codes");
    expect(promoEvents()).toEqual([]);
  });
});

describe("GET /api/billing/promo", () => {
  const ask = (code?: string) =>
    promoRoute(
      new Request(`${APP_URL}/api/billing/promo${code === undefined ? "" : `?code=${code}`}`, {
        headers: { "x-forwarded-for": "203.0.113.7" },
      }),
    );

  it("describes a live code from Dodo's answer, cached for 5 minutes", async () => {
    dodo.discounts.push({
      code: "PRODUCTHUNT",
      amount: 5000,
      subscription_cycles: 3,
      expires_at: "2099-12-12T23:59:00.000Z",
      restricted_to: [PRO_MONTH, PRO_TRIAL],
    });
    const res = await ask("producthunt");

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("public, max-age=300, s-maxage=300");
    expect(await res.json()).toEqual({
      ok: true,
      promo: {
        code: "PRODUCTHUNT",
        off: { kind: "percent", percent: 50, capCents: null },
        cycles: 3,
        interval: "month",
        // The 3-month product is on sale too, so the code names the length it covers.
        plans: [{ plan: "pro", interval: "month" }],
        trial: null,
        expiresAt: "2099-12-12T23:59:00.000Z",
        customers: "any",
      },
    });
    expect(limiter).toHaveBeenCalledWith("promo:ip:203.0.113.7", 60, 60 * 60 * 1000);
  });

  it("answers no promo, with no error, for a missing, bad, unknown or expired code", async () => {
    dodo.discounts.push({ code: "OLD", amount: 5000, expires_at: "2020-01-01T00:00:00.000Z" });
    for (const code of [undefined, "bad-code", "NOPE", "OLD"]) {
      const res = await ask(code);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true, promo: null });
    }
    expect(dodo.callsTo("GET /discounts/code/")).toHaveLength(2);
  });

  it("answers no promo while billing isn't on Dodo", async () => {
    useEnv({ DODO_API_KEY: undefined });
    dodo.discounts.push({ code: "LAUNCH", amount: 5000 });
    expect(await (await ask("LAUNCH")).json()).toEqual({ ok: true, promo: null });
    expect(dodo.calls).toEqual([]);
  });

  it("stops one address after its hourly lookups", async () => {
    limiter.mockResolvedValue({ allowed: false, remaining: 0, retryAfterMs: 60_000 });
    const res = await ask("LAUNCH");
    expect(res.status).toBe(429);
    expect(res.headers.get("cache-control")).toBeNull();
    expect(dodo.calls).toEqual([]);
  });
});
