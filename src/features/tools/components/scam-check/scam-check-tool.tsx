"use client";

import { useId, useRef, useState } from "react";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  ANSWER_LIST,
  Answer,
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
import { contentLangOf } from "@/i18n/languages";
import { cn } from "@/lib/utils";
import { SCAM_MAX_CHARS, checkScamFlags, type ScamHit } from "@/features/tools/lib/scam/flags";

export function ScamCheckTool({ t, locale }: { t: Messages["scamCheck"]["tool"]; locale: Locale }) {
  const format = formatFor(locale);
  const formId = useId();
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<{ text: string; hits: ScamHit[] } | null>(null);
  const [empty, setEmpty] = useState(false);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const answerRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const lang = contentLangOf(locale) ?? "en";

  // A box that was typed in gets the focus without coming back into view on a phone, so it is scrolled to as well.
  function toBox() {
    boxRef.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => boxRef.current?.scrollIntoView({ block: "nearest" }));
  }

  function run(value: string) {
    setEmpty(!value.trim());
    if (!value.trim()) {
      toBox();
      return;
    }
    setChecked({ text: value, hits: checkScamFlags(value, lang) });
    requestAnimationFrame(() => {
      // "Check again" went with the old answer: a keyboard goes on from the new one.
      if (document.activeElement === document.body)
        summaryRef.current?.focus({ preventScroll: true });
      showAnswer(answerRef.current);
    });
  }

  // Until there is an answer: two of the signs in the sample.
  const hits = checked?.hits ?? checkScamFlags(t.sampleText, lang).slice(0, 2);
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
              <FieldHint text={t.hint} length={text.length} max={SCAM_MAX_CHARS} format={format} />
            )
          }
        >
          <Textarea
            ref={boxRef}
            className={WORK_BOX}
            maxLength={SCAM_MAX_CHARS}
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
        id="scam-answer"
        title={t.result.title}
        tag={checked ? null : <ExampleTag>{t.example}</ExampleTag>}
      >
        {checked ? (
          // Out of date takes the count's place, so the list under it stays put while someone types.
          <p
            ref={summaryRef}
            tabIndex={-1}
            className={cn(
              "text-sm/6 text-pretty outline-hidden",
              stale ? "text-muted" : "font-medium text-ink",
            )}
          >
            {stale ? (
              <StaleWords text={t.stale.text} again={t.stale.again} form={formId} />
            ) : hits.length ? (
              format.plural(t.result.summary, hits.length)
            ) : (
              t.result.clean
            )}
          </p>
        ) : null}
        {hits.length ? (
          <ul className={ANSWER_LIST}>
            {hits.map((hit) => (
              <li key={hit.flag} className="flex flex-col gap-0.5">
                <h3 className="font-semibold text-fail-ink">{t.flags[hit.flag].title}</h3>
                <p className="text-pretty">{t.flags[hit.flag].why}</p>
                <p className="text-[13px]/5 text-pretty wrap-anywhere text-muted">
                  {fmt(t.result.found, {
                    found: format.list(hit.found.map((words) => fmt(t.result.quote, { words }))),
                  })}
                </p>
              </li>
            ))}
          </ul>
        ) : null}
      </Answer>
    </Workbench>
  );
}
