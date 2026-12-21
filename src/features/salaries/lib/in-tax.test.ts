import { describe, expect, it } from "vitest";
import {
  IN_LPAS,
  IN_MAX_CTC,
  inHand,
  LAKH,
  lpaBySlug,
  lpaSlug,
  nearbyLpas,
  regimeTax,
  rupees,
} from "./in-tax";

describe("India's income tax, tax year 2026-27", () => {
  it("charges the new regime's slabs with 4% cess (Income-tax Act, 2025, s. 202(1))", () => {
    // 20,000 + 40,000 + 60,000 on ₹16 lakh, past the rebate.
    expect(regimeTax(1_600_000, "new")).toMatchObject({ slabTax: 120_000, rebate: 0 });
    expect(regimeTax(1_600_000, "new").tax).toBeCloseTo(124_800, 6);
    // + 80,000 + 1,00,000 to ₹24 lakh, then 30%.
    expect(regimeTax(2_400_000, "new").tax).toBeCloseTo(312_000, 6);
    expect(regimeTax(2_500_000, "new").tax).toBeCloseTo(343_200, 6);
  });

  it("takes the whole tax away up to ₹12 lakh and gives marginal relief just above (s. 156(2))", () => {
    expect(regimeTax(1_200_000, "new")).toMatchObject({ slabTax: 60_000, rebate: 60_000, tax: 0 });
    // The tax department's example: ₹12.10 lakh owes ₹61,500 on the slabs, cut to the ₹10,000 above ₹12 lakh.
    const above = regimeTax(1_210_000, "new");
    expect(above.slabTax).toBeCloseTo(61_500, 6);
    expect(above.rebate).toBeCloseTo(51_500, 6);
    expect(above.tax).toBeCloseTo(10_400, 6);
    // Relief ends where the slab tax no longer exceeds the income above ₹12 lakh (about ₹12,70,588).
    expect(regimeTax(1_270_000, "new").tax).toBeCloseTo(70_000 * 1.04, 6);
    expect(regimeTax(1_280_000, "new").rebate).toBe(0);
  });

  it("charges the old regime's slabs with its ₹12,500 rebate up to ₹5 lakh (s. 156(1), Finance Bill 2026)", () => {
    expect(regimeTax(500_000, "old")).toMatchObject({ slabTax: 12_500, rebate: 12_500, tax: 0 });
    expect(regimeTax(500_100, "old").tax).toBeCloseTo(12_520 * 1.04, 6);
    // 12,500 + 1,00,000 + 30% of 75,500.
    expect(regimeTax(1_075_500, "old").tax).toBeCloseTo(135_150 * 1.04, 6);
  });
});

describe("in-hand salary from a CTC", () => {
  it("works out 12 LPA: EPF on the ₹25,000 ceiling, ₹2,500 professional tax, no tax in the new regime", () => {
    const pay = inHand(12 * LAKH);
    expect(pay).toMatchObject({
      basic: 600_000,
      employerPf: 36_000,
      employeePf: 36_000,
      gross: 1_164_000,
      professionalTax: 2_500,
    });
    expect(pay.newRegime).toMatchObject({ taxable: 1_089_000, tax: 0 });
    expect(pay.year).toBe(1_125_500);
    expect(rupees(pay.month)).toBe("₹93,792");
    // Old regime: 11,64,000 - 50,000 - 2,500 - 36,000 = 10,75,500 taxable.
    expect(pay.oldRegime.taxable).toBe(1_075_500);
    expect(rupees(pay.oldMonth)).toBe("₹82,079");
  });

  it("takes EPF on the full basic when asked: 12% of ₹50,000 a month for 12 LPA", () => {
    const pay = inHand(12 * LAKH, { pf: "basic" });
    expect(pay.employeePf).toBe(72_000);
    expect(pay.gross).toBe(1_128_000);
    expect(rupees(pay.month)).toBe("₹87,792");
  });

  it("keeps EPF on basic below the ceiling, and taxes 15 LPA past the rebate", () => {
    // 3 LPA: basic ₹12,500 a month, under the ceiling.
    expect(inHand(3 * LAKH).employeePf).toBe(18_000);
    const pay = inHand(15 * LAKH);
    // 14,64,000 - 75,000 = 13,89,000: 60,000 + 15% of 1,89,000 = 88,350, plus cess.
    expect(pay.newRegime.tax).toBeCloseTo(91_884, 6);
    expect(rupees(pay.month)).toBe("₹1,11,135");
  });

  it("refuses a CTC above ₹50 lakh, where a surcharge may start", () => {
    expect(() => inHand(IN_MAX_CTC)).not.toThrow();
    expect(() => inHand(IN_MAX_CTC + 1)).toThrow(RangeError);
    expect(() => inHand(0)).toThrow(RangeError);
    expect(inHand(IN_MAX_CTC).newRegime.taxable).toBeLessThan(5_000_000);
  });

  it("writes rupees in lakh grouping", () => {
    expect(rupees(1_00_000)).toBe("₹1,00,000");
    expect(rupees(12_34_567.4)).toBe("₹12,34,567");
  });

  it("names one page per amount, 3 to 50 LPA", () => {
    expect(IN_LPAS).toHaveLength(34);
    expect(lpaSlug(3.5)).toBe("3-5-lpa-in-hand-salary");
    expect(lpaBySlug("12-lpa-in-hand-salary")).toBe(12);
    expect(lpaBySlug("12-5-lpa-in-hand-salary")).toBeUndefined();
    expect(nearbyLpas(3)).toEqual([3.5, 4, 4.5]);
    expect(nearbyLpas(50)).toEqual([35, 40, 45]);
  });
});
