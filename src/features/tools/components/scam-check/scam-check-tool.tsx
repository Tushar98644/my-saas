"use client";

import { useState, type FormEvent } from "react";
import { SiteButton } from "@/components/site/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { contentLangOf } from "@/i18n/languages";
import { SCAM_MAX_CHARS, checkScamFlags, type ScamHit } from "@/features/tools/lib/scam/flags";

const STEPS = ["site", "call", "search", "never", "report"] as const;

export function ScamCheckTool({ t, locale }: { t: Messages["scamCheck"]["tool"]; locale: Locale }) {
  const format = formatFor(locale);
  const [text, setText] = useState("");
  const [hits, setHits] = useState<ScamHit[] | null>(null);
  const [empty, setEmpty] = useState(false);
  const lang = contentLangOf(locale) ?? "en";

  function run(value: string) {
    if (!value.trim()) {
      setEmpty(true);
      setHits(null);
      return;
    }
    setEmpty(false);
    setHits(checkScamFlags(value, lang));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(text);
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label={t.label}
          hint={fmt(t.hint, { max: format.number(SCAM_MAX_CHARS) })}
          error={empty ? t.empty : undefined}
        >
          <Textarea
            rows={8}
            maxLength={SCAM_MAX_CHARS}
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
                setHits(null);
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

      {hits ? (
        <section
          aria-live="polite"
          className="rounded-2xl border border-border bg-surface-muted p-5"
        >
          <h2 className="text-base font-semibold text-ink">{t.result.title}</h2>
          <p className="mt-2 text-sm text-ink">
            {hits.length ? format.plural(t.result.summary, hits.length) : t.result.clean}
          </p>
          {hits.length ? (
            <ul className="mt-4 flex flex-col gap-4">
              {hits.map((hit) => (
                <li key={hit.flag} className="border-b border-border pb-4">
                  <h3 className="text-sm font-semibold text-fail-ink">{t.flags[hit.flag].title}</h3>
                  <p className="mt-1 text-sm text-ink">{t.flags[hit.flag].why}</p>
                  <p className="mt-1 text-sm text-muted">
                    {fmt(t.result.found, {
                      found: format.list(hit.found.map((item) => `"${item}"`)),
                    })}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
          <h3 className="mt-5 text-sm font-semibold text-ink">{t.next.title}</h3>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-ink">
            {STEPS.map((step) => (
              <li key={step}>{t.next.steps[step]}</li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
