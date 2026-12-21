"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { SessionUserProvider } from "@/features/account/components/sign-in/session-user";
import { UpgradePromptHost } from "@/features/account/components/upgrade/upgrade-prompt";
import { useMe, type Me } from "@/features/account/components/use-me";
import { PauseOffscreenLoops } from "@/components/mascot/offscreen-loops";
import { useOttoLoadingScreen } from "@/components/mascot/otto-loading-screen";
import { FirstMatchesRedirect } from "@/features/onboarding/components/setup/first-matches-redirect";
import { ROUTES } from "@/components/site/routes";
import { lazyModule, useLazy, whenIdle } from "@/components/ui/lazy";
import { useMessages } from "@/i18n/client";
import { plantSeeds, type ApiSeeds } from "@/lib/api/seeds";
import type { SessionUser } from "@/features/auth/lib/types";
import { getQueryClient } from "@/lib/queries/client";
import { recallMatches } from "@/lib/queries/matches-memory";
import { useCloudSync, useFirstLoadPending } from "@/features/resume/lib/sync/use-cloud-sync";
import { cn } from "@/lib/utils";
import { DashboardNav } from "./dashboard-nav";
import { FileDropOverlay } from "./file-drop-overlay";
import { preloadAllPageCode } from "./page-code";

// Draws nothing and only saves first-login guesses, so it can wait for an idle moment.
const setupDefaults = lazyModule(
  () => import("@/features/onboarding/components/setup/setup-defaults"),
);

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
    if (seeds) plantSeeds(seeds);
  }, [seeds]);
  useLayoutEffect(() => recallMatches(getQueryClient(), initialUser.id), [initialUser.id]);
  useCloudSync(initialUser.id);
  useOttoLoadingScreen(useFirstLoadPending(initialUser.id), shell.loadingResumes);
  const { me, loading } = useMe();
  const setup = useLazy(setupDefaults, false);

  // Once the first page settles, the other pages' parts load, so moving between pages never waits on code.
  useEffect(() => whenIdle(preloadAllPageCode), []);

  const signedOut = !loading && me !== null && me.user === null;
  useEffect(() => {
    if (signedOut) router.replace(ROUTES.home);
  }, [signedOut, router]);

  return (
    <SessionUserProvider userId={initialUser.id} plan={initialUser.plan} me={initialMe}>
      <div data-app-shell className={cn("flex min-h-dvh flex-col bg-(--bg)", className)}>
        <DashboardNav user={initialUser} />
        <main
          id="main"
          className="mx-auto w-full max-w-[77.5rem] flex-1 px-4 pt-6 pb-16 sm:px-8 lg:px-10 lg:pt-10 lg:has-[[data-workspace]]:max-w-none lg:has-[[data-workspace]]:p-0"
        >
          {children}
        </main>
        <FirstMatchesRedirect userId={initialUser.id} />
        {setup ? <setup.SetupDefaults /> : null}
        <FileDropOverlay />
        <UpgradePromptHost />
        <PauseOffscreenLoops />
      </div>
    </SessionUserProvider>
  );
}
