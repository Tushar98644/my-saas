import { TITLE_SUFFIX } from "@/components/site/page-metadata";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { SEO_LIMITS } from "@/lib/seo/limits";
import type { PayAmount } from "./amounts";
import { cltHour, cltMonth, cltWeekOn, type CltWeek } from "./clt";
import { DEFAULT_SCHEDULE, payIn, type PayPeriod, type WorkSchedule } from "./convert";
import { LOCAL_AMOUNT_WORDS } from "./local-words";
import { payLocaleTag } from "./locale-tag";
import { usTakeHome } from "./us-tax";
import { frNetMeta } from "./fr-net-copy";

export const PAY_CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "BRL", "INR"] as const;
export type PayCurrency = (typeof PAY_CURRENCIES)[number];

// The currency each language's pages and calculator start in.
export const LOCALE_CURRENCY: Record<Locale, PayCurrency> = {
  en: "USD",
  es: "EUR",
  "pt-BR": "BRL",
  fr: "EUR",
  de: "EUR",
};

// What an hourly amount's page answers first. English searches ask about a year ("$25 an hour is how much a
// year"); the other languages are paid by the month and search for that ("20 reais a hora dá quanto no mês").
export const HOURLY_ANSWER: Record<Locale, "year" | "month"> = {
  en: "year",
  es: "month",
  "pt-BR": "month",
  fr: "month",
  de: "month",
};

// The full-time week each language's amount pages start from. France's legal week is 35 hours (151.67 a month).
const LOCALE_HOURS: Record<Locale, number> = { en: 40, es: 40, "pt-BR": 40, fr: 35, de: 40 };

export function scheduleFor(locale: Locale): WorkSchedule {
  return { ...DEFAULT_SCHEDULE, hoursPerWeek: LOCALE_HOURS[locale] };
}

const formats = new Map<string, Intl.NumberFormat>();

function numberFormat(locale: Locale, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let made = formats.get(key);
  if (!made) formats.set(key, (made = new Intl.NumberFormat(payLocaleTag(locale), options)));
  return made;
}

// Whole amounts without cents; hourly answers keep two places, as people quote them. Thousands are always grouped,
// so Spanish writes 1.500 € as Spain does (its CLDR rule leaves four digits ungrouped: 1500 €).
export function money(value: number, locale: Locale, cents = !Number.isInteger(value)): string {
  const digits = cents ? 2 : 0;
  return numberFormat(locale, {
    style: "currency",
    currency: LOCALE_CURRENCY[locale],
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: "always",
  }).format(value);
}

// A plain number (hours, an amount in an input) as the pay pages write it, so the calculator reads it back.
export function payNumber(value: number, locale: Locale): string {
  return numberFormat(locale, { useGrouping: "always" }).format(value);
}

export type AmountWords = Messages["salaryCalculator"]["amount"];

// A page's pay in each period on its language's week, and the hour, month and year its sentences quote: in
// Brazil the CLT's, the month by the hour on the legal week's divisor (src/features/salaries/lib/clt.ts).
type AmountFigures = {
  pay: Record<PayPeriod, number>;
  hour: number;
  month: number;
  year: number;
  clt?: CltWeek;
};

export function amountFigures(item: PayAmount, locale: Locale, on?: Date): AmountFigures {
  const pay = payIn(item.amount, item.period, scheduleFor(locale));
  if (locale !== "pt-BR") return { pay, hour: pay.hour, month: pay.month, year: pay.year };
  const clt = cltWeekOn(on);
  const month = item.period === "hour" ? cltMonth(item.amount, clt.divisor) : pay.month;
  return {
    pay,
    hour: item.period === "hour" ? item.amount : cltHour(month, clt.divisor),
    month,
    year: item.period === "year" ? item.amount : month * 12,
    clt,
  };
}

// The figure each page's title asks for: English asks an hour's pay by the year and the rest by the hour; the
// other languages ask an hour's and a year's pay by the month ("20 reais a hora dá quanto no mês").
function asked(item: PayAmount, locale: Locale): "hour" | "month" | "year" {
  if (item.period === "month") return "hour";
  if (locale === "en") return item.period === "hour" ? "year" : "hour";
  return "month";
}

export function amountValues(item: PayAmount, locale: Locale, on?: Date) {
  const figures = amountFigures(item, locale, on);
  const hour = money(figures.hour, locale, true);
  const month = money(figures.month, locale, false);
  const year = money(figures.year, locale, false);
  return {
    amount: money(item.amount, locale),
    answer: item.period === "hour" ? year : hour,
    hour,
    month,
    year,
    // Spain pays a year in 14: 12 months and two extra payments, in summer and at Christmas.
    pagas: money(figures.year / 14, locale, false),
    hours: String(figures.clt?.hours ?? scheduleFor(locale).hoursPerWeek),
    divisor: String(figures.clt?.divisor ?? ""),
    asked: { hour, month, year }[asked(item, locale)],
  };
}

const KEYS = {
  hour: {
    title: "titleHour",
    description: "descriptionHour",
    answer: "answerHour",
    label: "labelHour",
  },
  month: {
    title: "titleMonth",
    description: "descriptionMonth",
    answer: "answerMonth",
    label: "labelMonth",
  },
  year: {
    title: "titleYear",
    description: "descriptionYear",
    answer: "answerYear",
    label: "labelYear",
  },
} as const;

// A template from the language's own pay rules (src/features/salaries/lib/local-words.ts) before its translated one.
function template(t: AmountWords, locale: Locale, key: keyof AmountWords & string): string {
  const local = LOCAL_AMOUNT_WORDS[locale] as Record<string, string> | undefined;
  return local?.[key] ?? (t[key] as string);
}

export function amountLabel(t: AmountWords, item: PayAmount, locale: Locale): string {
  return fmt(t[KEYS[item.period].label], amountValues(item, locale));
}

// English descriptions quote the take-home after federal tax (src/features/salaries/lib/us-tax.ts), {usNet} and {usNetMonth}.
function usNetValues(item: PayAmount, locale: Locale): Record<string, string> {
  if (locale !== "en" || item.period === "month") return {};
  const net = usTakeHome(payIn(item.amount, item.period, scheduleFor(locale)).year);
  return { usNet: money(net.takeHome, locale, false), usNetMonth: money(net.month, locale, false) };
}

// The question a page asks (its h1), its title with the answer after the searched words ("$25 an hour is how
// much a year? $52,000"), without the brand where both don't fit a search result, and its sentences.
export function amountMeta(t: AmountWords, item: PayAmount, locale: Locale, on?: Date) {
  const values = { ...amountValues(item, locale, on), ...usNetValues(item, locale) };
  // France's monthly pages answer "2200 brut en net" (src/features/salaries/lib/fr-net-copy.ts).
  if (locale === "fr" && item.period === "month")
    return frNetMeta(item, values, (value) => money(value, locale, false));
  const keys = KEYS[item.period];
  const question = fmt(template(t, locale, keys.title), values);
  const title = `${question} ${values.asked}`;
  return {
    question,
    title,
    absoluteTitle: `${title}${TITLE_SUFFIX}`.length > SEO_LIMITS.title,
    description: fmt(template(t, locale, keys.description), values),
    answer: fmt(template(t, locale, keys.answer), values),
  };
}
