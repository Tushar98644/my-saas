import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/components/site/routes";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import matchCheckEn from "@/i18n/messages/en/match-check";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";

export function ExtensionCta({ t = matchCheckEn }: { t?: MatchCheckMessages }) {
  const words = t.extension;
  return (
    // Phones can't install the extension, so the card shows from the sm width up.
    <div
      className={cn(
        "flex-col gap-3 rounded-2xl bg-surface-muted p-4 sm:p-6",
        CHROME_STORE_URL ? "hidden sm:flex" : "flex",
      )}
    >
      <p className="text-base/6 font-semibold text-ink">{words.title}</p>
      <p className="max-w-prose text-sm/6 text-muted">{words.body}</p>
      <Link
        className={buttonClasses({ className: "self-start" })}
        href={CHROME_STORE_URL ?? ROUTES.dashboardJobs}
        {...(CHROME_STORE_URL ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {words.cta}
        <ArrowRight />
      </Link>
    </div>
  );
}
