"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAccountGate, useResumeAfterSignIn } from "@/features/account/components/account-gate";
import { meSnapshot, refreshMe } from "@/features/account/components/use-me";
import { useOtto } from "@/components/mascot/use-otto";
import { toast } from "@/components/ui/toast";
import { undoToast } from "@/components/ui/undo-toast";
import { PLANS, type Feature } from "@/config/plans";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { EDIT_LABELS, useStudioStore } from "@/features/resume/lib/store/resume-store";
import { countText } from "@/features/studio/components/count";
import { askOtto, type Asked } from "./ask-otto";
import {
  applyFixes,
  canAccept,
  FIX_ALL_AT_ONCE,
  needsYou,
  patchItem,
  planFixAll,
  readyPatch,
  stopWaiting,
  type FixAllItem,
} from "./fix-all";
import { weakLines } from "./fix-queue";
import { buildAnswers, type FixAnswer, type FixProblem } from "./fix-text";
import { flashLine } from "./line-flash";
import { lintOf } from "../lint-cache";
import { editResume, getResume } from "../use-editor";

export type FixAllStop = FixProblem | { kind: "user" };

export type FixAllState = {
  open: boolean;
  items: FixAllItem[];
  capped: number;
  stop: FixAllStop | null;
};

type Upsell = { open: boolean; feature?: Feature; reason?: string };

type Run = { halted: boolean };

const CLOSED: FixAllState = { open: false, items: [], capped: 0, stop: null };
const NO_IDS: ReadonlySet<string> = new Set();

function fixesLeft(): number | null {
  const usage = meSnapshot().me?.usage?.fix;
  return usage ? Math.max(0, usage.limit - usage.used) : null;
}

export function useFixAll(resumeId: string) {
  const gate = useAccountGate();
  const { toasts: t, withPro } = useMessages("studioEditor").all;
  const format = useFormat();
  const [state, setState] = useState<FixAllState>(CLOSED);
  const [upsell, setUpsell] = useState<Upsell>({ open: false });
  const otto = useOtto();
  const gateRef = useRef(gate);
  const ottoRef = useRef(otto);
  const sessionRef = useRef(0);
  const runRef = useRef<Run>({ halted: true });
  const startingRef = useRef(false);

  useEffect(() => {
    gateRef.current = gate;
    ottoRef.current = otto;
  });

  const update = useCallback((bulletId: string, patch: Partial<FixAllItem>) => {
    setState((current) => ({ ...current, items: patchItem(current.items, bulletId, patch) }));
  }, []);

  const halt = useCallback((problem: FixProblem, bulletId: string) => {
    runRef.current.halted = true;
    setState((current) => ({
      ...current,
      stop: problem,
      items: stopWaiting(current.items, new Set([bulletId])),
    }));
  }, []);

  // Answers from a closed or restarted session are dropped.
  const ask = useCallback(
    async (item: FixAllItem, answers: readonly FixAnswer[]): Promise<Asked | null> => {
      const session = sessionRef.current;
      const lang = getResume(resumeId)?.lang;
      const asked = await askOtto(
        { bullet: item.text, role: item.role, answers, lang },
        gateRef,
        ottoRef,
      );
      return sessionRef.current === session ? asked : null;
    },
    [resumeId],
  );

  // Reads one line and writes the answer into its row; false when no other line should be asked for.
  const readLine = useCallback(
    async (item: FixAllItem): Promise<boolean> => {
      const { bulletId } = item;
      update(bulletId, { status: "working", message: null });
      const asked = await ask(item, []);
      if (!asked) return false;
      if ("response" in asked) {
        update(bulletId, readyPatch(asked.response.result));
        return true;
      }
      const { problem } = asked;
      if (asked.halt) halt(problem, bulletId);
      else {
        update(bulletId, {
          status: "failed",
          message: problem.kind === "error" ? problem.message : null,
        });
      }
      return !asked.halt;
    },
    [ask, halt, update],
  );

  // Each run has its own stop flag, so a resumed run never shares a queue with a stopped one.
  const run = useCallback(
    async (items: readonly FixAllItem[]) => {
      const control: Run = { halted: false };
      runRef.current = control;
      const queue = [...items];
      const worker = async () => {
        for (let item = queue.shift(); item; item = queue.shift()) {
          if (control.halted) return;
          if (!(await readLine(item))) {
            control.halted = true;
            return;
          }
        }
      };
      await Promise.all(Array.from({ length: FIX_ALL_AT_ONCE }, worker));
    },
    [readLine],
  );

  const begin = useCallback(async () => {
    if (startingRef.current) return;
    startingRef.current = true;
    try {
      const signedIn = await gateRef.current
        .requireUser(ottoRef.current.signIn.reason("fix"), { kind: `fix-all:${resumeId}` })
        .catch(() => false);
      if (!signedIn) return;
      if (!meSnapshot().me?.user) await refreshMe();
      const plan = meSnapshot().me?.user?.plan ?? null;
      const left = fixesLeft();
      if (plan === "free" || left === 0) {
        setUpsell({
          open: true,
          feature: "fix",
          reason: left === 0 ? undefined : fmt(withPro, { count: PLANS.free.limits.fix }),
        });
        return;
      }
      const resume = getResume(resumeId);
      const lines = resume ? weakLines(resume, lintOf(resume).byBullet) : [];
      if (lines.length === 0) {
        toast({ title: t.allGood, description: t.allGoodNote });
        return;
      }
      const { items, capped } = planFixAll(lines, left);
      sessionRef.current += 1;
      setState({ open: true, items, capped, stop: null });
      void run(items.filter((item) => item.status === "waiting"));
    } finally {
      startingRef.current = false;
    }
  }, [resumeId, run, t, withPro]);

  const start = useCallback(() => void begin(), [begin]);

  useResumeAfterSignIn(`fix-all:${resumeId}`, start);

  const close = useCallback(() => {
    sessionRef.current += 1;
    runRef.current.halted = true;
    setState(CLOSED);
  }, []);

  const stop = useCallback(() => {
    runRef.current.halted = true;
    setState((current) => ({
      ...current,
      stop: current.stop ?? { kind: "user" },
      items: stopWaiting(current.items, NO_IDS),
    }));
  }, []);

  function fixRest() {
    const rest = state.items.filter((item) => item.status === "stopped");
    if (rest.length === 0) return;
    const ids = new Set(rest.map((item) => item.bulletId));
    setState((current) => ({
      ...current,
      stop: null,
      items: current.items.map((item) =>
        ids.has(item.bulletId) ? { ...item, status: "waiting", message: null } : item,
      ),
    }));
    void run(rest);
  }

  const itemOf = (bulletId: string) => state.items.find((item) => item.bulletId === bulletId);

  function retry(bulletId: string) {
    const item = itemOf(bulletId);
    if (item?.status === "failed") void readLine(item);
  }

  async function refine(bulletId: string) {
    const item = itemOf(bulletId);
    if (!item?.result || item.status !== "ready" || item.refining) return;
    const answers = buildAnswers(item.result.questions, item.answers);
    if (answers.length === 0) return;
    update(bulletId, { refining: true });
    const asked = await ask(item, answers);
    if (!asked) return;
    if ("response" in asked) {
      update(bulletId, readyPatch(asked.response.result));
      return;
    }
    update(bulletId, { refining: false });
    if (asked.problem.kind === "error") toast({ title: asked.problem.message, variant: "error" });
  }

  function setAnswer(bulletId: string, index: number, value: string) {
    setState((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.bulletId === bulletId
          ? { ...item, answers: item.answers.map((answer, i) => (i === index ? value : answer)) }
          : item,
      ),
    }));
  }

  function setDraft(bulletId: string, draft: string | null) {
    update(bulletId, { draft });
  }

  function reject(bulletId: string, rejected: boolean) {
    update(bulletId, { decision: rejected ? "rejected" : "open" });
  }

  function accept(bulletId: string) {
    const item = itemOf(bulletId);
    const resume = getResume(resumeId);
    if (!item || !resume || !canAccept(item)) return;
    if (applyFixes(resume, [item]).applied.length === 0) {
      toast({ title: t.lineChanged, description: t.newerStays });
      update(bulletId, { decision: "rejected" });
      return;
    }
    editResume(resumeId, (current) => applyFixes(current, [item]).resume, {
      label: EDIT_LABELS.fix,
    });
    update(bulletId, { decision: "accepted" });
    flashLine(bulletId);
  }

  // One edit for every accepted line, so a single Undo takes them all back.
  function acceptAll() {
    const resume = getResume(resumeId);
    if (!resume) return;
    const { items } = state;
    const { applied } = applyFixes(resume, items);
    if (applied.length === 0) {
      toast({ title: t.linesChanged, description: t.newerStays });
      return;
    }
    const label =
      applied.length === 1 ? EDIT_LABELS.fix : fmt(t.fixedLabel, { count: applied.length });
    editResume(resumeId, (current) => applyFixes(current, items).resume, { label });
    const after = getResume(resumeId);
    const done = new Set(applied);
    const decide = (list: readonly FixAllItem[], decision: FixAllItem["decision"]) =>
      list.map((item) => (done.has(item.bulletId) ? { ...item, decision } : item));
    if (decide(items, "accepted").some(needsYou)) {
      setState((current) => ({ ...current, items: decide(current.items, "accepted") }));
    } else {
      close();
    }
    const session = sessionRef.current;
    undoToast({
      title: countText(format, t.fixed, applied.length),
      onUndo: () => {
        const store = useStudioStore.getState();
        if (store.resumes[resumeId] !== after) {
          toast({ title: t.changedSince, description: t.useUndo });
          return;
        }
        store.undo(resumeId);
        if (sessionRef.current === session) {
          setState((current) => ({ ...current, items: decide(current.items, "open") }));
        }
      },
    });
  }

  return {
    state,
    start,
    close,
    stop,
    fixRest,
    retry,
    refine,
    setAnswer,
    setDraft,
    reject,
    accept,
    acceptAll,
    upsell,
    closeUpsell: () => setUpsell({ open: false }),
    dialogs: gate.dialogs,
  };
}

export type FixAll = ReturnType<typeof useFixAll>;
