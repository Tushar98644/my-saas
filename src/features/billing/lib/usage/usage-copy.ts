import type { UsagePeriod } from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";

const shortDate = (at: number, timeZone?: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone }).format(at);

export function resetDay(period: UsagePeriod | null | undefined, timeZone?: string): string | null {
  return period ? shortDate(period.resetsAt, timeZone) : null;
}

export function resetWhen(period: UsagePeriod | null | undefined, timeZone?: string): string {
  const day = resetDay(period, timeZone);
  if (!day) return "when your plan renews";
  return period?.renews ? `on ${day}, when your plan renews` : `on ${day}`;
}

export function resetSentence(period: UsagePeriod | null | undefined, timeZone?: string): string {
  return `They reset ${resetWhen(period, timeZone)}.`;
}

export type UsageWords = Messages["app"]["usage"];

// The lines above in the reader's language; English reads exactly as they do.
export function usageCopy(words: UsageWords, format: Format) {
  const when = (period: UsagePeriod | null | undefined) => {
    if (!period) return words.renews;
    const day = format.date(period.resetsAt, { month: "short", day: "numeric" });
    return fmt(period.renews ? words.onDayRenews : words.onDay, { day });
  };
  return {
    resetWhen: when,
    resetSentence: (period: UsagePeriod | null | undefined) =>
      fmt(words.reset, { when: when(period) }),
  };
}
