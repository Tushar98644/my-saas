"use client";

// What a job shows in place of its apply link for guests and Free (src/features/jobs/lib/match/paywall.ts empties the link on
// the server): "Unlock apply links — from $6", to the pricing page in the page's language.
import { ViewLink } from "@/features/dashboard/components/view-link";
import { Lock } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { ROUTES } from "@/components/site/routes";
import { PRO_FROM_USD } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import { useFormat, useLocale } from "@/i18n/client";
import { localizedPath } from "@/i18n/pages";

type Words = { unlock: string; unlockNote: string };

function useUnlockLabel(t: Words): string {
  const format = useFormat();
  return fmt(t.unlock, {
    price: format.currency(PRO_FROM_USD, "USD", { trailingZeroDisplay: "stripIfInteger" }),
  });
}

export function UnlockApply({ t }: { t: Words }) {
  const locale = useLocale();
  const label = useUnlockLabel(t);
  return (
    <ViewLink
      href={localizedPath(locale, ROUTES.pricing)}
      title={t.unlockNote}
      className={buttonClasses({ variant: "secondary", size: "sm", className: "gap-1.5" })}
    >
      <Lock aria-hidden />
      {label}
    </ViewLink>
  );
}
