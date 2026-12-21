import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import { insertUserRow, resetDb } from "@/features/auth/lib/test-helpers";
import { signBillingId } from "@/features/billing/lib/billing-sign";
import { dodoId, installFakeDodo, type FakeDodo } from "@/features/billing/lib/dodo-testing";
import { resetEnvForTests } from "@/lib/env";
import { rateLimit } from "@/lib/limits/rate-limit";
import { toSessionUser } from "@/features/auth/lib/users";
import { POST as checkout } from "./checkout/route";
import { POST as portal } from "./portal/route";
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

const currentUser = vi.mocked(getCurrentUser);
const limiter = vi.mocked(rateLimit);

const APP_URL = "https://otto.example";
const SIGNING_SECRET = "billing_signing_secret_for_route_tests";
const PRO_MONTH = dodoId("pdt", "promonth");
const PRO_TRIAL = dodoId("pdt", "protrial");
const PRO_3MONTH = dodoId("pdt", "pro3month");
const SUB_1 = dodoId("sub", 1);
const CUS_1 = dodoId("cus", 1);

const DODO_UNSET = {
  DODO_API_KEY: undefined,
  DODO_WEBHOOK_SECRET: undefined,
  DODO_ENVIRONMENT: undefined,
  BILLING_SIGNING_SECRET: undefined,
  DODO_PRO_MONTH_PRODUCT_ID: undefined,
  DODO_PRO_3MONTH_PRODUCT_ID: undefined,
  DODO_PRO_WEEK_PRODUCT_ID: undefined,
  DODO_PRO_TRIAL_PRODUCT_ID: undefined,
};
const DODO = {
  DODO_API_KEY: "dodo_test_apikey_for_route_tests",
  DODO_WEBHOOK_SECRET: `whsec_${Buffer.from("otto-route-test-webhook-key").toString("base64")}`,
  BILLING_SIGNING_SECRET: SIGNING_SECRET,
  DODO_PRO_MONTH_PRODUCT_ID: PRO_MONTH,
  DODO_PRO_TRIAL_PRODUCT_ID: PRO_TRIAL,
  DODO_PRO_3MONTH_PRODUCT_ID: PRO_3MONTH,
};

const hosted = (n: number) =>
  `https://test.checkout.dodopayments.com/session/cks_${String(n).padStart(21, "0")}`;
const portalLink = (customer: string) => `https://customer-portal.dodo.test/${customer}`;

type UserRow = typeof users.$inferSelect;

let sequence = 0;

function useEnv(values: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  resetEnvForTests();
}

async function signIn(overrides: Partial<typeof users.$inferInsert> = {}): Promise<SessionUser> {
  sequence += 1;
  const row = {
    id: crypto.randomUUID(),
    email: `person${sequence}@example.com`,
    plan: "free" as const,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
  await insertUserRow(row);
  const user: SessionUser = toSessionUser((await reload(row.id))!);
  currentUser.mockResolvedValue(user);
  return user;
}

function checkoutRequest(body?: unknown): Request {
  return new Request(`${APP_URL}/api/billing/checkout`, {
    method: "POST",
    ...(body === undefined
      ? {}
      : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  });
}

async function reload(id: string): Promise<UserRow | undefined> {
  const db = await getDb();
  const [row] = await db.select().from(users).where(eq(users.id, id));
  return row;
}

beforeEach(async () => {
  useEnv({ NEXT_PUBLIC_APP_URL: APP_URL, ...DODO_UNSET });
  currentUser.mockReset();
  currentUser.mockResolvedValue(null);
  limiter.mockReset();
  limiter.mockResolvedValue({ allowed: true, remaining: 19, retryAfterMs: 0 });
  await resetDb();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("POST /api/billing/checkout", () => {
  it("returns where to send the browser: a new account starts on the Pro trial", async () => {
    const user = await signIn();
    const res = await checkout(checkoutRequest());

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      url: "/account?checkout=success&plan=pro&trial=1",
    });
    expect(limiter).toHaveBeenCalledWith(`billing:user:${user.id}`, 20, 60 * 60 * 1000);
    expect(await reload(user.id)).toMatchObject({ plan: "pro", planStatus: "mock_trialing" });
  });

  it("tells a Pro user they're already subscribed", async () => {
    await signIn({ plan: "pro", planStatus: "mock_active" });
    const res = await checkout(checkoutRequest());

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "bad_request", message: "You're already on that plan." },
    });
  });

  it("limits how often one user can ask for links", async () => {
    await signIn();
    limiter.mockResolvedValue({ allowed: false, remaining: 0, retryAfterMs: 120_000 });
    const res = await checkout(checkoutRequest());

    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("120");
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "rate_limited", message: "Too many tries. Try again in 2 minutes." },
    });
  });

  it("in mock checkout, carries the page the upgrade started on back to Account", async () => {
    await signIn();
    const res = await checkout(checkoutRequest({ next: "/studio?step=tailor" }));
    expect(await res.json()).toEqual({
      ok: true,
      url: "/account?checkout=success&plan=pro&trial=1&next=%2Fstudio%3Fstep%3Dtailor",
    });
  });

  it("refuses the plans no longer sold", async () => {
    await signIn();
    for (const body of [{ plan: "max" }, { interval: "year" }]) {
      const res = await checkout(checkoutRequest(body));
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ ok: false, error: { code: "bad_request" } });
    }
  });

  it("refuses an interval it doesn't know", async () => {
    await signIn();
    const res = await checkout(checkoutRequest({ interval: "fortnight" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ ok: false, error: { code: "bad_request" } });
  });

  it("drops a next that isn't a page on this site, and still sells the plan", async () => {
    for (const next of ["https://evil.example", "//evil.example", "/account", "/\t/evil", ""]) {
      await resetDb();
      await signIn();
      const res = await checkout(checkoutRequest({ next }));
      expect(res.status, next).toBe(200);
      expect(await res.json(), next).toEqual({
        ok: true,
        url: "/account?checkout=success&plan=pro&trial=1",
      });
    }
  });

  it("refuses a next that isn't text or is far too long", async () => {
    await signIn();
    for (const next of [42, `/${"a".repeat(600)}`]) {
      const res = await checkout(checkoutRequest({ next }));
      expect(res.status).toBe(400);
    }
  });
});

describe("POST /api/billing/checkout with Dodo", () => {
  let dodo: FakeDodo;

  beforeEach(() => {
    useEnv(DODO);
    dodo = installFakeDodo();
  });

  it("returns Dodo's hosted checkout for a new account, on the trial", async () => {
    const user = await signIn();
    const res = await checkout(checkoutRequest());

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, url: hosted(1) });
    expect(dodo.callsTo("POST /checkouts")).toHaveLength(1);
    expect(dodo.callsTo("POST /checkouts")[0]?.body).toEqual({
      product_cart: [{ product_id: PRO_TRIAL, quantity: 1 }],
      billing_currency: "USD",
      customer: { email: user.email },
      metadata: {
        user_id: user.id,
        user_sig: signBillingId(user.id, SIGNING_SECRET),
        plan: "pro",
        interval: "month",
        trial: "true",
      },
      return_url: `${APP_URL}/api/billing/return?plan=pro&trial=1`,
      cancel_url: `${APP_URL}/account?checkout=cancelled`,
      feature_flags: {
        allow_customer_editing_email: false,
        allow_discount_code: false,
        redirect_immediately: true,
      },
      customization: { theme: "light" },
    });
    expect(limiter).toHaveBeenCalledWith(`billing:user:${user.id}`, 20, 60 * 60 * 1000);
    expect((await reload(user.id))?.plan).toBe("free");
  });

  it("puts the page the upgrade started on in Dodo's return link", async () => {
    await signIn();
    await checkout(checkoutRequest({ next: "/dashboard/jobs" }));
    expect(dodo.callsTo("POST /checkouts")[0]?.body).toMatchObject({
      return_url: `${APP_URL}/api/billing/return?plan=pro&trial=1&next=%2Fdashboard%2Fjobs`,
      cancel_url: `${APP_URL}/account?checkout=cancelled`,
    });
  });

  it("answers 503 when Dodo can't be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await signIn();
    dodo.failNext("POST /checkouts", 502);
    const res = await checkout(checkoutRequest());
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      ok: false,
      error: {
        code: "billing_unavailable",
        message: "We couldn't reach our payment provider. Please try again in a minute.",
      },
    });
    expect(dodo.callsTo("POST /checkouts")).toHaveLength(1);
  });
});

describe("POST /api/billing/portal", () => {
  it("says when there's nothing to manage", async () => {
    await signIn();
    const res = await portal();

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "bad_request", message: "You don't have a subscription to manage yet." },
    });
  });
});

describe("POST /api/billing/portal with Dodo", () => {
  let dodo: FakeDodo;

  beforeEach(() => {
    useEnv(DODO);
    dodo = installFakeDodo();
  });

  const subscriber = () =>
    signIn({
      plan: "pro",
      planStatus: "active",
      billingCustomerId: CUS_1,
      billingSubscriptionId: SUB_1,
    });

  it("returns a fresh Dodo portal link for the stored customer, within the link limit", async () => {
    const user = await subscriber();
    const res = await portal();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, url: portalLink(CUS_1) });
    const [session, ...rest] = dodo.callsTo(`POST /customers/${CUS_1}/customer-portal/session`);
    expect(rest).toEqual([]);
    expect(Object.fromEntries(session!.query)).toEqual({
      return_url: `${APP_URL}/account`,
      send_email: "false",
    });
    expect(limiter).toHaveBeenCalledWith(`billing:user:${user.id}`, 20, 60 * 60 * 1000);
  });
});
