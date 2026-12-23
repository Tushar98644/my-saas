"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { useAccountGate } from "@/features/account/components/account-gate";
import {
  copiesFullText,
  noRoomForTailoredCopy,
} from "@/features/account/components/upgrade/pro-tools";
import { useMe } from "@/features/account/components/use-me";
import type { OttoLines } from "@/components/mascot/lines";
import { useOtto } from "@/components/mascot/use-otto";
import type { UsagePeriod } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import { isApiError, isBudgetReached, isCopiesFull } from "@/lib/api/client";
import type { Resume } from "@/features/resume/lib/schema";
import { fixErrorMessage } from "@/features/studio/components/editor/fix/fix-text";
import { sameJob, sameRun, type SavedResult, type TailorDraft } from "./session";
import {
  cancelTailorTask,
  forgetTailorTask,
  startTailorTask,
  tailorTaskFor,
  type TailorTask,
} from "./tailor-task";

export const MIN_POST_CHARS = 80;

export const compareActionKind = (sourceId: string) => `compare:${sourceId}`;

export type ResultPatch = Partial<Pick<SavedResult, "choices" | "letter" | "copyId">>;

export type TailorRun = {
  last: SavedResult | null;
  loading: boolean;
  startedAt: number | null;
  error: string | null;
  cancelled: boolean;
  start: (job: TailorDraft) => Promise<void>;
  cancel: () => void;
  update: (id: string, patch: ResultPatch) => void;
  signIn: () => Promise<boolean>;
  dialogs: ReactNode;
};

function errorMessage(
  t: Messages["studioTailor"]["errors"],
  error: unknown,
  tailorLimit: number | undefined,
  period: UsagePeriod | null | undefined,
  otto: OttoLines,
): string {
  if (isBudgetReached(error)) return otto.budget(period);
  if (isApiError(error, "limit_reached")) return otto.limit.reached("tailor", tailorLimit, period);
  if (isApiError(error, "unauthorized")) return t.signedOut;
  if (isApiError(error, "ai_refused")) return t.refused;
  if (isApiError(error, "bad_request")) return t.badPost;
  return fixErrorMessage(error, otto);
}

// `opened`: the job the step opens on and the result kept for this resume (opening.ts).
export function useTailorRun(
  source: Resume,
  opened: { draft: TailorDraft; last: SavedResult | null },
): TailorRun {
  const gate = useAccountGate();
  const { me } = useMe();
  // A run started before this workspace mounted (the step was left, or the page reloaded) is adopted, for its own job.
  const [task, setTask] = useState(() => {
    const running = tailorTaskFor(source);
    return running && sameJob(running.job, opened.draft) ? running : null;
  });
  const [last, setLast] = useState<SavedResult | null>(() => task?.done ?? opened.last);
  const [error, setError] = useState<string | null>(null);
  const [cancelled, setCancelled] = useState(false);
  const busy = useRef(false);
  const t = useMessages("studioTailor").errors;
  const otto = useOtto();

  const signIn = () =>
    gate.requireUser(otto.signIn.reason("tailor"), { kind: compareActionKind(source.id) });

  function report(caught: unknown) {
    if (isCopiesFull(caught)) setError(copiesFullText());
    else if (!gate.handleApiError(caught, "tailor"))
      setError(errorMessage(t, caught, me?.usage?.tailor.limit, me?.period, otto));
  }

  const settle = useEffectEvent(
    (settled: TailorTask, saved: SavedResult | null, caught: unknown) => {
      forgetTailorTask(source.id, settled);
      setTask(null);
      if (saved) setLast(saved);
      // Only a run picked up after a reload gets not_found, when the server kept no answer for it.
      else if (!isApiError(caught, "not_found")) report(caught);
    },
  );

  useEffect(() => {
    if (!task) return;
    let live = true;
    task.promise.then(
      (saved) => {
        if (live) settle(task, saved, null);
      },
      (caught: unknown) => {
        if (live) settle(task, null, caught);
      },
    );
    return () => {
      live = false;
    };
  }, [task]);

  async function start(job: TailorDraft) {
    if (busy.current || (task && sameJob(task.job, job))) return;
    if (last && sameRun(last, source, job)) {
      setError(null);
      return;
    }
    busy.current = true;
    setError(null);
    setCancelled(false);
    try {
      if (!(await signIn())) return;
      if (noRoomForTailoredCopy()) {
        setError(copiesFullText());
        return;
      }
      // The last job's result goes the moment another one starts.
      setLast(null);
      setTask(startTailorTask(source, job));
    } catch (caught) {
      report(caught);
    } finally {
      busy.current = false;
    }
  }

  const update = useCallback(
    (id: string, patch: ResultPatch) =>
      setLast((current) => (current?.id === id ? { ...current, ...patch } : current)),
    [],
  );

  return {
    last,
    loading: task !== null && task.done === null,
    startedAt: task?.startedAt ?? null,
    error,
    cancelled,
    start,
    cancel: () => {
      if (!task || task.done) return;
      cancelTailorTask(source.id, task);
      setTask(null);
      setCancelled(true);
    },
    update,
    signIn,
    dialogs: gate.dialogs,
  };
}
