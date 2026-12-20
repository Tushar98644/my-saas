import type { Locale } from "@/i18n/config";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import { payIn, type PayPeriod } from "./convert";
import { keptAmount } from "./kept-amounts";

// The amounts people search as "$25 an hour is how much a year" or "60k a year is how much an hour", one page each.
export type PayAmount = {
  slug: string;
  amount: number;
  period: Extract<PayPeriod, "hour" | "month" | "year">;
};

const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

// Search shows Otto's pages nearest the top for the less common amounts ($51 an hour, $165,000 a year), so the
// lists run every dollar and every thousand through the pay most people have, then in wider steps.
const HOURLY = [...range(7, 100, 1), ...range(105, 150, 5), 175, 200];
const YEARLY = [
  ...range(20_000, 150_000, 1_000),
  ...range(155_000, 300_000, 5_000),
  350_000,
  400_000,
  500_000,
];

const kept = (locale: Locale) => (item: PayAmount) =>
  keptAmount(
    locale,
    item.period === "year" ? `${item.amount / 1_000}y` : `${item.amount}${item.period[0]}`,
  );

// Those with a page in English; another language has its own part of them (payAmountsFor).
export const PAY_AMOUNTS: readonly PayAmount[] = [
  ...HOURLY.map((amount) => ({ slug: `${amount}-an-hour`, amount, period: "hour" as const })),
  ...YEARLY.map((amount) => ({ slug: `${amount}-a-year`, amount, period: "year" as const })),
].filter(kept("en"));

// A month's pay, where pay is quoted and searched by the month: Brazil ("salário de 3000 reais quanto é por hora",
// from the 2026 minimum wage, R$ 1.621, Decreto 12.797/2025), Germany ("3000 brutto Stundenlohn") and France
// ("2000 brut par mois en taux horaire"). Spain splits a year into 12 or 14 payments, so its month is ambiguous
// and its searches name the year ("30000 brutos anuales"); English searches name the hour or the year.
const MONTHLY: Partial<Record<Locale, readonly number[]>> = {
  "pt-BR": [
    1_500,
    1_600,
    1_621,
    ...range(1_700, 5_000, 100),
    ...range(5_500, 10_000, 500),
    ...range(11_000, 20_000, 1_000),
  ],
  // France searches every 50 € between 1 800 and 3 000 € ("2150 brut en net"), so those run in 50s.
  fr: [
    ...range(1_500, 1_700, 100),
    ...range(1_800, 3_000, 50),
    ...range(3_100, 5_000, 100),
    ...range(5_500, 10_000, 500),
  ],
  de: [...range(1_500, 5_000, 100), ...range(5_500, 10_000, 500)],
};

const monthly = (amount: number): PayAmount => ({
  slug: `${amount}-a-month`,
  amount,
  period: "month",
});

// The amounts with a page in a language: hours and years, and the months it searches for. A month's page is in
// its own language only (its own amounts, no English page to point to), so it has no hreflang alternates.
export function payAmountsFor(locale: Locale): readonly PayAmount[] {
  return [...PAY_AMOUNTS.filter(kept(locale)), ...monthlyAmountsFor(locale)];
}

export function monthlyAmountsFor(locale: Locale): readonly PayAmount[] {
  return (MONTHLY[locale] ?? []).map(monthly).filter(kept(locale));
}

export function payAmountPath(slug: string): string {
  return `${SEO_PATHS.salaryCalculator}/${slug}`;
}

export function payAmountBySlug(slug: string, locale: Locale = "en"): PayAmount | undefined {
  return payAmountsFor(locale).find((item) => item.slug === slug);
}

// The amounts either side in the same list, for links between pages.
export function nearbyAmounts(item: PayAmount, each = 3, locale: Locale = "en"): PayAmount[] {
  const same = payAmountsFor(locale).filter((other) => other.period === item.period);
  const at = same.findIndex((other) => other.slug === item.slug);
  return same
    .slice(Math.max(0, at - each), at + each + 1)
    .filter((other) => other.slug !== item.slug);
}

// Round amounts many people search, linked from every English page beside its neighbours, so the common pages are
// a click from any other.
const COMMON: Record<"hour" | "year", readonly number[]> = {
  hour: [10, 15, 20, 25, 30, 40, 50, 100],
  year: [30_000, 40_000, 50_000, 60_000, 75_000, 100_000, 150_000, 200_000],
};

export function commonAmounts(item: PayAmount, skip: readonly PayAmount[] = []): PayAmount[] {
  if (item.period === "month") return [];
  const left = new Set([item.slug, ...skip.map((other) => other.slug)]);
  return COMMON[item.period]
    .flatMap((amount) =>
      PAY_AMOUNTS.filter((other) => other.period === item.period && other.amount === amount),
    )
    .filter((other) => !left.has(other.slug));
}

// The page that asks the other way round: an hour's pay's year ($25 an hour, $52,000 a year) and a year's pay's
// hour, on a 40-hour week, or the nearest amount with a page.
export function otherWayAmount(item: PayAmount): PayAmount | undefined {
  if (item.period === "month") return undefined;
  const pay = payIn(item.amount, item.period);
  const [period, target] =
    item.period === "hour" ? (["year", pay.year] as const) : (["hour", pay.hour] as const);
  let best: PayAmount | undefined;
  for (const other of PAY_AMOUNTS) {
    if (other.period !== period) continue;
    if (!best || Math.abs(other.amount - target) < Math.abs(best.amount - target)) best = other;
  }
  return best;
}

// Hours a week people ask about, from full time down to part time.
export const WEEKLY_HOURS = [40, 37.5, 35, 32, 30, 25, 20] as const;

// What a page answers on a 40-hour week: an hour's pay over a year, a year's or a month's pay by the hour.
export function amountAnswer(item: PayAmount): number {
  const pay = payIn(item.amount, item.period);
  return item.period === "hour" ? pay.year : pay.hour;
}
