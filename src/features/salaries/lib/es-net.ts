// Spain's sueldo neto for an employee on the Régimen General with a contrato indefinido in 2026: the gross annual
// salary less the worker's Seguridad Social contributions and the IRPF withheld by the AEAT's procedimiento
// general. Used by the calculator page (src/lean/pages/salary-es-net.tsx), its script (src/lean/client/es-net.ts)
// and the yearly amount pages in Spanish (src/lean/pages/salary-amount.tsx). Common territory only: Navarra
// and the País Vasco have their own IRPF.
//
// Sources (checked 2026-12-15):
// - Seguridad Social: Orden PJC/297/2026, de 30 de marzo, BOE-A-2026-7296 (bases from RDL 3/2026, art. 3):
//   https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296. Worker rates: contingencias comunes 4,70% (art. 4.a),
//   desempleo indefinido 1,55% (art. 33.2.a.1º), formación profesional 0,10% (art. 33.2.c), MEI 0,15% (art. 16);
//   base máxima 5.101,20 € a month (arts. 2.1 and 3); cotización adicional de solidaridad (art. 17).
// - IRPF withholding: AEAT, "Algoritmo de cálculo del tipo de retención, ejercicio 2026", which follows the
//   Reglamento del IRPF (RD 439/2007, arts. 80 to 89, https://www.boe.es/buscar/act.php?id=BOE-A-2007-6820) and the
//   Ley 35/2006 (https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764):
//   https://sede.agenciatributaria.gob.es/static_files/Sede/Programas_ayuda/Retenciones/2026/Algoritmo%20Retenciones-2026_10sept.pdf
//   The 10 September version changes only La Palma (RDL 23/2026); for everyone else the sums are the same all year.
// - Scale: the withholding scale of art. 85.1 RIRPF (LIRPF art. 101.1), one scale for the state and the regions
//   together, which is what the AEAT's own calculator and most simulators use; the regions' own scales only change
//   the annual return (renta), not what the employer withholds.
// - Checked against the AEAT's help for its 2026 withholding program (page 56), the only official 2026 worked
//   example: 28.500 € with 1.700 € of contributions, single with no children, gives 15,96% and 4.548,60 € a year.
//   This file gives exactly that (src/features/salaries/lib/es-net.test.ts):
//   https://sede.agenciatributaria.gob.es/static_files/common/internet/dep/aplicaciones/modelos/rw/retenciones2026.pdf
// - Not here: the SMI deduction of LIRPF D.A. 61ª (RDL 5/2026, art. 28), which the AEAT says is not carried into
//   withholding in 2026, only into the annual return. RDL 38/2026 carries a larger one into withholding from 2027.

// The worker's share of each contribution in 2026, on the contingencias comunes base.
export const SS_RATES_2026 = {
  common: 0.047,
  unemployment: 0.0155,
  training: 0.001,
  mei: 0.0015,
} as const;

export const SS_RATE_2026 =
  SS_RATES_2026.common + SS_RATES_2026.unemployment + SS_RATES_2026.training + SS_RATES_2026.mei;

// The base máxima: contributions stop growing above 5.101,20 € a month (the extra payments spread over 12 months).
export const SS_MAX_BASE_2026 = 5_101.2;

// The cotización adicional de solidaridad on pay above the base máxima: the worker's share of each band (art. 17).
// The bands end 10% and 50% above the base máxima.
export const SOLIDARITY_2026 = [
  { upTo: 5_611.32, rate: 0.0019 },
  { upTo: 7_651.8, rate: 0.0021 },
  { upTo: Infinity, rate: 0.0024 },
] as const;

// The withholding scale (RIRPF art. 85.1): each rate applies to the part of the base inside its band.
export const IRPF_SCALE_2026 = [
  { upTo: 12_450, rate: 0.19 },
  { upTo: 20_200, rate: 0.24 },
  { upTo: 35_200, rate: 0.3 },
  { upTo: 60_000, rate: 0.37 },
  { upTo: 300_000, rate: 0.45 },
  { upTo: Infinity, rate: 0.47 },
] as const;

// Otros gastos deducibles (LIRPF art. 19.2.f), never more than the pay less contributions (RIRPF art. 83.3.c).
export const OTHER_EXPENSES_2026 = 2_000;

// Reducción por obtención de rendimientos del trabajo (LIRPF art. 20, as set by RDL 4/2024), on the net work
// income (gross less contributions): 7.302 € up to 14.852 €, falling to nothing from 19.747,50 €.
export const WORK_REDUCTION_2026 = {
  full: 7_302,
  fullUpTo: 14_852,
  slope1: 1.75,
  midFrom: 17_673.52,
  mid: 2_364.34,
  slope2: 1.14,
  upTo: 19_747.5,
} as const;

// Mínimo personal (LIRPF art. 57) and por descendientes (art. 58): 2.400 € for the first child, 2.700 € for the
// second, 4.000 € for the third and 4.500 € for each one after, and 2.800 € more for each child under 3.
export const PERSONAL_MINIMUM_2026 = 5_550;
export const CHILD_MINIMUM_2026 = [2_400, 2_700, 4_000, 4_500] as const;
export const UNDER_THREE_2026 = 2_800;

// More than two children take 600 € off the base (RIRPF art. 83.3.e).
export const MANY_CHILDREN_2026 = { over: 2, amount: 600 } as const;

// Cuantías mínimas excluidas de retención (RIRPF art. 81.1, last set by RD 142/2024, unchanged in 2025 and 2026):
// no withholding at or below these. Situación 1 is a single parent (no partner) with children; 3 is the rest.
export const EXEMPT_2026 = {
  single: [null, 17_644, 18_694],
  other: [15_876, 16_342, 16_867],
} as const;

// On pay up to 35.200 € a year the tax is at most 43% of the pay above the exempt amount; above it, no cap
// (RIRPF art. 85.3).
export const CAP_2026 = { upTo: 35_200, rate: 0.43 } as const;

// To the cent, halves up: 12 significant digits first, so binary noise never tips a half cent.
export function cents(value: number): number {
  return Math.round(Number((value * 100).toPrecision(12))) / 100;
}

// The tipo has two decimals, cut (not rounded) as the AEAT's algorithm does: 15,968 is 15,96.
function truncate2(value: number): number {
  return Math.floor(Number((value * 100).toPrecision(12))) / 100;
}

// The worker's Seguridad Social for a month's pay (with the extra payments spread over 12), to the cent.
export function ssMonth2026(monthPay: number): { base: number; solidarity: number } {
  const base = cents(Math.min(monthPay, SS_MAX_BASE_2026) * SS_RATE_2026);
  let solidarity = 0;
  let from = SS_MAX_BASE_2026;
  for (const band of SOLIDARITY_2026) {
    if (monthPay <= from) break;
    solidarity += (Math.min(monthPay, band.upTo) - from) * band.rate;
    from = band.upTo;
  }
  return { base, solidarity: cents(solidarity) };
}

// The year's contributions: twelve months of the salary spread evenly.
export function ss2026(annual: number): number {
  const month = ssMonth2026(annual / 12);
  return cents((month.base + month.solidarity) * 12);
}

// The withholding scale on an amount.
export function irpfScale2026(base: number): number {
  let total = 0;
  let from = 0;
  for (const band of IRPF_SCALE_2026) {
    if (base <= from) break;
    total += (Math.min(base, band.upTo) - from) * band.rate;
    from = band.upTo;
  }
  return total;
}

export function workReduction2026(netWork: number): number {
  const r = WORK_REDUCTION_2026;
  if (netWork <= r.fullUpTo) return r.full;
  if (netWork <= r.midFrom) return cents(r.full - r.slope1 * (netWork - r.fullUpTo));
  if (netWork < r.upTo) return cents(r.mid - r.slope2 * (netWork - r.midFrom));
  return 0;
}

export type EsFamily = {
  // Children under 25 living at home, and how many of them are under 3.
  children?: number;
  underThree?: number;
  // A single parent whose children live only with them: situación 1, and each child's minimum counted in full.
  // Otherwise the minimum is split with the other parent (half each), as the algorithm does by default.
  alone?: boolean;
};

// The mínimo personal y familiar the scale is read on.
export function minimum2026({ children = 0, underThree = 0, alone = false }: EsFamily): number {
  const share = alone ? 1 : 0.5;
  let total = PERSONAL_MINIMUM_2026;
  for (let child = 0; child < children; child++) {
    const amount = CHILD_MINIMUM_2026[Math.min(child, CHILD_MINIMUM_2026.length - 1)]!;
    total += amount * share;
  }
  total += Math.min(underThree, children) * UNDER_THREE_2026 * share;
  return total;
}

// The pay at or below which nothing is withheld.
export function exempt2026({ children = 0, alone = false }: EsFamily): number {
  const column = Math.min(children, 2);
  return (alone && children > 0 ? EXEMPT_2026.single[column] : null) ?? EXEMPT_2026.other[column]!;
}

export type IrpfResult = {
  // Net work income less otros gastos and the work reduction, less 600 € for more than two children.
  base: number;
  reduction: number;
  minimum: number;
  // The tax on the base less the tax on the minimum, after the 43% cap: the year's quota before the tipo.
  quota: number;
  // Percent with two decimals, and the year's withholding.
  rate: number;
  tax: number;
};

// The IRPF withheld in a year on a gross salary, given the year's Seguridad Social.
export function irpf2026(gross: number, ss: number, family: EsFamily = {}): IrpfResult {
  const children = family.children ?? 0;
  const netWork = Math.max(0, gross - ss);
  const reduction = workReduction2026(netWork);
  const expenses = Math.min(OTHER_EXPENSES_2026, netWork);
  const many = children > MANY_CHILDREN_2026.over ? MANY_CHILDREN_2026.amount : 0;
  const base = cents(Math.max(0, netWork - expenses - reduction - many));
  const minimum = minimum2026(family);
  const exempt = exempt2026(family);
  const none = { base, reduction, minimum, quota: 0, rate: 0, tax: 0 };
  if (gross <= exempt) return none;
  let quota = Math.max(0, irpfScale2026(base) - irpfScale2026(minimum));
  if (gross <= CAP_2026.upTo) quota = Math.min(quota, CAP_2026.rate * (gross - exempt));
  if (quota <= 0 || gross <= 0) return none;
  const rate = truncate2((quota / gross) * 100);
  return { base, reduction, minimum, quota: cents(quota), rate, tax: cents((gross * rate) / 100) };
}

export type EsNet = {
  gross: number;
  ss: number;
  irpf: IrpfResult;
  // The year's net, and a month's in 12 and in 14 payments.
  net: number;
  month12: number;
  month14: number;
};

// The sueldo neto: the gross year less the worker's Seguridad Social and the IRPF withheld.
export function esNet2026({ gross, ...family }: { gross: number } & EsFamily): EsNet {
  const ss = ss2026(gross);
  const irpf = irpf2026(gross, ss, family);
  const net = cents(gross - ss - irpf.tax);
  return { gross, ss, irpf, net, month12: cents(net / 12), month14: cents(net / 14) };
}
