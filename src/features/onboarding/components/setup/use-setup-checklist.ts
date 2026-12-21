"use client";

import { useMemo } from "react";
import { useExtensionStatus } from "@/features/extension/components/use-extension-connection";
import { useWorkProfile } from "@/features/eligibility/components/use-work-profile";
import { undoToast } from "@/components/ui/undo-toast";
import { useMessages } from "@/i18n/client";
import type { Resume } from "@/features/resume/lib/schema";
import {
  checklistShows,
  ownResumes,
  setupItems,
  setupProgress,
  type SetupItem,
  type WeakLineTarget,
} from "@/features/onboarding/lib/checklist";
import { weakLineState, type WeakLineState } from "@/features/onboarding/lib/weak-line";
import { useResumeList } from "@/features/resume/lib/store/resume-store";
import { useFirstLoadPending } from "@/features/resume/lib/sync/use-cloud-sync";
import { useMatchesSeen } from "./matches-seen";
import { rememberWeakLine, setChecklistHidden, useAccountSetup } from "./use-account-setup";

export type SetupChecklist = {
  own: Resume[];
  items: SetupItem[];
  progress: { done: number; total: number };
  shown: boolean;
  weakLine: WeakLineState;
  hide: () => void;
  remember: (target: WeakLineTarget) => void;
};

// Null until every fact behind the ticks has loaded, so no row flips from to-do to done.
export function useSetupChecklist(): SetupChecklist | null {
  const work = useWorkProfile();
  const extension = useExtensionStatus();
  const setup = useAccountSetup();
  const resumes = useResumeList();
  const loadingResumes = useFirstLoadPending();
  const hidden = useMessages("workProfile").setupHidden;
  const own = useMemo(() => ownResumes(resumes), [resumes]);
  const userId = "userId" in setup ? setup.userId : null;
  const remembered = "weakLine" in setup ? setup.weakLine : null;
  const weakLine = useMemo(() => weakLineState(own, remembered), [own, remembered]);
  const matchesSeen = useMatchesSeen(userId);

  const settled =
    userId !== null &&
    extension !== "loading" &&
    !loadingResumes &&
    (work.status === "ready" || work.status === "error") &&
    (setup.status === "ready" || setup.status === "error");
  if (!settled || !userId) return null;

  const items = setupItems({
    ownResumes: own.length,
    work: work.status === "ready" ? { lookingFor: work.lookingFor } : null,
    extension: extension === "error" ? null : extension === "connected",
    matchesSeen,
  });
  const hiddenAt = "checklistHiddenAt" in setup ? setup.checklistHiddenAt : null;

  return {
    own,
    items,
    progress: setupProgress(items),
    shown: checklistShows(items, hiddenAt),
    weakLine,
    hide: () => {
      void setChecklistHidden(userId, true);
      undoToast({
        title: hidden.title,
        description: hidden.description,
        onUndo: () => void setChecklistHidden(userId, false),
      });
    },
    remember: (target) => rememberWeakLine(userId, target),
  };
}
