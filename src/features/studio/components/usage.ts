import type { UsagePeriod } from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";

// features/billing/lib/usage/usage-copy's sentences in the page's language; English reads the same as there.
type Usage = Messages["studio"]["usage"];

export function resetWhenIn(
  t: Usage,
  format: Format,
  period: UsagePeriod | null | undefined,
): string {
  if (!period) return t.whenRenews;
  const day = format.date(period.resetsAt, { month: "short", day: "numeric" });
  return fmt(period.renews ? t.onDayRenews : t.onDay, { day });
}

export function resetSentenceIn(
  t: Usage,
  format: Format,
  period: UsagePeriod | null | undefined,
): string {
  return fmt(t.reset, { when: resetWhenIn(t, format, period) });
}
