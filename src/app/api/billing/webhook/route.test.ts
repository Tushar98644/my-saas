import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/features/auth/lib/session";
import { insertUserRow, resetDb } from "@/features/auth/lib/test-helpers";
import {
  BILLING_TEST_SIGNING_SECRET,
  DODO_TEST_PRODUCTS,
  DODO_WEBHOOK_TEST_SECRET,
  standardWebhookHeaders,
  subscriptionEvent,
} from "@/features/billing/lib/dodo-webhook-testing";
import { resetEnvForTests } from "@/lib/env";
import { POST as webhook } from "./route";

vi.mock("@/features/auth/lib/session", () => ({ getCurrentUser: vi.fn() }));

const currentUser = vi.mocked(getCurrentUser);

const SECRET = DODO_WEBHOOK_TEST_SECRET;
const OTHER_SECRET = `whsec_${Buffer.from("not-the-configured-endpoint").toString("base64")}`;

function post(
  body: string,
  headers: Headers = standardWebhookHeaders(body, SECRET),
): Promise<Response> {
  headers.set("content-type", "application/json");
  return webhook(
    new Request("https://otto.example/api/billing/webhook", { method: "POST", headers, body }),
  );
}

async function buyer() {
  const id = crypto.randomUUID();
  await insertUserRow({ id, email: `${id}@example.com`, plan: "free", createdAt: 1, updatedAt: 1 });
  // Pretty-printed on purpose: the signature covers these exact bytes, whitespace included.
  const body = JSON.stringify(
    JSON.parse(subscriptionEvent("subscription.active", { metadata: { user_id: id } })),
    null,
    2,
  );
  return { id, body };
}

async function planOf(id: string) {
  const [row] = await (await getDb()).select().from(users).where(eq(users.id, id));
  return row?.plan;
}

beforeEach(async () => {
  vi.stubEnv("DODO_API_KEY", undefined);
  vi.stubEnv("DODO_WEBHOOK_SECRET", SECRET);
  vi.stubEnv("BILLING_SIGNING_SECRET", BILLING_TEST_SIGNING_SECRET);
  vi.stubEnv("DODO_PRO_MONTH_PRODUCT_ID", DODO_TEST_PRODUCTS.proMonth);
  resetEnvForTests();
  currentUser.mockReset();
  await resetDb();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("POST /api/billing/webhook", () => {
  it("verifies the raw body and updates the plan, without a session", async () => {
    const { id, body } = await buyer();
    const res = await post(body);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, message: "applied" });
    expect(await planOf(id)).toBe("pro");
    expect(currentUser).not.toHaveBeenCalled();
  });

  it("rejects a bad signature with 401", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { id, body } = await buyer();
    const res = await post(body, standardWebhookHeaders(body, OTHER_SECRET));

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      ok: false,
      error: { code: "unauthorized", message: "invalid_signature" },
    });
    expect(await planOf(id)).toBe("free");
  });

  it("answers 503 until the webhook secret and the signing secret are set", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { id, body } = await buyer();
    for (const unset of ["DODO_WEBHOOK_SECRET", "BILLING_SIGNING_SECRET"]) {
      vi.stubEnv("DODO_WEBHOOK_SECRET", SECRET);
      vi.stubEnv("BILLING_SIGNING_SECRET", BILLING_TEST_SIGNING_SECRET);
      vi.stubEnv(unset, "");
      resetEnvForTests();
      const res = await post(body);
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({
        ok: false,
        error: { code: "billing_unavailable", message: "not_configured" },
      });
    }
    expect(await planOf(id)).toBe("free");
  });

  it("answers 413 for an oversized body and 500 for an unreadable one, so Dodo retries", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const huge = "x".repeat(300 * 1024);
    const tooLarge = await post(huge);
    expect(tooLarge.status).toBe(413);
    expect(await tooLarge.json()).toMatchObject({ ok: false, error: { code: "too_large" } });

    for (const garbled of [
      "{}",
      "not json",
      subscriptionEvent("subscription.active", { subscription_id: undefined }),
    ]) {
      const res = await post(garbled);
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({
        ok: false,
        error: { code: "server_error", message: "malformed" },
      });
    }
  });
});
