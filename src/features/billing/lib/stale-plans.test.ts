import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { insertUserRow, resetDb } from "@/features/auth/lib/test-helpers";
import { resetEnvForTests } from "@/lib/env";
import { DAY_MS } from "@/lib/time";
import { getSubscription } from "./dodo";
import { DodoSubscriptionSchema } from "./dodo-status";
import { dodoId } from "./dodo-testing";
import { DODO_TEST_PRODUCTS, dodoTime, subscriptionPayload } from "./dodo-webhook-testing";
import { BillingError } from "./errors";
import { rereadStalePlans } from "./stale-plans";

vi.mock("@/features/billing/lib/dodo", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./dodo")>()),
  getSubscription: vi.fn(),
}));

const read = vi.mocked(getSubscription);
const NOW = Date.UTC(2026, 11, 22, 4);
const run = () => rereadStalePlans({ now: NOW, deadline: Date.now() + 30_000 });

async function subscriber(name: string, periodEndsAt: number): Promise<string> {
  const id = crypto.randomUUID();
  await insertUserRow({
    id,
    email: `${name}@example.com`,
    plan: "pro",
    planInterval: "month",
    planStatus: "active",
    planPeriodStartsAt: periodEndsAt - 30 * DAY_MS,
    planPeriodEndsAt: periodEndsAt,
    billingCustomerId: dodoId("cus", name),
    billingSubscriptionId: dodoId("sub", name),
    createdAt: 1,
    updatedAt: 1,
  });
  return id;
}

const atDodo = (name: string, status: string, periodEndsAt: number) =>
  DodoSubscriptionSchema.parse(
    subscriptionPayload("subscription.updated", {
      subscription_id: dodoId("sub", name),
      customer: { customer_id: dodoId("cus", name) },
      product_id: DODO_TEST_PRODUCTS.proMonth,
      status,
      previous_billing_date: dodoTime(periodEndsAt - 30 * DAY_MS),
      next_billing_date: dodoTime(periodEndsAt),
    }),
  );

const planOf = async (id: string) =>
  (await (await getDb()).select().from(users).where(eq(users.id, id)))[0]!;

describe("rereadStalePlans", () => {
  beforeEach(async () => {
    await resetDb();
    read.mockReset();
    vi.stubEnv("DODO_API_KEY", "test_key");
    resetEnvForTests();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    resetEnvForTests();
  });

  it("ends a plan whose end was never heard of, and leaves one still in its period unread", async () => {
    const ended = await subscriber("ended", NOW - 5 * DAY_MS);
    const current = await subscriber("current", NOW + 5 * DAY_MS);
    const justLate = await subscriber("late", NOW - DAY_MS);
    read.mockResolvedValue(atDodo("ended", "cancelled", NOW - 5 * DAY_MS));
    expect(await run()).toBe(1);
    expect(read.mock.calls).toEqual([[dodoId("sub", "ended")]]);
    expect((await planOf(ended)).plan).toBe("free");
    expect((await planOf(current)).plan).toBe("pro");
    expect((await planOf(justLate)).plan).toBe("pro");
  });

  it("keeps a renewed plan with its new period, and one Dodo can't be asked about as it was", async () => {
    const renewed = await subscriber("renewed", NOW - 3 * DAY_MS);
    const unknown = await subscriber("unknown", NOW - 3 * DAY_MS);
    read.mockImplementation(async (id) => {
      if (id === dodoId("sub", "unknown")) throw new BillingError("unavailable", "Dodo is down");
      return atDodo("renewed", "active", NOW + 27 * DAY_MS);
    });
    expect(await run()).toBe(1);
    expect(await planOf(renewed)).toMatchObject({
      plan: "pro",
      planPeriodEndsAt: NOW + 27 * DAY_MS,
    });
    expect(await planOf(unknown)).toMatchObject({
      plan: "pro",
      planPeriodEndsAt: NOW - 3 * DAY_MS,
    });
  });
});
