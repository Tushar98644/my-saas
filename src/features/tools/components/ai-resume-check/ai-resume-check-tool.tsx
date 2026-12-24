"use client";

import { useId, useRef, useState } from "react";
import { MarkedLine, Verdict } from "@/features/tools/components/shared/answer-parts";
import { HIT } from "@/features/tools/components/shared/drawn";
import {
  ANSWER_LIST,
  Answer,
  AnswerPart,
  StaleWords,
  WorkColumn,
  WorkActions,
  WorkForm,
  showAnswer,
} from "@/features/tools/components/shared/workbench";
import { PasteBox } from "@/features/tools/components/shared/paste-box";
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
  const summaryRef = useRef<HTMLDivElement>(null);
  const lang = contentLangOf(locale) ?? "en";

  // A box that was typed in takes focus without coming into view on phones, so scroll to its form too.
  function toBox() {
    boxRef.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => boxRef.current?.form?.scrollIntoView({ block: "nearest" }));
  }

  function clear() {
    setText("");
    setChecked(null);
    setEmpty(false);
    toBox();
  }

  function run(value: string) {
    setEmpty(!value.trim());
    if (!value.trim()) {
      toBox();
      return;
    }
    setChecked({ text: value, check: checkAiTells(value, lang) });
    requestAnimationFrame(() => {
      // "Check again" went with the old answer, so a keyboard goes on from the new one.
      if (document.activeElement === document.body)
        summaryRef.current?.focus({ preventScroll: true });
      showAnswer(answerRef.current);
    });
  }

  const check = checked?.check ?? checkAiTells(t.sampleText, lang);
  const count = aiTellCount(check);
  const lines = linesOf(checked?.text ?? t.sampleText, check).filter(
    ({ found }) => !checked || found.length > 0,
  );
  const stale = checked !== null && checked.text !== text;
  const error = empty && !text.trim() ? t.empty : null;

  const markedLines = (
    <ol role="list" className={ANSWER_LIST}>
      {lines.map(({ number, line, found }) => (
        <MarkedLine
          key={number}
          kind={found.length ? "bad" : "good"}
          label={checked ? fmt(t.result.line, { number: format.number(number) }) : undefined}
          text={line}
          words={found}
        />
      ))}
    </ol>
  );

  return (
    <WorkColumn>
      <WorkForm
        title={t.label}
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          run(text);
        }}
      >
        <PasteBox
          ref={boxRef}
          label={t.label}
          hint={t.hint}
          error={error}
          value={text}
          max={AI_CHECK_MAX_CHARS}
          maxLength={AI_CHECK_MAX_CHARS}
          format={format}
          placeholder={t.placeholder}
          onText={setText}
          onClear={clear}
        />
        <WorkActions
          submit={t.submit}
          example={
            text
              ? undefined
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
        example={checked ? null : t.example}
      >
        <Verdict
          ref={summaryRef}
          found={count ? format.plural(t.result.summary, count) : null}
          clean={t.result.clean}
          stale={
            stale ? <StaleWords text={t.stale.text} again={t.stale.again} form={formId} /> : null
          }
        />
        {checked && check.words.length ? (
          <AnswerPart title={t.result.words.title} note={t.result.words.why}>
            <ul className="flex flex-wrap gap-2 text-[15px]/6">
              {check.words.map(({ word, count: times }) => (
                <li key={word} className={HIT}>
                  {word}
                  {times > 1
                    ? ` ${fmt(t.result.words.count, { count: format.number(times) })}`
                    : null}
                </li>
              ))}
            </ul>
          </AnswerPart>
        ) : null}
        {checked && check.tails.length ? (
          <AnswerPart title={t.result.tails.title} note={t.result.tails.why}>
            {null}
          </AnswerPart>
        ) : null}
        {checked && check.dashes > DASH_HABIT ? (
          <AnswerPart
            title={t.result.dashes.title}
            note={fmt(t.result.dashes.why, { count: format.number(check.dashes) })}
          >
            {null}
          </AnswerPart>
        ) : null}
        {checked && lines.length ? (
          <AnswerPart title={t.label}>{markedLines}</AnswerPart>
        ) : checked ? null : (
          markedLines
        )}
      </Answer>
    </WorkColumn>
  );
}

function linesOf(text: string, { words, tails }: AiCheck) {
  return text.split(/\r?\n/).map((line, index) => {
    const number = index + 1;
    const found = [
      ...words.filter((hit) => hit.lines.includes(number)).map((hit) => hit.word),
      ...tails.filter((tail) => tail.line === number).map((tail) => tail.text),
    ];
    return { number, line, found };
  });
}
