// The reduction reads the taxable salary, not the base; sources are in src/data/salaries/br-net.json.

// Progressive: each rate applies only to the part of the salary inside its band, up to the ceiling.
export const INSS_2026 = [
  { upTo: 1_621, rate: 0.075 },
  { upTo: 2_902.84, rate: 0.09 },
  { upTo: 4_354.27, rate: 0.12 },
  { upTo: 8_475.55, rate: 0.14 },
] as const;

export const INSS_CEILING_2026 = 8_475.55;

// Monthly: the base's rate less the band's deduction (parcela a deduzir).
export const IRRF_2026 = [
  { upTo: 2_428.8, rate: 0, deduct: 0 },
  { upTo: 2_826.65, rate: 0.075, deduct: 182.16 },
  { upTo: 3_751.05, rate: 0.15, deduct: 394.16 },
  { upTo: 4_664.68, rate: 0.225, deduct: 675.49 },
  { upTo: Infinity, rate: 0.275, deduct: 908.73 },
] as const;

export const IRRF_DEPENDENT_2026 = 189.59;

// Taken instead of the legal deductions (INSS, dependents) when it is larger.
export const IRRF_SIMPLIFIED_2026 = 607.2;

// Lei 15.270/2025: no tax up to R$ 5.000; from there to R$ 7.350, R$ 978,62 − 0,133145 × income.
export const IRRF_REDUCTION_2026 = {
  exemptUpTo: 5_000,
  exemptMax: 312.89,
  upTo: 7_350,
  base: 978.62,
  slope: 0.133145,
} as const;

// To the cent, halves up: 12 significant digits first, as 1.621 × 7,5% is 121,574999… in binary.
export function cents(value: number): number {
  return Math.round(Number((value * 100).toPrecision(12))) / 100;
}

export function inss2026(gross: number): number {
  let total = 0;
  let from = 0;
  for (const band of INSS_2026) {
    if (gross <= from) break;
    total += (Math.min(gross, band.upTo) - from) * band.rate;
    from = band.upTo;
  }
  return cents(total);
}

export function irrfTable2026(base: number): number {
  const band = IRRF_2026.find((row) => base <= row.upTo) ?? IRRF_2026[IRRF_2026.length - 1]!;
  return cents(Math.max(0, base * band.rate - band.deduct));
}

export function irrfReduction2026(taxable: number): number {
  const r = IRRF_REDUCTION_2026;
  if (taxable <= r.exemptUpTo) return r.exemptMax;
  if (taxable > r.upTo) return 0;
  return cents(Math.max(0, r.base - r.slope * taxable));
}

export type IrrfResult = {
  deduction: "legal" | "simplified";
  deducted: number;
  base: number;
  table: number;
  reduction: number;
  tax: number;
};

export function irrf2026(gross: number, inss: number, dependents = 0): IrrfResult {
  const legal = cents(inss + dependents * IRRF_DEPENDENT_2026);
  const deduction = IRRF_SIMPLIFIED_2026 > legal ? "simplified" : "legal";
  const deducted = deduction === "simplified" ? IRRF_SIMPLIFIED_2026 : legal;
  const base = cents(Math.max(0, gross - deducted));
  const table = irrfTable2026(base);
  const reduction = Math.min(table, irrfReduction2026(gross));
  return { deduction, deducted, base, table, reduction, tax: cents(table - reduction) };
}

export type BrNet = {
  gross: number;
  inss: number;
  irrf: IrrfResult;
  other: number;
  net: number;
};

export function brNet2026({
  gross,
  dependents = 0,
  other = 0,
}: {
  gross: number;
  dependents?: number;
  other?: number;
}): BrNet {
  const inss = inss2026(gross);
  const irrf = irrf2026(gross, inss, dependents);
  return { gross, inss, irrf, other, net: cents(gross - inss - irrf.tax - other) };
}
