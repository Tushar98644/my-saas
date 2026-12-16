"use client";

import { ArrowRight, ArrowUp, X } from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type SyntheticEvent,
} from "react";
import { patchMe, refreshMe, useMe } from "@/components/account/use-me";
import { OttoFaceMark } from "@/components/mascot/otto-face-mark";
import { ROUTES } from "@/components/site/routes";
import { countText } from "@/components/studio/count";
import { Button, buttonClasses } from "@/components/ui/button";
import { registerModalHost } from "@/components/ui/modal-stack";
import { Spinner } from "@/components/ui/spinner";
import { ASK_LIMITS } from "@/config/plans";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { postJson, request } from "@/lib/api/account";
import { ASK_TEXT, type AskLink, type AskResponse } from "@/lib/ask/types";
import { cn } from "@/lib/utils";
import { askFailure, askGate, type AskFailure, type AskGate } from "./ask-state";

type AskWords = Messages["dashboard"]["ask"];

type Turn =
  | { id: number; kind: "question"; text: string }
  | { id: number; kind: "answer"; text: string; links: AskLink[] }
  | { id: number; kind: "error"; failure: ShownFailure };

const LINK_HREF: Record<AskLink, string> = {
  jobs: ROUTES.dashboardJobs,
  applications: ROUTES.dashboardApplications,
  resumes: ROUTES.dashboardResumes,
  studio: ROUTES.studio,
};

const SUGGESTIONS = ["sent", "fit", "improve"] as const;

type ShownFailure = Exclude<AskFailure, "limit">;

const failureText = (words: AskWords, failure: ShownFailure): string => words[failure];

// Sits above the round button; on phones it spans the width, and the top bar stays clear.
const DIALOG =
  "fixed inset-auto right-2 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)] m-0 w-[calc(100vw-1rem)] max-w-none bg-transparent p-0 text-ink backdrop:bg-transparent sm:right-4 sm:w-[25rem] lg:right-6 lg:bottom-[5.75rem]";

const PANEL =
  "flex max-h-[min(38rem,calc(100dvh-9rem))] flex-col overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_rgb(11_18_15/0.06),0_2px_4px_rgb(11_18_15/0.04),0_16px_32px_-12px_rgb(11_18_15/0.16),0_40px_80px_-24px_rgb(11_40_26/0.26)] motion-safe:animate-pop";

export function AskOttoPanel({
  open,
  onOpenChange,
  panelId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  panelId: string;
}) {
  const words = useMessages("dashboard").ask;
  const { me, user } = useMe();
  const gate = askGate(user?.plan ?? "free", me?.ask);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);

  // A modal <dialog>: the page behind goes inert (the focus stays inside) and Esc arrives as a cancel.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (dialog.open) return;
      const opener = document.activeElement;
      openerRef.current = opener instanceof HTMLElement ? opener : null;
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
      return;
    }
    if (dialog.open) dialog.close();
    const opener = openerRef.current;
    openerRef.current = null;
    const active = document.activeElement;
    if (opener?.isConnected && (!active || active === document.body)) opener.focus();
  }, [open]);

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!open || !host) return;
    return registerModalHost(host);
  }, [open]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onOpenChange(false);
  }

  async function ask(question: string) {
    const text = question.trim();
    if (busy || text.length < ASK_TEXT.questionMin) return;
    const id = Date.now();
    setTurns((all) => [...all, { id, kind: "question", text }]);
    setBusy(true);
    try {
      const res = await request<AskResponse>("/api/ask", postJson({ question: text }));
      setTurns((all) => [
        ...all,
        { id: id + 1, kind: "answer", text: res.answer, links: res.links },
      ]);
      patchMe({ ask: res.usage });
    } catch (error) {
      const failure = askFailure(error);
      // The count changed elsewhere (another tab): the account's own answer brings the gate.
      if (failure === "limit") void refreshMe();
      else setTurns((all) => [...all, { id: id + 1, kind: "error", failure }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      id={panelId}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClose={(event) => {
        if (open && !event.currentTarget.open) onOpenChange(false);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false);
      }}
      className={DIALOG}
    >
      {open ? (
        <div className={PANEL}>
          <AskHeader words={words} titleId={titleId} onClose={() => onOpenChange(false)} />
          <AskLog
            words={words}
            turns={turns}
            busy={busy}
            showSuggestions={gate.kind === "open"}
            onSuggest={(text) => void ask(text)}
            onLeave={() => onOpenChange(false)}
          />
          <AskFooter
            words={words}
            gate={gate}
            busy={busy}
            free={user?.plan === "free" || !user}
            onAsk={ask}
            onLeave={() => onOpenChange(false)}
          />
        </div>
      ) : null}
      <div ref={hostRef} />
    </dialog>
  );
}

function AskHeader({
  words,
  titleId,
  onClose,
}: {
  words: AskWords;
  titleId: string;
  onClose: () => void;
}) {
  return (
    <div className="flex items-center gap-3 border-b border-border px-4 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-(--surface-2)">
        <OttoFaceMark size={28} />
      </span>
      <h2
        id={titleId}
        className="min-w-0 flex-1 text-base font-semibold tracking-[-0.01em] text-ink"
      >
        {words.title}
      </h2>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={words.close}
        onClick={onClose}
        className="text-muted hover:text-ink"
      >
        <X className="size-5" />
      </Button>
    </div>
  );
}

function AskLog({
  words,
  turns,
  busy,
  showSuggestions,
  onSuggest,
  onLeave,
}: {
  words: AskWords;
  turns: readonly Turn[];
  busy: boolean;
  showSuggestions: boolean;
  onSuggest: (text: string) => void;
  onLeave: () => void;
}) {
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [turns.length, busy]);

  return (
    <div
      ref={logRef}
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      className="flex min-h-40 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
    >
      <p className="text-sm/6 text-muted">{words.intro}</p>
      {turns.length === 0 && showSuggestions ? (
        <ul className="flex flex-col items-start gap-2">
          {SUGGESTIONS.map((key) => (
            <li key={key}>
              <button
                type="button"
                onClick={() => onSuggest(words.suggestions[key])}
                className="rounded-full border border-border bg-surface px-3 py-1.5 text-left text-sm text-ink hover:bg-(--surface-2) motion-safe:transition-colors"
              >
                {words.suggestions[key]}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {turns.map((turn) => (
        <TurnView key={turn.id} turn={turn} words={words} onLeave={onLeave} />
      ))}
      {busy ? (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Spinner />
          {words.thinking}
        </p>
      ) : null}
    </div>
  );
}

function TurnView({ turn, words, onLeave }: { turn: Turn; words: AskWords; onLeave: () => void }) {
  if (turn.kind === "question") {
    return (
      <p className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-(--surface-3) px-3 py-2 text-sm/6 break-words whitespace-pre-line text-ink">
        <span className="sr-only">{words.you}: </span>
        {turn.text}
      </p>
    );
  }
  if (turn.kind === "error") {
    return <p className="text-sm/6 text-muted">{failureText(words, turn.failure)}</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm/6 break-words whitespace-pre-line text-ink">{turn.text}</p>
      {turn.links.length > 0 ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {turn.links.map((link) => (
            <li key={link}>
              <Link
                href={LINK_HREF[link]}
                onClick={onLeave}
                className="inline-flex items-center gap-1 text-sm font-medium text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink"
              >
                {words.links[link]}
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AskFooter({
  words,
  gate,
  busy,
  free,
  onAsk,
  onLeave,
}: {
  words: AskWords;
  gate: AskGate;
  busy: boolean;
  free: boolean;
  onAsk: (text: string) => Promise<void>;
  onLeave: () => void;
}) {
  const format = useFormat();
  const [draft, setDraft] = useState("");
  const fieldId = useId();
  const noteId = useId();

  if (gate.kind === "pro") {
    return (
      <div className="flex flex-col gap-3 border-t border-border bg-(--surface-2) px-4 py-4">
        <p className="text-sm/6 text-ink">
          {fmt(words.proPrompt, {
            limit: format.number(gate.limit),
            pro: format.number(ASK_LIMITS.pro),
          })}
        </p>
        <Link
          href={ROUTES.upgrade}
          onClick={onLeave}
          data-autofocus
          className={buttonClasses({ variant: "primary", size: "sm", className: "self-start" })}
        >
          {words.upgrade}
        </Link>
      </div>
    );
  }
  if (gate.kind === "used") {
    return (
      <p className="border-t border-border bg-(--surface-2) px-4 py-4 text-sm/6 text-muted">
        {fmt(words.usedUp, { limit: format.number(gate.limit) })}
      </p>
    );
  }

  const ready = draft.trim().length >= ASK_TEXT.questionMin && !busy;
  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!ready) return;
    const text = draft;
    setDraft("");
    await onAsk(text);
  }
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    }
  }
  const note =
    gate.left === null
      ? null
      : free && gate.limit !== null && gate.left === gate.limit
        ? fmt(words.freeTotal, { limit: format.number(gate.limit) })
        : countText(format, words.left, gate.left);

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 border-t border-border px-3 py-3">
      <div className="flex items-end gap-2">
        <label htmlFor={fieldId} className="sr-only">
          {words.placeholder}
        </label>
        <textarea
          id={fieldId}
          data-autofocus
          rows={2}
          value={draft}
          maxLength={ASK_TEXT.questionMax}
          placeholder={words.placeholder}
          aria-describedby={note ? noteId : undefined}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          className="min-h-11 flex-1 resize-none rounded-xl border border-border-control bg-surface px-3 py-2 text-sm/6 text-ink placeholder:text-subtle focus-visible:border-ink/30"
        />
        <Button
          type="submit"
          size="icon"
          aria-label={words.send}
          disabled={!ready}
          aria-busy={busy || undefined}
          className={cn("rounded-full")}
        >
          <ArrowUp className="size-5" aria-hidden />
        </Button>
      </div>
      {note ? (
        <p id={noteId} className="px-1 text-xs text-subtle">
          {note}
        </p>
      ) : null}
    </form>
  );
}
