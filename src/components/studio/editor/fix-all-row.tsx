"use client";

import { Check, Minus, PenLine } from "lucide-react";
import { useId, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { TEXT_LIMITS } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { asksForFacts, canAccept, lineState, proposedText, type FixAllItem } from "./fix-all";
import { DraftField, OttoLine, QuestionsForm } from "./fix-dialog-parts";
import { hasPlaceholders, splitPlaceholders } from "./fix-text";
import s from "./fix.module.css";
import type { FixAll } from "./use-fix-all";

type Actions = Pick<FixAll, "retry" | "refine" | "setAnswer" | "setDraft" | "reject" | "accept">;
type RowCopy = Messages["studioEditor"]["all"]["row"];

// The pressed row's keys go away, so hand focus to the next line still waiting on a decision.
function focusNextRow(event: MouseEvent<HTMLElement>) {
  const row = event.currentTarget.closest("[data-fix-row]");
  const rows = Array.from(
    row?.closest("[data-fix-list]")?.querySelectorAll("[data-fix-row]") ?? [],
  );
  const at = row ? rows.indexOf(row) : -1;
  for (const next of [...rows.slice(at + 1), ...rows.slice(0, Math.max(at, 0))]) {
    const key = next.querySelector<HTMLElement>("[data-fix-accept]:not(:disabled)");
    if (key) {
      key.focus();
      return;
    }
  }
}

export function FixAllRow({ item, actions }: { item: FixAllItem; actions: Actions }) {
  const baseId = useId();
  const yoursId = `${baseId}-yours`;
  const draftId = `${baseId}-draft`;
  const { bulletId, result, draft } = item;
  const state = lineState(item);
  const open = state === "ready" || state === "asking";
  const t = useMessages("studioEditor").all.row;

  if (state === "accepted" || state === "good" || state === "kept") {
    return (
      <li data-fix-row="" data-state={state} className={s.settled}>
        <span aria-hidden className={s.check}>
          {state === "kept" ? <Minus /> : <Check />}
        </span>
        <p id={yoursId}>{state === "accepted" ? proposedText(item) : item.text}</p>
        <b>{state === "accepted" ? t.accepted : state === "good" ? t.works : t.kept}</b>
        {state === "kept" ? (
          <Button
            variant="ghost"
            size="sm"
            aria-describedby={yoursId}
            onClick={() => actions.reject(bulletId, false)}
          >
            {t.undo}
          </Button>
        ) : null}
      </li>
    );
  }

  return (
    <li data-fix-row="" className={s.line}>
      <div className={s.yours}>
        <span>{t.yours}</span>
        <p id={yoursId}>{item.text}</p>
      </div>
      {open && draft !== null ? (
        <DraftField
          id={draftId}
          value={draft}
          onChange={(value) => actions.setDraft(bulletId, value)}
          onSubmit={() => actions.accept(bulletId)}
        />
      ) : (
        <OttoLine state={state}>
          <Proposal item={item} t={t} />
        </OttoLine>
      )}
      {asksForFacts(item) && result ? (
        <QuestionsForm
          idPrefix={baseId}
          questions={result.questions}
          answers={item.answers}
          refining={item.refining}
          onAnswer={(index, value) => actions.setAnswer(bulletId, index, value)}
          onSubmit={() => void actions.refine(bulletId)}
        />
      ) : null}
      <RowActions
        item={item}
        open={open}
        describedBy={yoursId}
        draftId={draftId}
        actions={actions}
        t={t}
      />
    </li>
  );
}

function Proposal({ item, t }: { item: FixAllItem; t: RowCopy }) {
  switch (item.status) {
    case "waiting":
      return t.waiting;
    case "working":
      return (
        <span className="inline-flex items-center gap-2">
          <Spinner />
          {t.working}
        </span>
      );
    case "stopped":
      return t.stopped;
    case "too-long":
    case "failed":
      return item.status === "too-long"
        ? fmt(t.tooLong, { count: TEXT_LIMITS.bulletChars })
        : (item.message ?? t.failed);
    case "ready": {
      const text = item.draft ?? item.result?.suggestion ?? "";
      return splitPlaceholders(text).map((part, index) =>
        part.placeholder ? (
          <mark key={index} className="rounded-sm bg-warn-soft px-1 font-medium text-warn-ink">
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      );
    }
  }
}

function RowActions({
  item,
  open,
  describedBy,
  draftId,
  actions,
  t,
}: {
  item: FixAllItem;
  open: boolean;
  describedBy: string;
  draftId: string;
  actions: Actions;
  t: RowCopy;
}) {
  const { bulletId } = item;
  if (item.status === "failed") {
    return (
      <div className={s.keys}>
        <Button
          variant="secondary"
          size="sm"
          aria-describedby={describedBy}
          onClick={() => void actions.retry(bulletId)}
        >
          {t.tryAgain}
        </Button>
      </div>
    );
  }
  if (!open) return null;
  const blanks = hasPlaceholders(proposedText(item));
  return (
    <div className={s.keys}>
      {blanks ? <p>{t.blanks}</p> : null}
      <Button
        variant="ghost"
        size="sm"
        aria-describedby={describedBy}
        className="text-muted hover:text-ink"
        onClick={(event) => {
          focusNextRow(event);
          actions.reject(bulletId, true);
        }}
      >
        {t.reject}
      </Button>
      {item.draft === null ? (
        <Button
          variant="ghost"
          size="sm"
          aria-describedby={describedBy}
          onClick={() => {
            flushSync(() => actions.setDraft(bulletId, item.result?.suggestion ?? ""));
            document.getElementById(draftId)?.focus();
          }}
        >
          <PenLine aria-hidden />
          {t.edit}
        </Button>
      ) : null}
      {/* A line with blanks in it can only be answered or edited, so it has no Accept until it's yours. */}
      {canAccept(item) || item.draft !== null ? (
        <button
          type="button"
          className={s.take}
          aria-describedby={describedBy}
          onClick={(event) => {
            focusNextRow(event);
            actions.accept(bulletId);
          }}
          disabled={!canAccept(item)}
          data-fix-accept=""
        >
          <Check aria-hidden />
          {t.accept}
        </button>
      ) : null}
    </div>
  );
}
