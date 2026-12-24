// Common territory only: Navarra and the País Vasco have their own IRPF.

export const SS_RATES_2026 = {
  common: 0.047,
  unemployment: 0.0155,
  training: 0.001,
  mei: 0.0015,
} as const;

export const SS_RATE_2026 =
  SS_RATES_2026.common + SS_RATES_2026.unemployment + SS_RATES_2026.training + SS_RATES_2026.mei;

// Contributions stop growing above this monthly base (extra payments spread over 12 months).
export const SS_MAX_BASE_2026 = 5_101.2;

// Cotización adicional de solidaridad, the worker's share of each band above the base máxima.
export const SOLIDARITY_2026 = [
  { upTo: 5_611.32, rate: 0.0019 },
  { upTo: 7_651.8, rate: 0.0021 },
  { upTo: Infinity, rate: 0.0024 },
] as const;

// RIRPF art. 85.1: each rate applies only to the part of the base inside its band.
export const IRPF_SCALE_2026 = [
  { upTo: 12_450, rate: 0.19 },
  { upTo: 20_200, rate: 0.24 },
  { upTo: 35_200, rate: 0.3 },
  { upTo: 60_000, rate: 0.37 },
  { upTo: 300_000, rate: 0.45 },
  { upTo: Infinity, rate: 0.47 },
] as const;

// LIRPF art. 19.2.f, never more than the pay less contributions (RIRPF art. 83.3.c).
export const OTHER_EXPENSES_2026 = 2_000;

// LIRPF art. 20, on gross pay less contributions.
export const WORK_REDUCTION_2026 = {
  full: 7_302,
  fullUpTo: 14_852,
  slope1: 1.75,
  midFrom: 17_673.52,
  mid: 2_364.34,
  slope2: 1.14,
  upTo: 19_747.5,
} as const;

// LIRPF art. 57 (personal) and art. 58 (first, second, third and later children).
export const PERSONAL_MINIMUM_2026 = 5_550;
export const CHILD_MINIMUM_2026 = [2_400, 2_700, 4_000, 4_500] as const;
export const UNDER_THREE_2026 = 2_800;

// More than two children take 600 € off the base (RIRPF art. 83.3.e).
export const MANY_CHILDREN_2026 = { over: 2, amount: 600 } as const;

// RIRPF art. 81.1: nothing is withheld at or below these; situación 1 is a single parent.
export const EXEMPT_2026 = {
  single: [null, 17_644, 18_694],
  other: [15_876, 16_342, 16_867],
} as const;

// RIRPF art. 85.3: tax is at most 43% of the pay above the exempt amount, up to this pay.
export const CAP_2026 = { upTo: 35_200, rate: 0.43 } as const;

function cents(value: number): number {
  return Math.round(Number((value * 100).toPrecision(12))) / 100;
}

// The tipo has two decimals, cut (not rounded) as the AEAT's algorithm does: 15,968 is 15,96.
function truncate2(value: number): number {
  return Math.floor(Number((value * 100).toPrecision(12))) / 100;
}

function ssMonth2026(monthPay: number): { base: number; solidarity: number } {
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

export function ss2026(annual: number): number {
  const month = ssMonth2026(annual / 12);
  return cents((month.base + month.solidarity) * 12);
}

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
  children?: number;
  underThree?: number;
  // Situación 1 counts each child's minimum in full; otherwise it is split with the other parent.
  alone?: boolean;
};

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

export function exempt2026({ children = 0, alone = false }: EsFamily): number {
  const column = Math.min(children, 2);
  return (alone && children > 0 ? EXEMPT_2026.single[column] : null) ?? EXEMPT_2026.other[column]!;
}

export type IrpfResult = {
  base: number;
  reduction: number;
  minimum: number;
  quota: number;
  rate: number;
  tax: number;
};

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
  net: number;
  month12: number;
  month14: number;
};

export function esNet2026({ gross, ...family }: { gross: number } & EsFamily): EsNet {
  const ss = ss2026(gross);
  const irpf = irpf2026(gross, ss, family);
  const net = cents(gross - ss - irpf.tax);
  return { gross, ss, irpf, net, month12: cents(net / 12), month14: cents(net / 14) };
}
