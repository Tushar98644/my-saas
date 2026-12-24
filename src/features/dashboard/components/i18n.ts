import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { DAY_MS, HOUR_MS, MINUTE_MS } from "@/lib/time";

export type DashboardMessages = Messages["dashboard"];
export type JobsMessages = Messages["jobs"];
export type ApplicationsMessages = Messages["applications"];
export type LettersMessages = Messages["letters"];

const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * DAY_MS],
  ["month", 30 * DAY_MS],
  ["week", 7 * DAY_MS],
  ["day", DAY_MS],
  ["hour", HOUR_MS],
  ["minute", MINUTE_MS],
];

const AUTO = { numeric: "auto" } as const;

export function relativeTime(
  format: Format,
  justNow: string,
  timestamp: number,
  now: number,
): string {
  const elapsed = now - timestamp;
  if (!Number.isFinite(elapsed) || elapsed < 45_000) return justNow;
  for (const [unit, size] of UNITS) {
    if (elapsed >= size) return format.relativeTime(-Math.floor(elapsed / size), unit, AUTO);
  }
  return format.relativeTime(-1, "minute", AUTO);
}

const SAME_YEAR = { month: "short", day: "numeric" } as const;
const OTHER_YEAR = { month: "short", day: "numeric", year: "numeric" } as const;

export function midSentence(format: Format, label: string): string {
  if (format.locale === "de") return label;
  return label.charAt(0).toLocaleLowerCase(format.locale) + label.slice(1);
}

export function formatDay(format: Format, timestamp: number, now: number): string {
  const sameYear = new Date(timestamp).getFullYear() === new Date(now).getFullYear();
  return format.date(timestamp, sameYear ? SAME_YEAR : OTHER_YEAR);
}
