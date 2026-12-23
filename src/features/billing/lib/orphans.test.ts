import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { cancelSubscription, getSubscription, refundPayment, succeededPayments } from "./dodo";
import { DodoSubscriptionSchema, type DodoSubscription } from "./dodo-status";
import { dodoId } from "./dodo-testing";
import { subscriptionPayload } from "./dodo-webhook-testing";
import { BillingError } from "./errors";
import { eventRows } from "./log-testing";
import { isOrphan, refundOrphan, settleOrphan } from "./orphans";

vi.mock("@/features/billing/lib/dodo", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./dodo")>()),
  cancelSubscription: vi.fn(),
  getSubscription: vi.fn(),
  succeededPayments: vi.fn(),
  refundPayment: vi.fn(),
}));

const cancel = vi.mocked(cancelSubscription);
const read = vi.mocked(getSubscription);
const refund = vi.mocked(refundPayment);
const payments = vi.mocked(succeededPayments);

const SUB = dodoId("sub", "orphan");
const PAY = dodoId("pay", "first");
const userId = crypto.randomUUID();

const inDodo = (status: string): DodoSubscription =>
  DodoSubscriptionSchema.parse(
    subscriptionPayload("subscription.updated", { subscription_id: SUB, status }),
  );
const down = () => new BillingError("provider_error", "Dodo is down");
const refused = () =>
  new BillingError("refused", "Dodo refused", { providerStatus: 422, providerCode: "x" });
const keys = async (prefix: string) =>
  (await eventRows()).map((row) => row.id).filter((id) => id.startsWith(prefix));

beforeEach(async () => {
  cancel.mockReset();
  cancel.mockResolvedValue("cancelled");
  read.mockReset();
  refund.mockReset();
  refund.mockResolvedValue("refunded");
  payments.mockReset();
  payments.mockResolvedValue([PAY]);
  for (const level of ["info", "error"] as const) {
    vi.spyOn(console, level).mockImplementation(() => undefined);
  }
  await resetDb();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("settleOrphan", () => {
  it("cancels and refunds only a subscription Dodo says can still charge", async () => {
    const charging = ["active", "past_due", "on_hold", "paused"];
    for (const status of charging) {
      read.mockResolvedValueOnce(inDodo(status));
      expect(await settleOrphan(SUB, userId)).toBe("cancelled");
    }
    expect(cancel).toHaveBeenCalledTimes(charging.length);
    expect(refund).toHaveBeenCalledExactlyOnceWith(PAY);
    expect(await keys("orphan:")).toEqual([`orphan:${SUB}`]);
    expect(await isOrphan(SUB)).toBe(true);
  });

  it("keeps the charges of one that ended or is set to end without it", async () => {
    for (const status of ["cancelled", "expired", "failed", "pending"]) {
      read.mockResolvedValueOnce(inDodo(status));
      expect(await settleOrphan(SUB, userId)).toBe("kept");
    }
    read.mockResolvedValueOnce({ ...inDodo("active"), cancel_at_next_billing_date: true });
    expect(await settleOrphan(SUB, userId)).toBe("kept");
    expect(cancel).not.toHaveBeenCalled();
    expect(payments).not.toHaveBeenCalled();
    expect(await isOrphan(SUB)).toBe(false);
  });

  it("refunds a charge that succeeded after its own cancel, once", async () => {
    read.mockResolvedValueOnce(inDodo("active"));
    expect(await settleOrphan(SUB, userId)).toBe("cancelled");
    const later = dodoId("pay", "later");
    payments.mockResolvedValue([PAY, later]);
    read.mockResolvedValue(inDodo("cancelled"));
    expect(await settleOrphan(SUB, userId)).toBe("rechecked");
    expect(await settleOrphan(SUB, userId)).toBe("rechecked");
    expect(refund.mock.calls).toEqual([[PAY], [later]]);
  });

  it("counts a refused cancel as done once Dodo says the subscription ended meanwhile", async () => {
    cancel.mockRejectedValue(refused());
    for (const status of ["cancelled", "expired", "failed"]) {
      read.mockResolvedValueOnce(inDodo("active")).mockResolvedValueOnce(inDodo(status));
      expect(await settleOrphan(SUB, userId)).toBe("cancelled");
    }
    read.mockResolvedValue(inDodo("active"));
    await expect(settleOrphan(SUB, userId)).rejects.toThrow(BillingError);
  });

  it("throws when Dodo can't be asked or the cancel fails, so the webhook asks for a retry", async () => {
    read.mockRejectedValueOnce(down());
    await expect(settleOrphan(SUB, userId)).rejects.toThrow(BillingError);
    expect(await isOrphan(SUB)).toBe(false);
    read.mockResolvedValueOnce(inDodo("active"));
    cancel.mockRejectedValueOnce(down());
    await expect(settleOrphan(SUB, userId)).rejects.toThrow(BillingError);
    expect(refund).not.toHaveBeenCalled();
  });
});

describe("refundOrphan", () => {
  it("frees a failed refund's claim and logs it, so a later try refunds it", async () => {
    refund.mockRejectedValueOnce(down());
    await refundOrphan(SUB, userId);
    expect(await keys("refund:")).toEqual([]);
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).toContain("billing.orphan_refund_failed");
    expect(logged).toContain(PAY);

    await refundOrphan(SUB, userId);
    await refundOrphan(SUB, userId);
    expect(await keys("refund:")).toEqual([`refund:${PAY}`]);
    expect(refund).toHaveBeenCalledTimes(2);
  });

  it("logs and gives up for now when Dodo can't list the payments, and a payment named later is still refunded", async () => {
    payments.mockRejectedValueOnce(down());
    await refundOrphan(SUB, userId);
    expect(refund).not.toHaveBeenCalled();
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).toContain(
      "billing.orphan_refund_failed",
    );
    await refundOrphan(SUB, null, [PAY]);
    expect(refund).toHaveBeenCalledExactlyOnceWith(PAY);
  });
});
