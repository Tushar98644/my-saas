import { describe, expect, it } from "vitest";
import { esNet2026, exempt2026, irpf2026, minimum2026, ss2026, workReduction2026 } from "./es-net";

describe("Spain's sueldo neto in 2026", () => {
  // The AEAT's help for its 2026 withholding program (page 56): 28.500 € with 1.700 € of contributions gives a tipo
  // of 15,96% and 4.548,60 € a year (single, no children: the only reading that gives the AEAT's figures).
  it("matches the Agencia Tributaria's 2026 worked example to the cent", () => {
    const irpf = irpf2026(28_500, 1_700);
    expect(irpf.base).toBe(24_800);
    expect(irpf.quota).toBe(4_551);
    expect(irpf.rate).toBe(15.96);
    expect(irpf.tax).toBe(4_548.6);
  });

  it("takes 6,5% of Seguridad Social up to the base máxima, and the solidarity share above it", () => {
    expect(ss2026(30_000)).toBe(1_950);
    // 70.000 €: 5.101,20 € × 6,5% = 331,58 € a month, and 1,44 € of solidarity on the 732,13 € above it.
    expect(ss2026(70_000)).toBe(3_996.24);
  });

  it("works out the tipo for a single worker with no children", () => {
    const pay = esNet2026({ gross: 30_000 });
    expect(pay.irpf.base).toBe(26_050);
    expect(pay.irpf.rate).toBe(16.42);
    expect(pay.irpf.tax).toBe(4_926);
    expect(pay.net).toBe(23_124);
    expect(pay.month12).toBe(1_927);
    expect(pay.month14).toBe(1_651.71);
  });

  it("caps the tax at 43% of the pay above the exempt amount, as on the 2026 SMI", () => {
    const pay = esNet2026({ gross: 17_094 });
    // Uncapped, the scale gives 590,89 €; 43% of 17.094 − 15.876 € is 523,74 €.
    expect(pay.irpf.rate).toBe(3.06);
    expect(pay.irpf.tax).toBe(523.08);
    expect(esNet2026({ gross: 15_000 }).irpf.tax).toBe(0);
  });

  it("applies the work reduction on net work income", () => {
    expect(workReduction2026(14_000)).toBe(7_302);
    expect(workReduction2026(16_000)).toBe(5_293);
    expect(workReduction2026(19_747.5)).toBe(0);
  });

  it("counts children half each unless they live with the worker alone", () => {
    expect(minimum2026({ children: 2, underThree: 1 })).toBe(9_500);
    expect(minimum2026({ children: 2, underThree: 1, alone: true })).toBe(13_450);
    expect(exempt2026({ children: 1, alone: true })).toBe(17_644);
    expect(exempt2026({ children: 3 })).toBe(16_867);
    expect(esNet2026({ gross: 30_000, children: 2, underThree: 1 }).irpf.rate).toBe(13.91);
    // More than two children: 600 € off the base.
    expect(esNet2026({ gross: 40_000, children: 3 }).irpf.base).toBe(
      esNet2026({ gross: 40_000, children: 2 }).irpf.base - 600,
    );
  });
});
