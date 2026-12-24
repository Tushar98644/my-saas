// Urssaf simulator's method and defaults. Update every January: PMSS, rates, taux neutre grid.

export type FrStatus = "nonCadre" | "cadre";

export const FR_NET_2026 = {
  pmss: 4_005,
  mutuelle: 40,
  mutuelleEmployerShare: 0.5,
  cadrePrevoyance: 0.015,
} as const;

// BOFiP BOI-BAREME-000037, mainland France: [lower bound of the monthly taxable pay, rate].
const TAUX_NEUTRE_2026: readonly (readonly [number, number])[] = [
  [0, 0],
  [1_635, 0.005],
  [1_698, 0.013],
  [1_807, 0.021],
  [1_928, 0.029],
  [2_060, 0.035],
  [2_170, 0.041],
  [2_315, 0.053],
  [2_738, 0.075],
  [3_135, 0.099],
  [3_571, 0.119],
  [4_019, 0.138],
  [4_690, 0.158],
  [5_624, 0.179],
  [7_037, 0.2],
  [8_789, 0.24],
  [12_200, 0.28],
  [16_523, 0.33],
  [25_937, 0.38],
  [55_558, 0.43],
];

export function tauxNeutre(taxable: number): number {
  let rate = 0;
  for (const [from, at] of TAUX_NEUTRE_2026) if (taxable >= from) rate = at;
  return rate;
}

export type FrNet = {
  contributions: number;
  rate: number;
  net: number;
  taxable: number;
  tauxNeutre: number;
  afterTax: number;
};

const slice = (pay: number, from: number, to: number) => Math.max(0, Math.min(pay, to) - from);

export function frNet(gross: number, status: FrStatus): FrNet {
  const { pmss, mutuelle, mutuelleEmployerShare, cadrePrevoyance } = FR_NET_2026;
  const cadre = status === "cadre";
  const t1 = slice(gross, 0, pmss);
  const t2 = slice(gross, pmss, 8 * pmss);
  const health = mutuelle * mutuelleEmployerShare;
  const prevoyance = cadre ? cadrePrevoyance * t1 : 0;
  const csgBase =
    0.9825 * Math.min(gross, 4 * pmss) + slice(gross, 4 * pmss, Infinity) + health + prevoyance;
  const nonDeductible = (0.024 + 0.005) * csgBase;
  const contributions =
    0.069 * t1 +
    0.004 * gross +
    0.0315 * t1 +
    0.0864 * t2 +
    0.0086 * t1 +
    0.0108 * t2 +
    (gross > pmss ? 0.0014 * slice(gross, 0, 8 * pmss) : 0) +
    (cadre ? 0.00024 * Math.min(gross, 4 * pmss) : 0) +
    0.068 * csgBase +
    nonDeductible +
    (mutuelle - health);
  const net = gross - contributions;
  const taxable = net + nonDeductible + health;
  const rate = tauxNeutre(taxable);
  return {
    contributions,
    rate: contributions / gross,
    net,
    taxable,
    tauxNeutre: rate,
    afterTax: net - rate * taxable,
  };
}
