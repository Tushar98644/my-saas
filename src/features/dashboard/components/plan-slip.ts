import { isTrialing } from "@/config/plans";
import type { SessionUser } from "@/features/auth/lib/types";
import type { Format } from "@/i18n/intl";
import type { PluralForms } from "@/i18n/types";

const DAY_MS = 24 * 60 * 60 * 1000;

// "7 days left" while a trial runs, or null; the clock reads 0 until the page has hydrated.
export function trialLeft(
  user: Pick<SessionUser, "plan" | "trialEndsAt">,
  now: number,
  copy: { daysLeft: PluralForms; endsToday: string },
  format: Format,
): string | null {
  if (!isTrialing(user) || user.trialEndsAt == null || now <= 0) return null;
  const days = Math.ceil((user.trialEndsAt - now) / DAY_MS);
  return days > 0 ? format.plural(copy.daysLeft, days) : copy.endsToday;
}
