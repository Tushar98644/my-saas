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
import { singleLine } from "./edits";
import { FIX_ANSWER_LIMITS, hasPlaceholders, splitMarks, splitPlaceholders } from "./fix-text";
import s from "./fix.module.css";
import { CHAR_LIMITS } from "./limits";

export type OriginalLineProps = {
  text: string;
  marks?: readonly string[];
};

export function OriginalLine({ text, marks = [] }: OriginalLineProps) {
  const t = useMessages("studioEditor").dialog;
  return (
    <div className={s.yours}>
      <h3>{t.yourLine}</h3>
      <p className={s.big}>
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
export function OttoLine({ state = "ready", children }: { state?: string; children: ReactNode }) {
  return (
    <div className={s.new} data-state={state}>
      <span className={s.face}>
        <OttoMark className="size-5" />
        <span className="sr-only">{BRAND.mascotName}</span>
      </span>
      <p>{children}</p>
    </div>
  );
}

export function IssueList({ issues }: { issues: string[] }) {
  const t = useMessages("studioEditor").dialog;
  return (
    <div className="flex flex-col gap-1.5 px-1">
      <h3 className={s.label}>{t.improve}</h3>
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
        <h3 id={headingId} className={s.label}>
          {t.ottoVersion}
        </h3>
        {blanks ? (
          <StatusPill status="warn">{t.fillBlanks}</StatusPill>
        ) : (
          <StatusPill status="pass">{t.newLine}</StatusPill>
        )}
      </div>
      <OttoLine>
        {splitPlaceholders(text).map((part, index) =>
          part.placeholder ? (
            <mark key={index} className="rounded-sm bg-warn-soft px-1 font-medium text-warn-ink">
              {part.text}
            </mark>
          ) : (
            part.text
          ),
        )}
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
    <form aria-labelledby={headingId} onSubmit={handleSubmit} className={s.ask}>
      <h3 id={headingId}>{t.questions}</h3>
      <div className={s.fields} data-two={questions.length > 1 ? "" : undefined}>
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
