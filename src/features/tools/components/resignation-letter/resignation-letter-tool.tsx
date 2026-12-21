"use client";

import { useState } from "react";
import { SiteButton } from "@/components/site/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useLocalDay } from "@/features/tools/lib/dates/use-local-day";
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import {
  RESIGNATION_REASONS,
  RESIGNATION_TONES,
  resignationLetter,
  resignationReady,
  type ResignationReason,
  type ResignationTone,
} from "@/features/tools/lib/letter/resignation";

type Text = "name" | "manager" | "company" | "role";

// A date input's yyyy-mm-dd, written out in the page's language; empty when unset.
function longDate(value: string, locale: Locale): string {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return "";
  return formatFor(locale).date(new Date(year, month - 1, day), { dateStyle: "long" });
}

export function ResignationLetterTool({
  t,
  words,
  locale,
  startInDays,
}: {
  t: Messages["resignationLetter"]["tool"];
  words: Messages["resignationLetter"]["letter"];
  locale: Locale;
  // The two weeks' notice page starts the last day this many days from today.
  startInDays?: number;
}) {
  const [text, setText] = useState<Record<Text, string>>({
    name: "",
    manager: "",
    company: "",
    role: "",
  });
  const [picked, setLastDay] = useState<string | null>(null);
  const [reason, setReason] = useState<ResignationReason>("none");
  const [tone, setTone] = useState<ResignationTone>("formal");
  const [help, setHelp] = useState(true);
  const [immediate, setImmediate] = useState(false);
  const startDay = useLocalDay(startInDays ?? 0);
  const lastDay = picked ?? (startInDays === undefined ? "" : startDay);
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");

  const input = { ...text, lastDay: longDate(lastDay, locale), reason, tone, help, immediate };
  const letter = resignationReady(input) ? resignationLetter(words, input) : null;
  const edit = (key: Text) => (event: { target: { value: string } }) => {
    setText((now) => ({ ...now, [key]: event.target.value }));
    setCopy("idle");
  };

  async function copyLetter() {
    if (!letter) return;
    try {
      await navigator.clipboard.writeText(letter.body);
      setCopy("done");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.name}>
          <Input autoComplete="name" value={text.name} onChange={edit("name")} />
        </Field>
        <Field label={t.manager}>
          <Input autoComplete="off" value={text.manager} onChange={edit("manager")} />
        </Field>
        <Field label={t.company}>
          <Input autoComplete="organization" value={text.company} onChange={edit("company")} />
        </Field>
        <Field label={t.role}>
          <Input autoComplete="organization-title" value={text.role} onChange={edit("role")} />
        </Field>
        <Field label={t.lastDay} hint={t.lastDayHint}>
          <Input
            type="date"
            value={lastDay}
            disabled={immediate}
            onChange={(event) => setLastDay(event.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4 self-start">
          <Field label={t.reason}>
            <Select
              value={reason}
              onChange={(event) => setReason(event.target.value as ResignationReason)}
            >
              {RESIGNATION_REASONS.map((key) => (
                <option key={key} value={key}>
                  {t.reasons[key]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.tone}>
            <Select
              value={tone}
              onChange={(event) => setTone(event.target.value as ResignationTone)}
            >
              {RESIGNATION_TONES.map((key) => (
                <option key={key} value={key}>
                  {t.tones[key]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          className="size-4 accent-current"
          checked={immediate}
          onChange={(event) => setImmediate(event.target.checked)}
        />
        {t.immediate}
      </label>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          className="size-4 accent-current"
          checked={help}
          onChange={(event) => setHelp(event.target.checked)}
        />
        {t.help}
      </label>

      <section aria-live="polite" className="rounded-2xl border border-border bg-surface-muted p-5">
        <h2 className="text-base font-semibold text-ink">{t.result.title}</h2>
        {letter ? (
          <>
            <p className="mt-3 text-sm text-muted">
              {t.result.subject}: <span className="font-medium text-ink">{letter.subject}</span>
            </p>
            <div className="mt-3 rounded-xl border border-border bg-surface p-5 text-[15px] leading-relaxed whitespace-pre-line text-ink">
              {letter.body}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <SiteButton onClick={copyLetter}>
                {copy === "done" ? t.result.copied : t.result.copy}
              </SiteButton>
              {copy === "failed" ? (
                <p className="text-sm font-medium text-fail-ink">{t.result.cantCopy}</p>
              ) : null}
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted">{t.empty}</p>
        )}
      </section>
    </div>
  );
}
