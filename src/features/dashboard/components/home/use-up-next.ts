"use client";

import { useMemo } from "react";
import {
  useSetupChecklist,
  type SetupChecklist,
} from "@/features/onboarding/components/setup/use-setup-checklist";
import { loadDraft, loadResult } from "@/features/tailor/components/session";
import { useNow } from "@/features/studio/components/use-now";
import { useResumeList, useStudioStore } from "@/features/resume/lib/store/resume-store";
import { useApplications } from "@/features/applications/components/use-applications";
import { fixTarget, nextSteps, type NextStep } from "./next-steps";
import { tailorSource, unfinishedTailor } from "./tailor-draft";

export type UpNext = {
  steps: NextStep[];
  setup: SetupChecklist | null;
  remember: SetupChecklist["remember"];
};

export function useUpNext(): UpNext | null {
  const checklist = useSetupChecklist();
  const resumes = useResumeList();
  const activeId = useStudioStore((s) => s.activeId);
  const applications = useApplications();
  const now = useNow();
  const own = useMemo(() => checklist?.own ?? [], [checklist?.own]);
  const ready = checklist !== null && applications.status !== "loading" && now > 0;

  const setupLine =
    checklist?.shown && checklist.weakLine.status === "open" ? checklist.weakLine.target : null;
  const fix = useMemo(() => (ready ? fixTarget(own, setupLine) : null), [ready, own, setupLine]);
  // The tailor draft lives in this tab's session storage, read only once the page is on the client.
  const tailor = useMemo(() => {
    if (!ready) return null;
    const source = tailorSource(resumes, activeId);
    if (!source || !own.some((resume) => resume.id === source.id)) return null;
    return unfinishedTailor({ source, draft: loadDraft(), last: loadResult(source.id) });
  }, [ready, resumes, own, activeId]);

  if (!ready) return null;
  const setup = checklist.shown ? checklist : null;
  return {
    steps: nextSteps({
      now,
      ownResumes: own.length,
      applications: applications.status === "ready" ? applications.items : [],
      fix,
      tailor,
      setup: setup ? { items: setup.items } : null,
    }),
    setup,
    remember: checklist.remember,
  };
}
