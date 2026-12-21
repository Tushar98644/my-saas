"use client";

// What a job shows in place of its apply link for guests and Free (src/features/jobs/lib/feed/paywall.ts empties the link on
// the server): "Unlock apply links — from $6". In the dashboard it opens the upgrade dialog; elsewhere it goes to
// the pricing page in the page's language.
import Link from "next/link";
import { Lock } from "lucide-react";
import { openUpgradePrompt } from "@/features/account/components/upgrade-prompt";
import { buttonClasses } from "@/components/ui/button";
import { ROUTES } from "@/components/site/routes";
import { PRO_FROM_USD } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import { useFormat, useLocale } from "@/i18n/client";
import { localizedPath } from "@/i18n/pages";
import { cn } from "@/lib/utils";

type Words = { unlock: string; unlockNote: string };

export function useUnlockLabel(t: Words): string {
  const format = useFormat();
  return fmt(t.unlock, {
    price: format.currency(PRO_FROM_USD, "USD", { trailingZeroDisplay: "stripIfInteger" }),
  });
}

export function UnlockApply({
  t,
  inApp = false,
  className,
}: {
  t: Words;
  // In the dashboard: the upgrade dialog, not a page change.
  inApp?: boolean;
  className?: string;
}) {
  const locale = useLocale();
  const label = useUnlockLabel(t);
  const classes = buttonClasses({
    variant: "secondary",
    size: "sm",
    className: cn("gap-1.5", className),
  });
  const body = (
    <>
      <Lock aria-hidden />
      {label}
    </>
  );
  return inApp ? (
    <button
      type="button"
      title={t.unlockNote}
      onClick={() => openUpgradePrompt("jobs")}
      className={classes}
    >
      {body}
    </button>
  ) : (
    <Link href={localizedPath(locale, ROUTES.pricing)} title={t.unlockNote} className={classes}>
      {body}
    </Link>
  );
}
