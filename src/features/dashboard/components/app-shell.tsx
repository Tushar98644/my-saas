"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { UpgradePromptHost } from "@/features/account/components/upgrade/upgrade-prompt";
import { useMe } from "@/features/account/components/use-me";
import { PauseOffscreenLoops } from "@/components/mascot/offscreen-loops";
import { useOttoLoadingScreen } from "@/components/mascot/otto-loading-screen";
import { FirstMatchesRedirect } from "@/features/onboarding/components/setup/first-matches-redirect";
import { ROUTES } from "@/components/site/routes";
import { lazyModule, useLazy, whenIdle } from "@/components/ui/lazy";
import { useMessages } from "@/i18n/client";
import { getQueryClient } from "@/lib/queries/client";
import { recallMatches } from "@/lib/queries/matches-memory";
import { useCloudSync, useFirstLoadPending } from "@/features/resume/lib/sync/use-cloud-sync";
import { cn } from "@/lib/utils";
import { DashboardNav } from "./dashboard-nav";
import { FileDropOverlay } from "./file-drop-overlay";
import type { ExampleLinks } from "./library/start-more";
import { preloadAllPageCode } from "./page-code";
import { startApp } from "./start";
import { Views } from "./views";

// Draws nothing and only saves first-login guesses, so it can wait for an idle moment.
const setupDefaults = lazyModule(
  () => import("@/features/onboarding/components/setup/setup-defaults"),
);

export function AppShell({
  examples,
  className,
  children,
}: {
  examples: ExampleLinks;
  className?: string;
  children: ReactNode;
}) {
  const { shell } = useMessages("dashboard");
  const router = useRouter();
  const pathname = usePathname();
  // Layout effects all run before the first passive effect, where every page's reads start.
  useLayoutEffect(() => startApp(pathname), [pathname]);
  const { me, user, loading } = useMe();
  const userId = user?.id ?? null;
  useLayoutEffect(() => {
    if (userId) recallMatches(getQueryClient(), userId);
  }, [userId]);
  useCloudSync();
  useOttoLoadingScreen(useFirstLoadPending() && userId !== null, shell.loadingResumes);
  const setup = useLazy(setupDefaults, false);

  // Once the first page settles, the other pages' parts load, so moving between pages never waits on code.
  useEffect(() => whenIdle(preloadAllPageCode), []);

  const signedOut = !loading && me !== null && user === null;
  const wasIn = useRef(false);
  useEffect(() => {
    if (userId) wasIn.current = true;
    if (!signedOut) return;
    if (wasIn.current) router.replace(ROUTES.home);
    else {
      // A dead cookie goes through /api/auth/expired, which clears it.
      const next = `${window.location.pathname}${window.location.search}`;
      window.location.replace(`/api/auth/expired?next=${encodeURIComponent(next)}`);
    }
  }, [userId, signedOut, router]);

  return (
    <div data-app-shell className={cn("flex min-h-dvh flex-col bg-(--bg)", className)}>
      <DashboardNav />
      <main
        id="main"
        className="mx-auto w-full max-w-340 flex-1 px-4 pt-6 pb-16 sm:px-8 lg:px-10 lg:pt-10"
      >
        <Views examples={examples}>{children}</Views>
      </main>
      <FirstMatchesRedirect />
      {setup ? <setup.SetupDefaults /> : null}
      <FileDropOverlay />
      <UpgradePromptHost />
      <PauseOffscreenLoops />
    </div>
  );
}
