"use client";

import { useEffect, useRef, useState } from "react";
import { useAccountGate, useResumeAfterSignIn } from "@/features/account/components/account-gate";
import { patchMe } from "@/features/account/components/use-me";
import { PLANS, type UsageSnapshot } from "@/config/plans";
import { fmt } from "@/i18n/format";
import { api } from "@/lib/api/client";
import type { SummaryOption, SummaryRequestBody } from "@/lib/api/types";
import { EDIT_LABELS } from "@/features/resume/lib/store/resume-store";
import { gateProblem } from "../fix/ask-otto";
import { fixErrorMessage, problemMessage } from "../fix/fix-text";
import { useFixWords } from "../fix/fix-words";
import { CHAR_LIMITS } from "../limits";
import { editSection, getResume } from "../use-editor";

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
  const [help, setHelp] = useState<Help>(IDLE);
  const gateRef = useRef(gate);
  const requestRef = useRef(0);
  const busyRef = useRef(false);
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
          const problem = gateProblem(error);
          message = problem.kind === "limit" ? problemMessage(words, problem) : signInReason;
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
  };
}

export type SummaryFlow = ReturnType<typeof useSummaryHelp>;
