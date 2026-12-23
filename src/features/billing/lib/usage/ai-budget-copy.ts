import type { UsagePeriod } from "@/config/plans";
import { resetDay } from "@/features/billing/lib/usage/usage-copy";

export function budgetReachedText(
  period: UsagePeriod | null | undefined,
  timeZone?: string,
): string {
  const day = resetDay(period, timeZone);
  return `You've used this month's AI budget. It resets ${day ? `on ${day}` : "when your plan renews"}.`;
}
