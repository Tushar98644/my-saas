"use client";

import Link from "next/link";
import { useMe } from "@/features/account/components/use-me";
import { IntentLink } from "@/components/site/intent-link";
import { OttoMark } from "@/components/site/otto-mark";
import { ROUTES } from "@/components/site/routes";
import { Skeleton } from "@/components/ui/skeleton";
import { BRAND } from "@/config/brand";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { AccountMenu } from "./account-menu";
import { HistoryControls } from "./history/history-controls";
import { ResumeSwitcher } from "./resume-switcher";
import { SaveStatus } from "./save-status";

export type StudioTopBarProps = {
  hydrated: boolean;
  onSignIn: () => void;
};

export function StudioTopBar({ hydrated, onSignIn }: StudioTopBarProps) {
  const activeId = useStudioStore((s) => s.activeId);
  const t = useMessages("studio");
  // The proxy redirects "/" only on full loads; a client-side move would show the sales page.
  const { user } = useMe();
  // A guest's way home is rare from here, so the sales page loads on intent, not with the studio.
  const HomeLink = user ? Link : IntentLink;
  return (
    <header className="sticky top-0 z-30 bg-(--page)">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 sm:h-16 sm:gap-4 sm:px-6">
        <HomeLink
          href={user ? ROUTES.dashboard : ROUTES.home}
          aria-label={fmt(t.topBar.home, { brand: BRAND.name })}
          className="flex h-11 shrink-0 items-center gap-2 rounded-lg pr-1"
        >
          <OttoMark className="size-8" />
          <span className="hidden font-display text-xl/none font-medium tracking-tight text-ink sm:inline">
            {BRAND.name}
          </span>
        </HomeLink>
        <div className="flex min-w-0 flex-1">
          {hydrated ? <ResumeSwitcher /> : <Skeleton className="h-11 w-40 rounded-lg" />}
        </div>
        {hydrated ? (
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <SaveStatus resumeId={activeId} />
            <HistoryControls resumeId={activeId} />
          </div>
        ) : null}
        <AccountMenu onSignIn={onSignIn} />
      </div>
    </header>
  );
}
