"use client";

import {
  memo,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from "react";
import { usePathname } from "next/navigation";
import { startApp } from "@/features/dashboard/components/start";
import { useAccountGate } from "@/features/account/components/account-gate";
import { useProTools } from "@/features/account/components/upgrade/pro-tools";
import { UpgradePromptHost } from "@/features/account/components/upgrade/upgrade-prompt";
import { refreshMe } from "@/features/account/components/use-me";
import { PauseOffscreenLoops } from "@/components/mascot/offscreen-loops";
import { useOttoLoadingScreen } from "@/components/mascot/otto-loading-screen";
import { StudioTour } from "@/features/onboarding/components/tour/studio-tour";
import { takeStepJump } from "@/features/tailor/components/jump";
import { useMessages } from "@/i18n/client";
import {
  useActiveReport,
  useStudioHydrated,
  useStudioStore,
  type StudioStep,
} from "@/features/resume/lib/store/resume-store";
import { preloadPdfRenderer } from "@/features/resume/lib/pdf/render";
import { useCloudSync, useFirstLoadPending } from "@/features/resume/lib/sync/use-cloud-sync";
import { FirstMatchesRedirect } from "@/features/onboarding/components/setup/first-matches-redirect";
import { preparePdf, printedResume } from "./download/pdf-cache";
import { usePageSize } from "./download/use-page-size";
import { createStepLoader, type StepLoader } from "./step-loader";
import {
  adjacentStep,
  hasTailoredCopy,
  resolveStep,
  stepsToPreload,
  type StepContext,
} from "./step-state";
import { StepSkeleton, StudioSkeleton } from "./studio-skeleton";
import { StudioStepper } from "./studio-stepper";
import { StudioTopBar } from "./studio-top-bar";
import { useAccountEmailPrefill } from "./use-account-email";
import { ReviewStep } from "./steps/review-step";
import { UploadStep } from "./steps/upload-step";

const LAZY_STEPS = {
  fix: createStepLoader(() => import("./steps/fix-step").then((m) => m.FixStep)),
  tailor: createStepLoader(() => import("./steps/tailor-step").then((m) => m.TailorStep)),
  download: createStepLoader(() => import("./steps/download-step").then((m) => m.DownloadStep)),
} satisfies Partial<Record<StudioStep, StepLoader<ComponentType>>>;

type LazyStep = keyof typeof LAZY_STEPS;
const isLazyStep = (step: StudioStep): step is LazyStep => Object.hasOwn(LAZY_STEPS, step);

const PRELOAD_DELAY_MS = 1_500;

export function StudioShell() {
  const hydrated = useStudioHydrated();
  const gate = useAccountGate();
  const { requireUser } = gate;
  const t = useMessages("studio");
  const pathname = usePathname();
  useLayoutEffect(() => {
    if ("ottoStart" in window) startApp(pathname, false);
  }, [pathname]);
  useCloudSync();
  useOttoLoadingScreen(useFirstLoadPending(), t.loading.resumes);
  useAccountEmailPrefill(t.accountEmailAdded);

  async function signIn() {
    if (await requireUser(t.signInReason)) void refreshMe();
  }

  return (
    <div className="flex min-h-dvh flex-col bg-(--page)">
      <StudioTopBar hydrated={hydrated} onSignIn={signIn} />
      <main
        id="main"
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-4 pb-16 sm:px-6 sm:pt-6"
      >
        {hydrated ? <StudioSteps /> : <StudioSkeleton />}
      </main>
      {gate.dialogs}
      <UpgradePromptHost />
      <PauseOffscreenLoops />
      <FirstMatchesRedirect note={t.firstMatches} />
    </div>
  );
}

function StudioSteps() {
  const hasResume = useStudioStore((s) =>
    s.activeId ? Object.hasOwn(s.resumes, s.activeId) : false,
  );
  const hasTailored = useStudioStore((s) => hasTailoredCopy(s.resumes, s.activeId));
  const applying = useStudioStore((s) =>
    s.activeId ? Boolean(s.resumes[s.activeId]?.tailor) : false,
  );
  const report = useActiveReport();
  const savedStep = useStudioStore((s) => s.step);
  const setStep = useStudioStore((s) => s.setStep);
  const steps = useMessages("studio").steps;
  const pro = useProTools();
  const pageSize = usePageSize();
  const context: StepContext = { hasResume, hasReport: report !== null, hasTailored };
  const step = resolveStep(savedStep, context);
  const next = adjacentStep(step, 1, context);
  const visibleStep = useDeferredValue(step);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef<StudioStep | null>(null);

  useEffect(() => {
    const previous = shownStep.current;
    shownStep.current = visibleStep;
    if (previous === null || previous === visibleStep) return;
    if (takeStepJump()) return;
    window.scrollTo({ top: 0 });
    if (document.activeElement?.closest("[popover]")) return;
    headingRef.current?.focus({ preventScroll: true });
  }, [visibleStep]);

  useEffect(() => {
    const steps = stepsToPreload(step, next).filter(isLazyStep);
    if (steps.length === 0) return;
    const timer = window.setTimeout(() => {
      for (const key of steps) void LAZY_STEPS[key].load().catch(() => {});
    }, PRELOAD_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [step, next]);

  // The pointer or the keyboard on the download step: its PDF starts before the press.
  function intent(target: StudioStep) {
    const { activeId, resumes } = useStudioStore.getState();
    const active = activeId ? resumes[activeId] : undefined;
    if (target !== "download" || step === "download" || !active) return;
    preloadPdfRenderer();
    // Before the plan is known the file could be made in a format the download step won't use.
    if (pro !== null) preparePdf(printedResume(active, pro), pageSize);
  }

  return (
    <>
      <StudioStepper
        step={step}
        context={context}
        applying={applying}
        onSelect={setStep}
        onIntent={intent}
      />
      <h1 ref={headingRef} tabIndex={-1} className="sr-only">
        {applying && visibleStep === "download" ? steps.apply : steps[visibleStep]}
      </h1>
      <div className="mt-6 flex-1 sm:mt-8">
        <ActiveStep step={visibleStep} />
      </div>
      <StudioTour step={visibleStep} />
    </>
  );
}

const ActiveStep = memo(function ActiveStep({ step }: { step: StudioStep }) {
  switch (step) {
    case "upload":
      return <UploadStep />;
    case "review":
      return <ReviewStep />;
    case "fix":
    case "tailor":
    case "download":
      return <LoadedStep key={step} loader={LAZY_STEPS[step]} />;
  }
});

function LoadedStep({ loader }: { loader: StepLoader<ComponentType> }) {
  const state = useSyncExternalStore(loader.subscribe, loader.getState, loader.getState);
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);

  useEffect(() => {
    if (loader.getState().status === "ready") return;
    let live = true;
    loader.load().catch((error: unknown) => {
      if (live) setFailure({ error });
    });
    return () => {
      live = false;
    };
  }, [loader]);

  if (failure) throw failure.error;
  if (state.status !== "ready") return <StepSkeleton />;
  const Step = state.value;
  return <Step />;
}
