"use client";

import { useState, type FormEvent } from "react";
import { SiteButton } from "@/components/site/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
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
  const [text, setText] = useState("");
  const [check, setCheck] = useState<AiCheck | null>(null);
  const [empty, setEmpty] = useState(false);
  const lang = contentLangOf(locale) ?? "en";

  function run(value: string) {
    if (!value.trim()) {
      setEmpty(true);
      setCheck(null);
      return;
    }
    setEmpty(false);
    setCheck(checkAiTells(value, lang));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(text);
  }

  const lineLabel = (numbers: readonly number[]) =>
    numbers.length === 1
      ? fmt(t.result.line, { number: format.number(numbers[0]!) })
      : fmt(t.result.lines, { numbers: format.list(numbers.map((n) => format.number(n))) });

  const count = check ? aiTellCount(check) : 0;

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label={t.label}
          hint={fmt(t.hint, { max: format.number(AI_CHECK_MAX_CHARS) })}
          error={empty ? t.empty : undefined}
        >
          <Textarea
            rows={9}
            maxLength={AI_CHECK_MAX_CHARS}
            placeholder={t.placeholder}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <SiteButton type="submit">{t.submit}</SiteButton>
          {text ? (
            <SiteButton
              variant="quiet"
              onClick={() => {
                setText("");
                setCheck(null);
              }}
            >
              {t.sample.clear}
            </SiteButton>
          ) : (
            <SiteButton
              variant="quiet"
              onClick={() => {
                setText(t.sampleText);
                run(t.sampleText);
              }}
            >
              {t.sample.try}
            </SiteButton>
          )}
          <p className="text-sm text-muted">{t.privacy}</p>
        </div>
      </form>

      {check ? (
        <section
          aria-live="polite"
          className="rounded-2xl border border-border bg-surface-muted p-5"
        >
          <h2 className="text-base font-semibold text-ink">{t.result.title}</h2>
          {count === 0 ? (
            <p className="mt-2 text-sm text-ink">{t.result.clean}</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-ink">{format.plural(t.result.summary, count)}</p>
              <div className="mt-4 flex flex-col gap-5">
                {check.words.length ? (
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{t.result.words.title}</h3>
                    <p className="mt-1 text-sm text-muted">{t.result.words.why}</p>
                    <ul className="mt-3 flex flex-col gap-2">
                      {check.words.map((hit) => (
                        <li
                          key={hit.word}
                          className="flex items-baseline justify-between gap-4 border-b border-border pb-2 text-sm"
                        >
                          <span className="font-medium text-ink">
                            {hit.word}
                            {hit.count > 1 ? (
                              <span className="ml-2 text-muted">
                                {fmt(t.result.words.count, { count: format.number(hit.count) })}
                              </span>
                            ) : null}
                          </span>
                          <span className="text-muted">{lineLabel(hit.lines)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {check.tails.length ? (
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{t.result.tails.title}</h3>
                    <p className="mt-1 text-sm text-muted">{t.result.tails.why}</p>
                    <p className="mt-2 text-sm font-medium text-ink">{lineLabel(check.tails)}</p>
                  </div>
                ) : null}
                {check.dashes > DASH_HABIT ? (
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{t.result.dashes.title}</h3>
                    <p className="mt-1 text-sm text-muted">
                      {fmt(t.result.dashes.why, { count: format.number(check.dashes) })}
                    </p>
                  </div>
                ) : null}
              </div>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
