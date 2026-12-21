"use client";

import { TriangleExclamationPoint } from "lucide-react";
import { StatusPill } from "@/components/ui/status";
import { useId, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { OttoMark } from "@/components/site/otto-mark";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { OttoWorking } from "@/components/mascot/otto-working";
import { VoiceInput, VoiceTextarea } from "@/components/ui/voice-field";
import { BRAND } from "@/config/brand";
import { useMessages } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { singleLine } from "../edits";
import type { LineState } from "./fix-all";
import { FIX_ANSWER_LIMITS, hasPlaceholders, splitMarks, splitPlaceholders } from "./fix-text";
import { CHAR_LIMITS } from "../limits";

export const LINE_LABEL_CLASSES = "text-[13.5px] leading-[20px] font-medium text-(--ink-3)";

export type OriginalLineProps = {
  text: string;
  marks?: readonly string[];
};

export function OriginalLine({ text, marks = [] }: OriginalLineProps) {
  const t = useMessages("studioEditor").dialog;
  return (
    <div className="grid gap-0.5 px-1">
      <h3 className={LINE_LABEL_CLASSES}>{t.yourLine}</h3>
      <p className="text-[16px] leading-[1.55] text-(--ink)">
        {splitMarks(text, marks).map((part, index) =>
          part.marked ? (
            <mark key={index} className="highlighter text-ink">
              {part.text}
            </mark>
          ) : (
            part.text
          ),
        )}
      </p>
    </div>
  );
}

// Otto's own line, apart from yours at a glance: his face on a soft violet.
export function OttoLine({
  state = "ready",
  children,
}: {
  state?: LineState;
  children: ReactNode;
}) {
  const pending = state === "waiting" || state === "working" || state === "failed";
  return (
    <div
      data-state={state}
      className="flex items-start gap-2.5 rounded-xl bg-[#f3f1fd] pt-2.75 pr-3.5 pb-3 pl-2.75 data-[state=failed]:bg-(--paint-coral-soft) data-[state=waiting]:bg-[#f7f7fb]"
    >
      <span className="grid size-7 flex-none place-items-center rounded-full bg-white">
        <OttoMark className="size-5" />
        <span className="sr-only">{BRAND.mascotName}</span>
      </span>
      <p
        className={cn(
          pending
            ? "text-[14.5px] font-normal text-(--ink-2)"
            : "text-[15.5px] font-medium text-(--ink)",
          "min-w-0 flex-1 pt-0.5 leading-normal",
        )}
      >
        {children}
      </p>
    </div>
  );
}

// Otto's words with the blanks that only the person can fill marked.
export function WithBlanks({ text }: { text: string }) {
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

export function IssueList({ issues }: { issues: string[] }) {
  const t = useMessages("studioEditor").dialog;
  return (
    <div className="flex flex-col gap-1.5 px-1">
      <h3 className={LINE_LABEL_CLASSES}>{t.improve}</h3>
      <ul role="list" className="flex flex-col gap-1">
        {issues.map((issue, index) => (
          <li key={index} className="flex items-start gap-2 text-sm text-ink">
            <TriangleExclamationPoint className="mt-0.5 size-4 shrink-0 text-warn" />
            <span>{issue}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type SuggestionProps = {
  text: string;
  hintId: string;
  asking: boolean;
};

export function Suggestion({ text, hintId, asking }: SuggestionProps) {
  const headingId = useId();
  const blanks = hasPlaceholders(text);
  const t = useMessages("studioEditor").dialog;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3 px-1">
        <h3 id={headingId} className={LINE_LABEL_CLASSES}>
          {t.ottoVersion}
        </h3>
        {blanks ? (
          <StatusPill status="warn">{t.fillBlanks}</StatusPill>
        ) : (
          <StatusPill status="pass">{t.newLine}</StatusPill>
        )}
      </div>
      <OttoLine>
        <WithBlanks text={text} />
      </OttoLine>
      {blanks ? (
        <p id={hintId} className="px-1 text-sm text-pretty text-muted">
          {t.blanks} {asking ? t.blanksAsking : t.blanksEdit}
        </p>
      ) : null}
    </section>
  );
}

export type QuestionsFormProps = {
  idPrefix: string;
  questions: string[];
  answers: string[];
  refining: boolean;
  onAnswer: (index: number, value: string) => void;
  onSubmit: () => void;
};

export function answerInputId(idPrefix: string, index: number): string {
  return `${idPrefix}-answer-${index}`;
}

export function updateButtonId(idPrefix: string): string {
  return `${idPrefix}-update`;
}

export function QuestionsForm({
  idPrefix,
  questions,
  answers,
  refining,
  onAnswer,
  onSubmit,
}: QuestionsFormProps) {
  const headingId = useId();
  const answered = answers.some((answer) => answer.trim() !== "");
  const t = useMessages("studioEditor").dialog;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (answered && !refining) onSubmit();
  }

  return (
    <form
      aria-labelledby={headingId}
      onSubmit={handleSubmit}
      className="grid gap-3.5 rounded-xl bg-[#fff5f3] p-3.5"
    >
      <h3
        id={headingId}
        className="text-[14.5px] leading-[20px] font-semibold text-(--paint-coral-ink)"
      >
        {t.questions}
      </h3>
      <div className={cn("grid gap-3.5", questions.length > 1 && "sm:grid-cols-2 sm:items-end")}>
        {questions.map((question, index) => (
          <Field key={index} label={question} optional>
            <VoiceInput
              id={answerInputId(idPrefix, index)}
              value={answers[index] ?? ""}
              onChange={(event) => onAnswer(index, event.target.value)}
              onDictate={(text) => onAnswer(index, text)}
              maxLength={FIX_ANSWER_LIMITS.answerChars}
            />
          </Field>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          id={updateButtonId(idPrefix)}
          type="submit"
          variant="secondary"
          size="sm"
          loading={refining}
          disabled={!answered}
        >
          {t.update}
        </Button>
        {answered ? null : <p className="text-sm text-muted">{t.answerOne}</p>}
      </div>
      {refining ? <OttoWorking task="fix" size="sm" /> : null}
    </form>
  );
}

export type DraftFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

export function DraftField({ id, value, onChange, onSubmit }: DraftFieldProps) {
  const t = useMessages("studioEditor").dialog;
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (value.trim()) onSubmit();
  }

  return (
    <Field label={t.yourVersion} hint={hasPlaceholders(value) ? t.draftBlanks : t.draftHint}>
      <VoiceTextarea
        id={id}
        autoResize
        value={value}
        maxLength={CHAR_LIMITS.bullet}
        onChange={(event) => onChange(singleLine(event.target.value))}
        onDictate={onChange}
        onKeyDown={handleKeyDown}
      />
    </Field>
  );
}
