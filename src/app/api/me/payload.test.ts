import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { asPlan } from "@/config/plans";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { createUser, resetDb } from "@/features/auth/lib/test-helpers";
import type { SessionUser } from "@/features/auth/lib/types";
import type { BillingMode } from "@/features/billing/lib";
import { mePayload } from "./payload";
import { trialSwitch } from "@/features/billing/lib/intervals";

// These tests cover the $1 trial, which is switched off on the site.
beforeEach(() => {
  trialSwitch.on = true;
});
afterEach(() => {
  trialSwitch.on = false;
});

const mocks = vi.hoisted(() => ({ mode: "dodo" as BillingMode }));

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock("@/features/billing/lib", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/billing/lib")>()),
  billingMode: () => mocks.mode,
}));

const DODO_CUSTOMER = "cus_0NWiGwsPBGrtsd7ZL3DJM";
const DODO_SUBSCRIPTION = "sub_0NWiGwsPBGrtsd7ZL3DJN";
const PADDLE_CUSTOMER = "ctm_01hv8x2a7b9c3d4e5f6g7h8j9k";
const TRIAL_END = Date.UTC(2026, 10, 23);

async function userWith(fields: Partial<typeof users.$inferInsert>): Promise<SessionUser> {
  const user = await createUser("ada@example.com");
  await (await getDb()).update(users).set(fields).where(eq(users.id, user.id));
  return {
    ...user,
    plan: fields.plan ? asPlan(fields.plan) : user.plan,
    trialEndsAt: fields.trialEndsAt ?? null,
  };
}

async function flags(user: SessionUser | null) {
  const { billing } = await mePayload(user);
  return { paymentIssue: billing.paymentIssue, cancelScheduled: billing.cancelScheduled };
}

const NEITHER = { paymentIssue: false, cancelScheduled: false };

beforeEach(async () => {
  await resetDb();
  mocks.mode = "dodo";
});

describe("mePayload billing hold flags", () => {
  it("flags a payment issue for a Dodo customer on hold, who is on Free until the card is fixed", async () => {
    const user = await userWith({
      plan: "free",
      planStatus: "on_hold",
      billingCustomerId: DODO_CUSTOMER,
      billingSubscriptionId: DODO_SUBSCRIPTION,
    });
    expect(await flags(user)).toEqual({ paymentIssue: true, cancelScheduled: false });
  });

  it("flags a scheduled cancel, on a trial or on a paid plan", async () => {
    const trial = await userWith({
      plan: "pro",
      planInterval: "month",
      planStatus: "scheduled_cancel",
      trialEndsAt: TRIAL_END,
      billingCustomerId: DODO_CUSTOMER,
      billingSubscriptionId: DODO_SUBSCRIPTION,
    });
    expect(await flags(trial)).toEqual({ paymentIssue: false, cancelScheduled: true });

    await resetDb();
    const paid = await userWith({
      plan: "pro",
      planInterval: "month",
      planStatus: "scheduled_cancel",
      billingCustomerId: DODO_CUSTOMER,
    });
    expect(await flags(paid)).toEqual({ paymentIssue: false, cancelScheduled: true });
  });

  it("leaves both off for a live plan, a plain Free user and a signed-out visitor", async () => {
    expect(await flags(null)).toEqual(NEITHER);
    expect(await flags(await userWith({ plan: "free" }))).toEqual(NEITHER);

    await resetDb();
    const active = await userWith({
      plan: "max",
      planInterval: "month",
      planStatus: "active",
      billingCustomerId: DODO_CUSTOMER,
    });
    expect(await flags(active)).toEqual(NEITHER);
  });

  it("leaves both off without a Dodo customer, since Manage billing can't open for them", async () => {
    const onHold = await userWith({
      plan: "free",
      planStatus: "on_hold",
      billingCustomerId: PADDLE_CUSTOMER,
    });
    expect(await flags(onHold)).toEqual(NEITHER);

    await resetDb();
    const ending = await userWith({ plan: "pro", planStatus: "scheduled_cancel" });
    expect(await flags(ending)).toEqual(NEITHER);
  });

  it("leaves both off in test mode and with billing switched off", async () => {
    const user = await userWith({
      plan: "free",
      planStatus: "on_hold",
      billingCustomerId: DODO_CUSTOMER,
    });
    mocks.mode = "mock";
    expect(await flags(user)).toEqual(NEITHER);
    mocks.mode = "disabled";
    expect(await flags(user)).toEqual(NEITHER);
  });
});

describe("mePayload with the session's billing fields", () => {
  it("answers as a fresh read would, without reading the users row again", async () => {
    const held = {
      planStatus: "on_hold",
      billingCustomerId: DODO_CUSTOMER,
      billingSubscriptionId: DODO_SUBSCRIPTION,
    };
    const user = await userWith({ plan: "free", ...held });
    const read = await mePayload(user);
    const select = vi.spyOn(await getDb(), "select");
    expect(await mePayload(user, held)).toEqual(read);
    // Only the allowance counts: an account with a billing status can't start a trial.
    expect(select).toHaveBeenCalledTimes(1);
    select.mockRestore();

    await resetDb();
    const plain = await userWith({ plan: "free" });
    const none = { planStatus: null, billingCustomerId: null, billingSubscriptionId: null };
    const fresh = await mePayload(plain);
    const again = vi.spyOn(await getDb(), "select");
    expect(await mePayload(plain, none)).toEqual(fresh);
    // The allowance counts and the one-trial-per-email check.
    expect(again).toHaveBeenCalledTimes(2);
  });
});
