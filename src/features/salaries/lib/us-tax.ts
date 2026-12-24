// A single filer in 2026: federal tax and FICA only, no state tax (IRS Rev. Proc. 2025-32).

export const US_TAX_YEAR = 2026;

export const US_STANDARD_DEDUCTION = 16_100;

// Each rate applies to taxable income above `from`, up to the next bracket's `from`.
const US_SINGLE_BRACKETS: readonly { from: number; rate: number }[] = [
  { from: 0, rate: 0.1 },
  { from: 12_400, rate: 0.12 },
  { from: 50_400, rate: 0.22 },
  { from: 105_700, rate: 0.24 },
  { from: 201_775, rate: 0.32 },
  { from: 256_225, rate: 0.35 },
  { from: 640_600, rate: 0.37 },
];

export const SOCIAL_SECURITY = { rate: 0.062, wageBase: 184_500 } as const;
export const MEDICARE = { rate: 0.0145, extraRate: 0.009, extraOver: 200_000 } as const;

export const NO_WAGE_TAX_STATES = [
  "Alaska",
  "Florida",
  "Nevada",
  "New Hampshire",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Washington",
  "Wyoming",
] as const;

export function usFederalIncomeTax(gross: number): number {
  const taxable = Math.max(0, gross - US_STANDARD_DEDUCTION);
  let tax = 0;
  US_SINGLE_BRACKETS.forEach(({ from, rate }, i) => {
    const to = US_SINGLE_BRACKETS[i + 1]?.from ?? Infinity;
    if (taxable > from) tax += (Math.min(taxable, to) - from) * rate;
  });
  return tax;
}

export type UsTakeHome = {
  gross: number;
  incomeTax: number;
  socialSecurity: number;
  medicare: number;
  takeHome: number;
  month: number;
  biweek: number;
};

export function usTakeHome(gross: number): UsTakeHome {
  const incomeTax = usFederalIncomeTax(gross);
  const socialSecurity = Math.min(gross, SOCIAL_SECURITY.wageBase) * SOCIAL_SECURITY.rate;
  const medicare =
    gross * MEDICARE.rate + Math.max(0, gross - MEDICARE.extraOver) * MEDICARE.extraRate;
  const takeHome = gross - incomeTax - socialSecurity - medicare;
  return {
    gross,
    incomeTax,
    socialSecurity,
    medicare,
    takeHome,
    month: takeHome / 12,
    biweek: takeHome / 26,
  };
}
