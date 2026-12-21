// Brazil's salário líquido for a CLT employee in 2026: the gross monthly salary less the employee's INSS, the
// income tax withheld (IRRF) and any other payroll deductions. Used by the calculator page
// (src/lean/pages/salary-net.tsx), its script (src/lean/client/br-net.ts) and the monthly amount pages.
//
// Sources (checked 2026-12-14):
// - INSS: Portaria Interministerial MPS/MF nº 13, de 9 de janeiro de 2026, from 1 January 2026; the table for
//   empregado, empregado doméstico and trabalhador avulso, and the ceiling (teto) of R$ 8.475,55:
//   https://www.gov.br/previdencia/pt-br/noticias/2026/janeiro/beneficios-com-valor-acima-do-salario-minimo-sao-reajustados-em-3-9
// - IRRF monthly table, deduction per dependent (R$ 189,59) and simplified discount (R$ 607,20), unchanged since
//   Lei 15.191/2025, and the 2026 monthly reduction table: Receita Federal, "Tributação de 2026":
//   https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026
// - The reduction itself: Lei 15.270, de 26 de novembro de 2025, art. 3º-A of Lei 9.250/1995, in force from
//   January 2026: https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm
// - The reduction is read on the taxable salary itself, not on the tax base after deductions, and is capped at the
//   tax the table gives: Receita Federal's worked examples,
//   https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/exemplos-de-aplicacao-da-lei-15-270-2025

// INSS 2026, progressive: each rate applies only to the part of the salary inside its band, up to the ceiling.
export const INSS_2026 = [
  { upTo: 1_621, rate: 0.075 },
  { upTo: 2_902.84, rate: 0.09 },
  { upTo: 4_354.27, rate: 0.12 },
  { upTo: 8_475.55, rate: 0.14 },
] as const;

export const INSS_CEILING_2026 = 8_475.55;

// IRRF 2026, monthly: the base's rate less the band's deduction (parcela a deduzir); exempt up to R$ 2.428,80.
export const IRRF_2026 = [
  { upTo: 2_428.8, rate: 0, deduct: 0 },
  { upTo: 2_826.65, rate: 0.075, deduct: 182.16 },
  { upTo: 3_751.05, rate: 0.15, deduct: 394.16 },
  { upTo: 4_664.68, rate: 0.225, deduct: 675.49 },
  { upTo: Infinity, rate: 0.275, deduct: 908.73 },
] as const;

export const IRRF_DEPENDENT_2026 = 189.59;

// The simplified monthly discount: taken instead of the legal deductions (INSS, dependents) when it is larger.
export const IRRF_SIMPLIFIED_2026 = 607.2;

// Lei 15.270/2025: up to R$ 5.000,00 of taxable income a month the reduction (at most R$ 312,89) brings the tax to
// zero; from R$ 5.000,01 to R$ 7.350,00 it is R$ 978,62 − 0,133145 × the income; above that there is none.
export const IRRF_REDUCTION_2026 = {
  exemptUpTo: 5_000,
  exemptMax: 312.89,
  upTo: 7_350,
  base: 978.62,
  slope: 0.133145,
} as const;

// To the cent, halves up: 12 significant digits first, so 1.621 × 7,5% (121,574999… in binary) reads as 121,575.
export function cents(value: number): number {
  return Math.round(Number((value * 100).toPrecision(12))) / 100;
}

// The employee's INSS on a monthly salary, capped at the ceiling's contribution.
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

// The monthly table's tax on a base, before the reduction.
export function irrfTable2026(base: number): number {
  const band = IRRF_2026.find((row) => base <= row.upTo) ?? IRRF_2026[IRRF_2026.length - 1]!;
  return cents(Math.max(0, base * band.rate - band.deduct));
}

// Lei 15.270/2025's reduction for a month's taxable income, before the cap at the table's tax.
export function irrfReduction2026(taxable: number): number {
  const r = IRRF_REDUCTION_2026;
  if (taxable <= r.exemptUpTo) return r.exemptMax;
  if (taxable > r.upTo) return 0;
  return cents(Math.max(0, r.base - r.slope * taxable));
}

export type IrrfResult = {
  // Which deduction the base used: the legal ones (INSS and dependents) or the simplified discount.
  deduction: "legal" | "simplified";
  deducted: number;
  base: number;
  table: number;
  reduction: number;
  tax: number;
};

// The income tax withheld on a month's salary, given the INSS already worked out.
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
  // Deductions that change no tax (transport voucher, health plan and the like), as typed.
  other: number;
  net: number;
};

// The salário líquido: gross less INSS, IRRF and the other deductions.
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
