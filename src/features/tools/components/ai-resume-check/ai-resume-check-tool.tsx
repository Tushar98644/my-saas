"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  ANSWER_LIST,
  Answer,
  AnswerPart,
  AnswerRow,
  ExampleTag,
  FieldHint,
  StaleWords,
  WORK_BOX,
  Workbench,
  WorkActions,
  WorkForm,
  showAnswer,
} from "@/features/tools/components/shared/workbench";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import {
  AI_CHECK_MAX_CHARS,
  DASH_HABIT,
  aiTellCount,
  checkAiTells,
  type AiCheck,
} from "@/features/tools/lib/ai-tells/check";
import { contentLangOf } from "@/i18n/languages";
import { cn } from "@/lib/utils";

// A word on more lines than this names the first of them.
const LINES_NAMED = 6;

export function AiResumeCheckTool({
  t,
  locale,
}: {
  t: Messages["aiResumeCheck"]["tool"];
  locale: Locale;
}) {
  const format = formatFor(locale);
  const formId = useId();
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<{ text: string; check: AiCheck } | null>(null);
  const [empty, setEmpty] = useState(false);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const answerRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const lang = contentLangOf(locale) ?? "en";

  // A box that was typed in gets the focus without coming back into view on a phone, so its form is scrolled to as well:
  // that keeps the label clear of the page's bar.
  function toBox() {
    boxRef.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => boxRef.current?.form?.scrollIntoView({ block: "nearest" }));
  }

  function run(value: string) {
    setEmpty(!value.trim());
    if (!value.trim()) {
      toBox();
      return;
    }
    setChecked({ text: value, check: checkAiTells(value, lang) });
    requestAnimationFrame(() => {
      // "Check again" went with the old answer: a keyboard goes on from the new one.
      if (document.activeElement === document.body)
        summaryRef.current?.focus({ preventScroll: true });
      showAnswer(answerRef.current);
    });
  }

  // Until there is an answer: what Otto finds in the sample.
  const check = checked?.check ?? checkAiTells(t.sampleText, lang);
  const count = aiTellCount(check);
  const stale = checked !== null && checked.text !== text;
  const error = empty && !text.trim() ? t.empty : null;

  return (
    <Workbench>
      <WorkForm
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          run(text);
        }}
      >
        <Field
          label={t.label}
          error={error}
          hint={
            error ? null : (
              <FieldHint
                text={t.hint}
                length={text.length}
                max={AI_CHECK_MAX_CHARS}
                format={format}
              />
            )
          }
        >
          <Textarea
            ref={boxRef}
            className={WORK_BOX}
            maxLength={AI_CHECK_MAX_CHARS}
            placeholder={t.placeholder}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </Field>
        <WorkActions
          submit={t.submit}
          example={
            text
              ? {
                  label: t.sample.clear,
                  onClick: () => {
                    setText("");
                    setChecked(null);
                    setEmpty(false);
                    toBox();
                  },
                }
              : {
                  label: t.sample.try,
                  onClick: () => {
                    setText(t.sampleText);
                    run(t.sampleText);
                  },
                }
          }
        />
      </WorkForm>

      <Answer
        ref={answerRef}
        id="ai-answer"
        title={t.result.title}
        tag={checked ? null : <ExampleTag>{t.example}</ExampleTag>}
      >
        {/* Out of date takes the count's place, so the list under it stays put while someone types. */}
        <p
          ref={summaryRef}
          tabIndex={-1}
          className="grid text-sm/6 text-pretty outline-hidden *:[grid-area:1/1]"
        >
          <span className={cn("font-medium text-ink", stale && "invisible")}>
            {count ? format.plural(t.result.summary, count) : t.result.clean}
          </span>
          {stale ? (
            <span className="text-muted">
              <StaleWords text={t.stale.text} again={t.stale.again} form={formId} />
            </span>
          ) : null}
        </p>
        {check.words.length ? (
          <AnswerPart title={t.result.words.title} note={t.result.words.why}>
            <ul className={ANSWER_LIST}>
              {byLines(check.words).map((hits) => (
                <Found
                  key={hits[0]!.word}
                  lines={lineLabel(hits[0]!.lines)}
                  what={format.list(
                    hits.map(({ word, count: times }) =>
                      times > 1
                        ? `${word} ${fmt(t.result.words.count, { count: format.number(times) })}`
                        : word,
                    ),
                  )}
                />
              ))}
            </ul>
          </AnswerPart>
        ) : null}
        {check.tails.length ? (
          <AnswerPart title={t.result.tails.title} note={t.result.tails.why}>
            <ul className={ANSWER_LIST}>
              {check.tails.map((tail) => (
                <Found
                  key={tail.line}
                  lines={lineLabel([tail.line])}
                  what={<span className="line-clamp-3">{tail.text}</span>}
                />
              ))}
            </ul>
          </AnswerPart>
        ) : null}
        {check.dashes > DASH_HABIT ? (
          <AnswerPart
            title={t.result.dashes.title}
            note={fmt(t.result.dashes.why, { count: format.number(check.dashes) })}
          >
            {null}
          </AnswerPart>
        ) : null}
      </Answer>
    </Workbench>
  );

  function lineLabel(numbers: readonly number[]) {
    const named = numbers.slice(0, LINES_NAMED).map((n) => format.number(n));
    if (numbers.length === 1) return fmt(t.result.line, { number: named[0]! });
    return fmt(t.result.lines, {
      numbers: numbers.length > LINES_NAMED ? `${named.join(", ")}…` : format.list(named),
    });
  }
}

// Words on the same lines share a row, in the order of the resume.
function byLines(words: AiCheck["words"]): AiCheck["words"][] {
  const rows = new Map<string, AiCheck["words"]>();
  for (const hit of words) {
    const key = hit.lines.join();
    rows.set(key, [...(rows.get(key) ?? []), hit]);
  }
  return [...rows.values()].sort(([a], [b]) => a!.lines[0]! - b!.lines[0]!);
}

function Found({ what, lines }: { what: ReactNode; lines: string }) {
  return (
    <AnswerRow label={<span className="font-medium wrap-anywhere">{what}</span>}>
      <span className="block max-w-40 font-normal text-balance text-muted max-sm:max-w-28">
        {lines}
      </span>
    </AnswerRow>
  );
}
