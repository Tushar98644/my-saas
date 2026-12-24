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

export const LOCALE_CURRENCY: Record<Locale, PayCurrency> = {
  en: "USD",
  es: "EUR",
  "pt-BR": "BRL",
  fr: "EUR",
  de: "EUR",
};

export const HOURLY_ANSWER: Record<Locale, "year" | "month"> = {
  en: "year",
  es: "month",
  "pt-BR": "month",
  fr: "month",
  de: "month",
};

// France's legal week is 35 hours (151.67 a month).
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

// Always grouped: Spain writes 1.500 €, but its CLDR rule leaves four digits ungrouped (1500 €).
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

export function payNumber(value: number, locale: Locale): string {
  return numberFormat(locale, { useGrouping: "always" }).format(value);
}

export type AmountWords = Messages["salaryCalculator"]["amount"];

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

function asked(item: PayAmount, locale: Locale): "hour" | "month" | "year" {
  if (item.period === "month") return "hour";
  if (locale === "en") return item.period === "hour" ? "year" : "hour";
  return "month";
}

function amountValues(item: PayAmount, locale: Locale, on?: Date) {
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
    // Spain pays a year in 14: 12 months and two extra payments.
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

function template(t: AmountWords, locale: Locale, key: keyof AmountWords & string): string {
  const local = LOCAL_AMOUNT_WORDS[locale] as Record<string, string> | undefined;
  return local?.[key] ?? (t[key] as string);
}

export function amountLabel(t: AmountWords, item: PayAmount, locale: Locale): string {
  return fmt(t[KEYS[item.period].label], amountValues(item, locale));
}

function usNetValues(item: PayAmount, locale: Locale): Record<string, string> {
  if (locale !== "en" || item.period === "month") return {};
  const net = usTakeHome(payIn(item.amount, item.period, scheduleFor(locale)).year);
  return { usNet: money(net.takeHome, locale, false), usNetMonth: money(net.month, locale, false) };
}

export function amountMeta(t: AmountWords, item: PayAmount, locale: Locale, on?: Date) {
  const values = { ...amountValues(item, locale, on), ...usNetValues(item, locale) };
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
