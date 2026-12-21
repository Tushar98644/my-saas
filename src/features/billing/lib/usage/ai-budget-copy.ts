import type { UsagePeriod } from "@/config/plans";
import { resetDay, resetSentence, thisPeriod } from "@/features/billing/lib/usage/usage-copy";

export function budgetReachedText(
  period: UsagePeriod | null | undefined,
  timeZone?: string,
): string {
  const used = `You've used ${thisPeriod(period)}'s AI budget.`;
  if (period?.kind === "trial") return `${used} ${resetSentence(period, timeZone)}`;
  const day = resetDay(period, timeZone);
  return `${used} It resets ${day ? `on ${day}` : "when your plan renews"}.`;
}
