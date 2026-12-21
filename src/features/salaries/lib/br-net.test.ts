import { describe, expect, it } from "vitest";
import { brNet2026, cents, inss2026, irrf2026, irrfReduction2026, irrfTable2026 } from "./br-net";

describe("Brazil's 2026 INSS", () => {
  it("charges each band its own rate", () => {
    // 7,5% of the minimum wage alone.
    expect(inss2026(1_621)).toBe(121.58);
    // 7,5% of 1.621 + 9% of 1.281,84 + 12% of 97,16.
    expect(inss2026(3_000)).toBe(248.6);
    expect(inss2026(6_000)).toBe(641.51);
  });

  it("stops at the ceiling: R$ 988,09 on R$ 8.475,55 or more", () => {
    expect(inss2026(8_475.55)).toBe(988.09);
    expect(inss2026(20_000)).toBe(988.09);
  });
});

describe("Brazil's 2026 IRRF", () => {
  it("follows the monthly table", () => {
    expect(irrfTable2026(2_428.8)).toBe(0);
    expect(irrfTable2026(3_392.8)).toBe(114.76);
    expect(irrfTable2026(7_000)).toBe(1_016.27);
  });

  it("matches the Receita Federal's worked examples of Lei 15.270/2025", () => {
    // gov.br/receitafederal/.../exemplos-de-aplicacao-da-lei-15-270-2025, with the INSS each example states.
    expect(irrf2026(4_000, 373.41)).toMatchObject({
      deduction: "simplified",
      base: 3_392.8,
      table: 114.76,
      reduction: 114.76,
      tax: 0,
    });
    expect(irrf2026(5_000, 509.6)).toMatchObject({ base: 4_392.8, table: 312.89, tax: 0 });
    expect(irrf2026(6_000, 649.6)).toMatchObject({
      deduction: "legal",
      base: 5_350.4,
      table: 562.63,
      reduction: 179.75,
      tax: 382.88,
    });
    // The reduction reads the salary (R$ 7.607,20), not the base: none above R$ 7.350.
    expect(irrf2026(7_607.2, 0)).toMatchObject({ base: 7_000, table: 1_016.27, tax: 1_016.27 });
  });

  it("phases the reduction out between R$ 5.000 and R$ 7.350", () => {
    expect(irrfReduction2026(5_000)).toBe(312.89);
    expect(irrfReduction2026(6_000)).toBe(179.75);
    expect(irrfReduction2026(7_350)).toBe(0);
    expect(irrfReduction2026(7_350.01)).toBe(0);
  });

  it("takes R$ 189,59 off the base for each dependent", () => {
    const none = irrf2026(10_000, 988.09);
    const two = irrf2026(10_000, 988.09, 2);
    expect(two.base).toBe(cents(none.base - 2 * 189.59));
    // 27,5% of R$ 379,18, give or take the cent each tax is rounded to.
    expect(none.tax - two.tax).toBeCloseTo(2 * 189.59 * 0.275, 1);
  });
});

describe("Brazil's 2026 salário líquido", () => {
  it("is R$ 2.751,40 on R$ 3.000 with no dependents", () => {
    const pay = brNet2026({ gross: 3_000 });
    expect(pay.inss).toBe(248.6);
    expect(pay.irrf.tax).toBe(0);
    expect(pay.net).toBe(2_751.4);
  });

  it("pays no income tax up to R$ 5.000 and some above it", () => {
    expect(brNet2026({ gross: 5_000 }).irrf.tax).toBe(0);
    // 6.000 − 641,51 INSS = 5.358,49; table 564,85; less the reduction 179,75.
    const six = brNet2026({ gross: 6_000 });
    expect(six.irrf).toMatchObject({
      base: 5_358.49,
      table: 564.85,
      reduction: 179.75,
      tax: 385.1,
    });
    expect(six.net).toBe(4_973.39);
  });

  it("subtracts the other deductions from the net alone", () => {
    const pay = brNet2026({ gross: 3_000, other: 180 });
    expect(pay.irrf.tax).toBe(0);
    expect(pay.net).toBe(2_571.4);
  });
});
