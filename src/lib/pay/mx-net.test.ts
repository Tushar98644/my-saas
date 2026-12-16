import { describe, expect, it } from "vitest";
import {
  imss2026,
  ISR_2026,
  isrTable2026,
  MINIMUM_WAGE_MONTH_2026,
  mxNet2026,
  SUBSIDY_AMOUNT_2026,
} from "./mx-net";

describe("Mexico's sueldo neto in 2026", () => {
  it("keeps the tariff whole: each fixed quota is the row above's tax at its upper limit", () => {
    for (let index = 1; index < ISR_2026.length; index++) {
      const row = ISR_2026[index]!;
      expect(
        Math.abs(isrTable2026(row.from - 0.01) - row.fixed),
        String(row.from),
      ).toBeLessThanOrEqual(0.02);
    }
  });

  it("works out the subsidio and the minimum wage over a month", () => {
    // 15,02% of the 2026 monthly UMA, 3.566,22; 315,04 a day × 30,4.
    expect(SUBSIDY_AMOUNT_2026).toBe(535.65);
    expect(MINIMUM_WAGE_MONTH_2026).toBe(9_577.22);
  });

  it("withholds the tariff's ISR less the subsidio, and the IMSS on the integrated salary", () => {
    // 420,95 + 10,88% × (10.000 − 7.168,52) = 729,02; less 535,65.
    const pay = mxNet2026({ gross: 10_000 });
    expect(pay.isr).toBe(729.02);
    expect(pay.tax).toBe(193.37);
    expect(pay.imss).toEqual({ sbc: 345.17, quota: 249.21 });
    expect(pay.net).toBe(9_557.42);
    expect(mxNet2026({ gross: 11_492.66 }).tax).toBe(355.77);
  });

  it("drops the subsidio above its limit, and adds 0,40% on the SBC above 3 UMA", () => {
    const pay = mxNet2026({ gross: 20_000 });
    // 1.856,84 + 21,36% × (20.000 − 17.533,65) = 2.383,65.
    expect(pay.subsidy).toBe(0);
    expect(pay.tax).toBe(2_383.65);
    expect(pay.imss.quota).toBe(539.58);
    expect(pay.net).toBe(17_076.77);
    expect(mxNet2026({ gross: 50_000 }).tax).toBe(9_107.82);
  });

  it("caps the SBC at 25 UMA", () => {
    expect(imss2026(150_000).sbc).toBe(2_932.75);
  });

  it("takes nothing from the minimum wage: no ISR, and the employer pays the IMSS", () => {
    const pay = mxNet2026({ gross: MINIMUM_WAGE_MONTH_2026 });
    expect(pay.minimum).toBe(true);
    expect(pay.tax).toBe(0);
    expect(pay.imss.quota).toBe(0);
    expect(pay.net).toBe(MINIMUM_WAGE_MONTH_2026);
  });
});
