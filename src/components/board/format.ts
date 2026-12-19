import { formatFor } from "@/i18n/intl";
import type { Seniority } from "@/lib/job-feed/types";
import type { BoardPay, Workplace } from "./types";

const short = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));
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
  const range =
    pay.min && pay.max && pay.min !== pay.max
      ? `${short(pay.min)}–${short(pay.max)}`
      : short(pay.max || pay.min);
  return sign ? `${sign}${range}` : `${pay.currency} ${range}`;
}

export function payText(pay: BoardPay): string {
  const per =
    pay.period === "year"
      ? ""
      : pay.period === "month"
        ? " a month"
        : pay.period === "hour"
          ? " an hour"
          : "";
  return `${moneyText(pay)}${per}`;
}

export function ago(iso: string, now = Date.now()): string {
  const minutes = Math.max(1, Math.round((now - Date.parse(iso)) / 60_000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

export const LEVEL_LABEL: Record<Seniority, string> = {
  intern: "Intern",
  junior: "Junior",
  mid: "Mid-level",
  senior: "Senior",
  lead: "Lead and staff",
  director: "Director",
};

export const WORKPLACE_LABEL: Record<Workplace, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

// The board's copy is English for now, so its numbers are too.
export const nf = { format: formatFor("en").number };

// A title's dash stays with the word before it, so a line never starts with one.
export function titleText(title: string): string {
  return title.replace(/ ([-\u2013\u2014|]) /g, "\u00a0$1 ");
}
