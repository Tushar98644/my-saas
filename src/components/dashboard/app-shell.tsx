"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { SessionUserProvider } from "@/components/account/session-user";
import { UpgradePromptHost } from "@/components/account/upgrade-prompt";
import { useMe, type Me } from "@/components/account/use-me";
import { PauseOffscreenLoops } from "@/components/mascot/offscreen-loops";
import { useOttoLoadingScreen } from "@/components/mascot/otto-loading-screen";
import { DashboardTour } from "@/components/onboarding/dashboard-tour";
import { RecapWarmup } from "@/components/recap/recap-warmup";
import { FirstMatchesRedirect } from "@/components/setup/first-matches-redirect";
import { ROUTES } from "@/components/site/routes";
import { lazyModule, useLazy, whenIdle } from "@/components/ui/lazy";
import { useMessages } from "@/i18n/client";
import { plantSeeds, type ApiSeeds } from "@/lib/api/seeds";
import type { SessionUser } from "@/lib/auth/types";
import { getQueryClient } from "@/lib/queries/client";
import { recallMatches } from "@/lib/queries/matches-memory";
import { useCloudSync, useFirstLoadPending } from "@/lib/sync/use-cloud-sync";
import { cn } from "@/lib/utils";
import { AskOtto } from "./ask-otto/ask-otto";
import { CommandPaletteHost } from "./command-palette-host";
import { FileDropOverlay } from "./file-drop-overlay";
import { MobileBar } from "./mobile-bar";
import { preloadAllPageCode } from "./page-code";
import { warmSharedReads } from "./prefetch";
import { Sidebar } from "./sidebar";
import { useStudioActions } from "./use-studio-actions";

// Draws nothing and only saves first-login guesses, so it can wait for an idle moment.
const setupDefaults = lazyModule(() => import("@/components/setup/setup-defaults"));

export function AppShell({
  initialUser,
  initialMe,
  seeds,
  className,
  children,
}: {
  initialUser: SessionUser;
  initialMe: Me | null;
  seeds?: ApiSeeds;
  className?: string;
  children: ReactNode;
}) {
  const { shell } = useMessages("dashboard");
  const router = useRouter();
  // Layout effects all run before the first passive effect, where every page's reads start.
  useLayoutEffect(() => {
    if (!seeds) return;
    plantSeeds(seeds);
    warmSharedReads(initialUser);
  }, [seeds, initialUser]);
  useLayoutEffect(() => recallMatches(getQueryClient(), initialUser.id), [initialUser.id]);
  useCloudSync(initialUser.id);
  useOttoLoadingScreen(useFirstLoadPending(initialUser.id), shell.loadingResumes);
  const { me, user, loading } = useMe();
  const actions = useStudioActions();
  const setup = useLazy(setupDefaults, false);

  // Once the first page settles, the other pages' parts load, so moving between pages never waits on code.
  useEffect(() => whenIdle(preloadAllPageCode), []);

  const signedOut = !loading && me !== null && me.user === null;
  useEffect(() => {
    if (signedOut) router.replace(ROUTES.home);
  }, [signedOut, router]);

  const current = user ?? initialUser;

  return (
    <SessionUserProvider userId={initialUser.id} plan={initialUser.plan} me={initialMe}>
      <div data-app-shell className={cn("flex min-h-dvh bg-surface-muted", className)}>
        <Sidebar user={current} me={me} actions={actions} />
        <div className="flex min-w-0 flex-1 flex-col bg-(--bg)">
          <MobileBar user={current} />
          <SheetFrame />
          <main
            id="main"
            className="mx-auto w-full max-w-[66rem] flex-1 px-4 pt-6 pb-16 sm:px-8 lg:px-12 lg:pt-16 lg:has-[[data-workspace]]:max-w-none lg:has-[[data-workspace]]:p-0 xl:has-[[data-wide]]:max-w-[96rem]"
          >
            {children}
          </main>
        </div>
        <AskOtto />
        <DashboardTour />
        <RecapWarmup userId={initialUser.id} />
        <FirstMatchesRedirect userId={initialUser.id} />
        {setup ? <setup.SetupDefaults /> : null}
        <CommandPaletteHost actions={actions} />
        <FileDropOverlay />
        <UpgradePromptHost />
        <PauseOffscreenLoops />
      </div>
    </SessionUserProvider>
  );
}

// From lg the page column reads as a raised sheet inset on the canvas: its rim and the canvas around it are painted over the page, so the window still scrolls.
function SheetFrame() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-y-0 right-0 left-60 z-20 hidden overflow-hidden lg:block"
    >
      <div className="absolute inset-y-2.5 right-2.5 left-0 rounded-[15px] shadow-[inset_0_0_0_1px_rgb(11_18_15/0.075),0_1px_2px_rgb(11_18_15/0.05),0_12px_32px_-14px_rgb(11_18_15/0.14),0_0_0_200vmax_var(--canvas)]" />
    </div>
  );
}
