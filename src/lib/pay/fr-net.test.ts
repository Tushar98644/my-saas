import { describe, expect, it } from "vitest";
import { frNet, tauxNeutre } from "./fr-net";

// The Urssaf simulator's "net à payer avant impôt" and "net imposable", 2026 rates, read from
// mon-entreprise.urssaf.fr/api/v1/evaluate on 2026-12-14 (statut cadre non / oui, its default mutuelle).
const URSSAF = [
  { gross: 1_500, nonCadre: [1165.45625, 1228.775], cadre: 1162.91375 },
  { gross: 1_800, nonCadre: [1402.9355, 1474.802], cadre: 1399.8845 },
  { gross: 2_200, nonCadre: [1719.5745, 1802.838], cadre: 1715.8455 },
  { gross: 3_000, nonCadre: [2352.8525, 2458.91], cadre: 2347.7675 },
  { gross: 4_500, nonCadre: [3539.83925, 3688.6355], cadre: 3532.931975 },
  { gross: 10_000, nonCadre: [7951.3755, 8256.8805], cadre: 7943.148225 },
] as const;

describe("France: brut to net, 2026", () => {
  it("gives the Urssaf simulator's net to the cent, below and above the Social Security ceiling", () => {
    for (const { gross, nonCadre, cadre } of URSSAF) {
      const employee = frNet(gross, "nonCadre");
      expect(employee.net, `${gross}`).toBeCloseTo(nonCadre[0], 2);
      expect(employee.taxable, `${gross}`).toBeCloseTo(nonCadre[1], 2);
      expect(frNet(gross, "cadre").net, `${gross} cadre`).toBeCloseTo(cadre, 2);
    }
  });

  it("takes about 21.8% from a non-cadre and 22% from a cadre on 2 200 €", () => {
    expect(frNet(2_200, "nonCadre").rate).toBeCloseTo(0.2184, 4);
    expect(frNet(2_200, "cadre").rate).toBeCloseTo(0.2201, 4);
  });

  it("leaves the employer's prévoyance out of a cadre's taxable pay, its health share in", () => {
    // 1 715,85 € net + 2,9 % of (2 161,50 + 20 + 33) + 20 € of the employer's mutuelle.
    expect(frNet(2_200, "cadre").taxable).toBeCloseTo(1800.0655, 3);
  });

  it("withholds income tax at the 2026 taux neutre for the band the taxable pay falls in", () => {
    expect(tauxNeutre(1_634.99)).toBe(0);
    expect(tauxNeutre(1_635)).toBe(0.005);
    expect(tauxNeutre(1_806.99)).toBe(0.013);
    expect(tauxNeutre(1_807)).toBe(0.021);
    expect(tauxNeutre(4_019)).toBe(0.138);
    expect(tauxNeutre(60_000)).toBe(0.43);
    const pay = frNet(2_200, "nonCadre");
    expect(pay.tauxNeutre).toBe(0.013);
    expect(pay.afterTax).toBeCloseTo(1719.5745 - 0.013 * 1802.838, 2);
  });
});
