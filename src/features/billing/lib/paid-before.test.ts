import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { createUser, resetDb, setPlan } from "@/features/auth/lib/test-helpers";
import { emailFingerprint, neverPaid, recordPaid } from "./paid-before";
import { paidRows } from "./log-testing";

const NO_BILLING = { planStatus: null, billingSubscriptionId: null, billingCustomerId: null };

beforeEach(async () => {
  await resetDb();
});

describe("neverPaid", () => {
  it("is true once per person: not after a payment under the email, any billing history, or on a paid plan", async () => {
    const fresh = await createUser("fresh@example.com");
    expect(await neverPaid(fresh)).toBe(true);
    expect(await neverPaid(fresh, { ...NO_BILLING, planStatus: "canceled" })).toBe(false);
    expect(await neverPaid(await setPlan(fresh, "pro"))).toBe(false);

    const back = await createUser("back@example.com");
    await recordPaid(await getDb(), " Back@Example.com ");
    expect(await neverPaid(back)).toBe(false);
  });

  it("uses the record the session already read", async () => {
    const user = await createUser("known@example.com");
    expect(await neverPaid(user, { ...NO_BILLING, paid: [] })).toBe(true);
    expect(await neverPaid(user, { ...NO_BILLING, paid: [{}] })).toBe(false);
  });

  it("keeps one fingerprint for each person, never the email", async () => {
    const db = await getDb();
    await recordPaid(db, "ada@example.com", 1);
    await recordPaid(db, "ADA@example.com", 2);
    const emailHash = emailFingerprint("ada@example.com");
    expect(emailHash).toMatch(/^[0-9a-f]{64}$/);
    expect(await paidRows()).toEqual([{ emailHash, createdAt: 1 }]);
  });
});
