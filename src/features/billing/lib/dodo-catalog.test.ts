import { describe, expect, it } from "vitest";
import {
  PRODUCT_SLOTS,
  productProblems,
  productSpec,
  slotTagged,
  type DodoProduct,
  type ProductSlot,
} from "./dodo-catalog";

// A product as Dodo returns it after scripts/billing/dodo-setup.ts made it.
function product(slot: ProductSlot, price: Partial<DodoProduct["price"]> = {}): DodoProduct {
  const spec = productSpec(slot);
  return {
    ...spec,
    product_id: "pdt_TestCatalog000000001",
    addons: [],
    pricing_mode: null,
    price: { ...spec.price, discount: null, pay_what_you_want: null, trial_amount: null, ...price },
  };
}

describe("the products Pro is sold with", () => {
  it.each(PRODUCT_SLOTS)("$label is right as the setup script makes it", (slot) => {
    expect(productProblems(slot, product(slot))).toEqual([]);
  });

  it.each(PRODUCT_SLOTS)("$label may have no trial days and no trial charge", (slot) => {
    expect(productProblems(slot, product(slot, { trial_period_days: 7 }))).toEqual([
      "it has a 7-day trial: remove it",
    ]);
    expect(productProblems(slot, product(slot, { trial_amount: 100 }))).toEqual([
      expect.stringContaining("trial charge"),
    ]);
  });

  it("are never the old trial product, which has the month's tags", () => {
    const month = PRODUCT_SLOTS.find((slot) => slot.interval === "month")!;
    const { metadata } = productSpec(month);
    expect(slotTagged(metadata, month)).toBe(true);
    expect(slotTagged({ ...metadata, otto_trial: "false" }, month)).toBe(true);
    expect(slotTagged({ ...metadata, otto_trial: "true" }, month)).toBe(false);
  });
});
