// France: a month's gross pay (brut) to net for a full-time private-sector employee, on the 2026 rates, the way
// the Urssaf's own simulator works it out (mon-entreprise.urssaf.fr, "Salaire brut / net"). Checked on
// 2026-12-14: these sums give its "net à payer avant impôt" to the cent for 1 500 € to 10 000 € brut, cadre or not.
//
// Employee rates and bases, 2026 (Service-public, "Cotisations salariales - Salarié du secteur privé", checked
// 01/01/2026: https://entreprendre.service-public.gouv.fr/vosdroits/F2302):
// - plafond mensuel de la Sécurité sociale (PMSS) 4 005 €; tranche 1 up to it, tranche 2 from 1 to 8 PMSS
// - assurance vieillesse 6,90 % up to the PMSS, 0,40 % on all pay
// - Agirc-Arrco 3,15 % (T1), 8,64 % (T2); CEG 0,86 % (T1), 1,08 % (T2); CET 0,14 % on all pay above the PMSS
// - APEC (cadres) 0,024 % up to 4 PMSS
// - CSG 9,2 % (6,8 % deductible, 2,4 % not) and CRDS 0,5 %, on 98,25 % of pay up to 4 PMSS, plus the employer's
//   health and prévoyance contributions in full (art. L136-1-1 CSS)
// Assumptions, as the Urssaf simulator's defaults (https://mon-entreprise.urssaf.fr/simulateurs/salaire-brut-net):
// - a company health plan (mutuelle) of 40 € a month, half paid by the employer (the legal minimum share)
// - for a cadre, the employer's 1,50 % prévoyance on tranche 1 (ANI du 17 novembre 2017 relatif à la prévoyance des cadres)
//
// Income tax withheld at source on the "taux neutre" (non-personalised rate), on the net taxable pay: net, plus the
// non-deductible CSG and the CRDS, plus the employer's health contribution (art. 83 CGI; the employer's
// prévoyance for death and disability stays deductible within its limits, so it is left out, where the Urssaf
// simulator adds it). Grid for mainland France from 1 May 2026, loi de finances 2026 (BOFiP BOI-BAREME-000037,
// https://bofip.impots.gouv.fr/bofip/11255-PGP.html/identifiant=BOI-BAREME-000037-20260407).
//
// Update every January: the PMSS, the rates above and the taux neutre grid.

export type FrStatus = "nonCadre" | "cadre";

export const FR_NET_2026 = {
  pmss: 4_005,
  mutuelle: 40,
  mutuelleEmployerShare: 0.5,
  cadrePrevoyance: 0.015,
} as const;

// [lower bound of the monthly taxable pay, rate]: 0 % below 1 635 €, 43 % from 55 558 €.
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
  // Employee contributions, € a month, and their share of the gross.
  contributions: number;
  rate: number;
  // Net pay before income tax, € a month.
  net: number;
  // Net taxable pay, the taux neutre that applies to it and the net after it, € a month.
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
