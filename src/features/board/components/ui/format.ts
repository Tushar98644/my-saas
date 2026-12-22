import type { Format } from "@/i18n/intl";
import type { Seniority } from "@/features/jobs/lib/types";
import type { BoardPay } from "../data/types";

// "2.7k", "120k", "1.5M": one decimal under ten, none above.
const brief = (n: number) => (n < 9.95 ? Math.round(n * 10) / 10 : Math.round(n));
const short = (n: number) =>
  n >= 999_500 ? `${brief(n / 1e6)}M` : n >= 1000 ? `${brief(n / 1000)}k` : String(n);
const SYMBOL: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
  JPY: "¥",
  AUD: "A$",
  CAD: "C$",
  SGD: "S$",
};

// "$120k–150k": the amount alone, the same in every language.
export function moneyText(pay: Pick<BoardPay, "min" | "max" | "currency">): string {
  const sign = SYMBOL[pay.currency];
  const [min, max] = [short(pay.min || pay.max), short(pay.max || pay.min)];
  const range = min === max ? max : `${min}–${max}`;
  return sign ? `${sign}${range}` : `${pay.currency} ${range}`;
}

// A year's pay is the bare amount.
const PER: Record<string, string> = {
  month: " a month",
  week: " a week",
  day: " a day",
  hour: " an hour",
};

export function payText(pay: BoardPay): string {
  return `${pay.from ? "From " : ""}${moneyText(pay)}${PER[pay.period] ?? ""}`;
}

export const LEVEL_LABEL: Record<Seniority, string> = {
  intern: "Intern",
  junior: "Junior",
  mid: "Mid-level",
  senior: "Senior",
  lead: "Lead and staff",
  director: "Director",
};

// A title's dash stays with the word before it, so a line never starts with one.
export function titleText(title: string): string {
  return title.replace(/ ([-\u2013\u2014|]) /g, "\u00a0$1 ");
}

// "Jul 2", with the year when it isn't this one: an open job can be years old.
export const shortDay = (format: Format, at: number, now = Date.now()) =>
  format.date(at, {
    month: "short",
    day: "numeric",
    year: new Date(at).getUTCFullYear() === new Date(now).getUTCFullYear() ? undefined : "numeric",
    timeZone: "UTC",
  });
