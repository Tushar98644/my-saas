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
import { cn } from "@/lib/utils";
import { asksForFacts, canAccept, lineState, proposedText, type FixAllItem } from "./fix-all";
import { DraftField, LINE_LABEL_CLASSES, OttoLine, QuestionsForm } from "./fix-dialog-parts";
import { hasPlaceholders, splitPlaceholders } from "./fix-text";
import type { FixAll } from "./use-fix-all";

type Actions = Pick<FixAll, "retry" | "refine" | "setAnswer" | "setDraft" | "reject" | "accept">;
type RowCopy = Messages["studioEditor"]["all"]["row"];

const KEYS_CLASSES = "flex flex-wrap items-center justify-end gap-1";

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
    const accepted = state === "accepted";
    const kept = state === "kept";
    return (
      <li
        data-fix-row=""
        className={cn(
          "flex items-start gap-2.5 rounded-[14px] py-2.75 pr-3.5 pl-3",
          accepted ? "bg-(--paint-blue-soft)" : "bg-[#f7f7fb]",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "grid size-6 flex-none place-items-center rounded-full",
            accepted ? "bg-(--paint-blue) text-white" : "bg-white text-(--paint-blue)",
          )}
        >
          {kept ? <Minus className="size-3.5" /> : <Check className="size-3.5" />}
        </span>
        <p
          id={yoursId}
          className={cn(
            "min-w-0 flex-1 text-[14.5px] leading-[24px]",
            kept ? "text-(--ink-2)" : "text-(--ink)",
          )}
        >
          {accepted ? proposedText(item) : item.text}
        </p>
        <b
          className={cn(
            "flex-none text-[13.5px] leading-[24px] font-semibold",
            accepted ? "text-(--paint-blue-ink)" : "text-(--ink-2)",
          )}
        >
          {accepted ? t.accepted : kept ? t.kept : t.works}
        </b>
        {kept ? (
          <Button
            variant="ghost"
            size="sm"
            className="-my-1.5 -mr-2 -ml-1"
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
    <li
      data-fix-row=""
      className="grid gap-3 rounded-2xl border border-(--line) px-3.5 pt-3.5 pb-3 max-sm:p-3"
    >
      <div className="grid gap-0.5 px-1">
        <span className={LINE_LABEL_CLASSES}>{t.yours}</span>
        <p id={yoursId} className="text-[14.5px] leading-[1.55] text-(--ink-2)">
          {item.text}
        </p>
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
      <div className={KEYS_CLASSES}>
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
    <div className={KEYS_CLASSES}>
      {blanks ? (
        <p className="mr-2 ml-1 flex-[1_1_12rem] text-[13.5px] leading-[1.45] text-(--ink-2)">
          {t.blanks}
        </p>
      ) : null}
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
          className="ml-1 inline-flex h-9 items-center gap-1.5 rounded-full bg-(--paint-iris-soft) pr-4 pl-3 text-[14px] font-semibold text-(--paint-iris-ink) transition-[background-color,color] ease-[ease] hover:bg-(--paint-iris) hover:text-white focus-visible:outline-(--paint-iris) disabled:opacity-50 max-sm:h-11"
          aria-describedby={describedBy}
          onClick={(event) => {
            focusNextRow(event);
            actions.accept(bulletId);
          }}
          disabled={!canAccept(item)}
          data-fix-accept=""
        >
          <Check aria-hidden className="size-4" />
          {t.accept}
        </button>
      ) : null}
    </div>
  );
}
