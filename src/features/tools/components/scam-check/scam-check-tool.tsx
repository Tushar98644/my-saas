"use client";

import { Flag } from "lucide-react";
import { useId, useRef, useState } from "react";
import { MarkedText, quoteOf, Verdict } from "@/features/tools/components/shared/answer-parts";
import { Mark } from "@/features/tools/components/shared/drawn";
import {
  ANSWER_LIST,
  Answer,
  ExamplePanel,
  StaleWords,
  WorkColumn,
  WorkActions,
  WorkForm,
  showAnswer,
} from "@/features/tools/components/shared/workbench";
import { PasteBox } from "@/features/tools/components/shared/paste-box";
import type { Locale } from "@/i18n/config";
import { formatFor, type Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { contentLangOf } from "@/i18n/languages";
import { SCAM_MAX_CHARS, checkScamFlags, type ScamHit } from "@/features/tools/lib/scam/flags";

type Hit = ScamHit & { quote: string };

export function ScamCheckTool({ t, locale }: { t: Messages["scamCheck"]["tool"]; locale: Locale }) {
  const format = formatFor(locale);
  const formId = useId();
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<{ text: string; hits: Hit[] } | null>(null);
  const [empty, setEmpty] = useState(false);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const answerRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const lang = contentLangOf(locale) ?? "en";

  // A box that was typed in takes focus without coming into view on phones, so scroll to it too.
  function toBox() {
    boxRef.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => boxRef.current?.scrollIntoView({ block: "nearest" }));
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
    const hits = checkScamFlags(value, lang);
    setChecked({
      text: value,
      hits: hits.map((hit) => ({ ...hit, quote: quoteOf(value, hit.found) })),
    });
    requestAnimationFrame(() => {
      // "Check again" went with the old answer, so a keyboard goes on from the new one.
      if (document.activeElement === document.body)
        summaryRef.current?.focus({ preventScroll: true });
      showAnswer(answerRef.current);
    });
  }

  const stale = checked !== null && checked.text !== text;
  const error = empty && !text.trim() ? t.empty : null;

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
          max={SCAM_MAX_CHARS}
          maxLength={SCAM_MAX_CHARS}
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

      {checked ? (
        <Answer ref={answerRef} id="scam-answer" title={t.result.title}>
          <Verdict
            ref={summaryRef}
            found={
              checked.hits.length ? format.plural(t.result.summary, checked.hits.length) : null
            }
            clean={t.result.clean}
            stale={
              stale ? <StaleWords text={t.stale.text} again={t.stale.again} form={formId} /> : null
            }
          />
          {checked.hits.length ? (
            <ul className={ANSWER_LIST}>
              {checked.hits.map(({ flag, found, quote }) => (
                <li key={flag} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
                  <span className="mt-0.5">
                    <Mark kind="bad" />
                  </span>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <h3 className="text-[16px]/6 font-semibold text-ink">{t.flags[flag].title}</h3>
                    <blockquote className="leading-7 text-pretty wrap-anywhere">
                      <MarkedText text={quote} words={found} />
                    </blockquote>
                    <p className="text-pretty text-muted">{t.flags[flag].why}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </Answer>
      ) : (
        <ScamExample t={t} hits={checkScamFlags(t.sampleText, lang)} format={format} />
      )}
    </WorkColumn>
  );
}

function ScamExample({
  t,
  hits,
  format,
}: {
  t: Messages["scamCheck"]["tool"];
  hits: ScamHit[];
  format: Format;
}) {
  return (
    <ExamplePanel id="scam-answer" title={t.example}>
      <p className="text-[15px]/7 text-pretty wrap-anywhere text-ink">
        <MarkedText text={t.sampleText} words={hits.flatMap(({ found }) => found)} />
      </p>
      <div className="flex flex-col gap-2.5 border-t border-border pt-4">
        <h3 className="flex items-center gap-2 text-[16px]/6 font-semibold text-(--deep)">
          <Flag size={16} strokeWidth={2.4} aria-hidden />
          {format.plural(t.result.summary, hits.length)}
        </h3>
        <ul className="flex flex-col gap-2 text-[15px]/6 text-ink">
          {hits.map(({ flag }) => (
            <li key={flag} className="flex items-start gap-2.5">
              <span className="mt-0.5">
                <Mark kind="bad" />
              </span>
              {t.flags[flag].title}
            </li>
          ))}
        </ul>
      </div>
    </ExamplePanel>
  );
}
