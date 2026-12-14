import { describe, expect, it } from "vitest";
import { usFederalIncomeTax, usTakeHome } from "./us-tax";

describe("US take-home pay, tax year 2026, single filer", () => {
  it("takes nothing in income tax up to the $16,100 standard deduction", () => {
    expect(usFederalIncomeTax(0)).toBe(0);
    expect(usFederalIncomeTax(16_100)).toBe(0);
    expect(usFederalIncomeTax(17_100)).toBeCloseTo(100, 6);
  });

  it("matches the tax Rev. Proc. 2025-32 Table 3 gives at the top of each bracket", () => {
    // Taxable income at each threshold, plus the $16,100 deduction, and the table's tax there.
    const table: [number, number][] = [
      [12_400, 1_240],
      [50_400, 5_800],
      [105_700, 17_966],
      [201_775, 41_024],
      [256_225, 58_448],
      [640_600, 192_979.25],
    ];
    for (const [taxable, tax] of table) {
      expect(usFederalIncomeTax(taxable + 16_100), String(taxable)).toBeCloseTo(tax, 6);
    }
    // 37% above $640,600.
    expect(usFederalIncomeTax(640_600 + 16_100 + 1_000)).toBeCloseTo(192_979.25 + 370, 6);
  });

  it("works out $25 an hour ($52,000 a year)", () => {
    const pay = usTakeHome(52_000);
    expect(pay.incomeTax).toBeCloseTo(4_060, 6);
    expect(pay.socialSecurity).toBeCloseTo(3_224, 6);
    expect(pay.medicare).toBeCloseTo(754, 6);
    expect(pay.takeHome).toBeCloseTo(43_962, 6);
    expect(pay.month).toBeCloseTo(3_663.5, 6);
    expect(pay.biweek).toBeCloseTo(1_690.85, 2);
  });

  it("stops Social Security at the $184,500 wage base and adds 0.9% Medicare over $200,000", () => {
    expect(usTakeHome(184_500).socialSecurity).toBeCloseTo(11_439, 6);
    expect(usTakeHome(250_000).socialSecurity).toBeCloseTo(11_439, 6);
    expect(usTakeHome(200_000).medicare).toBeCloseTo(2_900, 6);
    const top = usTakeHome(500_000);
    expect(top.medicare).toBeCloseTo(7_250 + 2_700, 6);
    expect(top.incomeTax).toBeCloseTo(138_134.25, 6);
    expect(top.takeHome).toBeCloseTo(340_476.75, 6);
  });
});
