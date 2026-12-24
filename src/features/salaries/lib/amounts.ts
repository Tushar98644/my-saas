import type { Locale } from "@/i18n/config";
import { SEO_PATHS } from "@/content/paths";
import { payIn, type PayPeriod } from "./convert";
import { keptAmount } from "./kept-amounts";

export type PayAmount = {
  slug: string;
  amount: number;
  period: Extract<PayPeriod, "hour" | "month" | "year">;
};

const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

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

export const PAY_AMOUNTS: readonly PayAmount[] = [
  ...HOURLY.map((amount) => ({ slug: `${amount}-an-hour`, amount, period: "hour" as const })),
  ...YEARLY.map((amount) => ({ slug: `${amount}-a-year`, amount, period: "year" as const })),
].filter(kept("en"));

// Spain has no monthly pages: a year is split in 12 or 14 payments, so its month is ambiguous.
const MONTHLY: Partial<Record<Locale, readonly number[]>> = {
  "pt-BR": [
    1_500,
    1_600,
    1_621,
    ...range(1_700, 5_000, 100),
    ...range(5_500, 10_000, 500),
    ...range(11_000, 20_000, 1_000),
  ],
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

export function payAmountsFor(locale: Locale): readonly PayAmount[] {
  return [...PAY_AMOUNTS.filter(kept(locale)), ...monthlyAmountsFor(locale)];
}

export function monthlyAmountsFor(locale: Locale): readonly PayAmount[] {
  return (MONTHLY[locale] ?? []).map(monthly).filter(kept(locale));
}

export function payAmountPath(slug: string): string {
  return `${SEO_PATHS.salaryCalculator}/${slug}`;
}

export function nearbyAmounts(item: PayAmount, each = 3, locale: Locale = "en"): PayAmount[] {
  const same = payAmountsFor(locale).filter((other) => other.period === item.period);
  const at = same.findIndex((other) => other.slug === item.slug);
  return same
    .slice(Math.max(0, at - each), at + each + 1)
    .filter((other) => other.slug !== item.slug);
}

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

export const WEEKLY_HOURS = [40, 37.5, 35, 32, 30, 25, 20] as const;
