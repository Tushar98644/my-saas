"use client";

import { useEffect, useRef, useState } from "react";
import { useAccountGate, useResumeAfterSignIn } from "@/features/account/components/account-gate";
import { patchMe, useMe } from "@/features/account/components/use-me";
import { PLANS, type UsageSnapshot } from "@/config/plans";
import { fmt } from "@/i18n/format";
import { api, isApiError, isBudgetReached } from "@/lib/api/client";
import type { SummaryOption, SummaryRequestBody } from "@/lib/api/types";
import { EDIT_LABELS } from "@/features/resume/lib/store/resume-store";
import { fixErrorMessage, problemMessage } from "./fix-text";
import { useFixWords } from "./fix-words";
import { CHAR_LIMITS } from "./limits";
import { editSection, getResume } from "./use-editor";

type Mode = SummaryRequestBody["mode"];

export type Ready = {
  status: "ready";
  mode: Mode;
  options: SummaryOption[];
  demo: boolean;
  usage: UsageSnapshot;
  original: string;
  editing: { index: number; draft: string } | null;
};

export type Help =
  | { status: "idle" }
  | { status: "loading"; mode: Mode }
  | { status: "failed"; mode: Mode; message: string }
  | Ready;

const IDLE: Help = { status: "idle" };

export function sameText(a: string, b: string): boolean {
  return a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
}

export function useSummaryHelp(resumeId: string, focusInput: () => void) {
  const gate = useAccountGate();
  const { me, user } = useMe();
  const [help, setHelp] = useState<Help>(IDLE);
  const gateRef = useRef(gate);
  const requestRef = useRef(0);
  const busyRef = useRef(false);
  const limit = me?.usage?.fix.limit ?? PLANS.free.limits.fix;
  const words = useFixWords();
  const signInReason = fmt(words.t.summary.signIn, { count: PLANS.free.limits.fix });

  useEffect(() => {
    gateRef.current = gate;
  });

  async function ask(mode: Mode) {
    const resume = getResume(resumeId);
    if (!resume || busyRef.current) return;
    busyRef.current = true;
    try {
      const signedIn = await gateRef.current
        .requireUser(signInReason, { kind: `summary:${resumeId}`, ids: { mode } })
        .catch(() => false);
      if (!signedIn) return;
      const id = ++requestRef.current;
      const original = resume.summary;
      setHelp({ status: "loading", mode });
      const body: SummaryRequestBody =
        mode === "write" ? { mode, resume } : { mode, summary: original };
      try {
        const response = await api.summary(body);
        patchMe({ usage: response.usage });
        if (id !== requestRef.current) return;
        const { options } = response.result;
        const demo = response.demo === true;
        setHelp({
          status: "ready",
          mode,
          options,
          demo,
          usage: response.usage,
          original,
          editing: null,
        });
      } catch (error) {
        if (id !== requestRef.current) return;
        let message = fixErrorMessage(error, words.otto);
        if (gateRef.current.handleApiError(error, "fix")) {
          const limited = { kind: "limit", budget: isBudgetReached(error) } as const;
          message =
            isApiError(error, "limit_reached") || isApiError(error, "upgrade_required")
              ? problemMessage(words, limited, limit, false, me?.period, user?.plan)
              : signInReason;
        }
        setHelp({ status: "failed", mode, message });
      }
    } finally {
      busyRef.current = false;
    }
  }

  useResumeAfterSignIn(`summary:${resumeId}`, ({ mode }) => {
    if (mode === "write" || mode === "improve") void ask(mode);
  });

  function close() {
    requestRef.current += 1;
    setHelp(IDLE);
    focusInput();
  }

  function apply(text: string) {
    const summary = text.trim().slice(0, CHAR_LIMITS.summary);
    if (!summary) return;
    editSection(resumeId, "summary", (resume) => ({ ...resume, summary }), {
      label: EDIT_LABELS.summary,
    });
    close();
  }

  function setEditing(editing: Ready["editing"]) {
    setHelp((current) => (current.status === "ready" ? { ...current, editing } : current));
  }

  return {
    help,
    ask,
    close,
    apply,
    setEditing,
    dialogs: gate.dialogs,
    plan: user?.plan,
    period: me?.period ?? null,
    trial: me?.billing.trial !== false,
  };
}

export type SummaryFlow = ReturnType<typeof useSummaryHelp>;
