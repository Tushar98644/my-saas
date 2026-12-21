"use client";

import { useState } from "react";
import { SiteButton } from "@/components/site/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import {
  INTERVIEW_EMAILS,
  interviewEmail,
  interviewEmailReady,
  type InterviewEmailKind,
} from "@/features/tools/lib/letter/interview-email";

type Text = "name" | "contact" | "company" | "role" | "detail";

function longDate(value: string, locale: Locale): string {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return "";
  return formatFor(locale).date(new Date(year, month - 1, day), { dateStyle: "long" });
}

export function InterviewEmailTool({
  t,
  words,
  locale,
}: {
  t: Messages["interviewEmail"]["tool"];
  words: Messages["interviewEmail"]["email"];
  locale: Locale;
}) {
  const [kind, setKind] = useState<InterviewEmailKind>("thankYou");
  const [text, setText] = useState<Record<Text, string>>({
    name: "",
    contact: "",
    company: "",
    role: "",
    detail: "",
  });
  const [day, setDay] = useState("");
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");

  const input = { kind, ...text, day: longDate(day, locale) };
  const email = interviewEmailReady(input) ? interviewEmail(words, input) : null;
  const edit = (key: Text) => (event: { target: { value: string } }) => {
    setText((now) => ({ ...now, [key]: event.target.value }));
    setCopy("idle");
  };

  async function copyEmail() {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(`${email.subject}\n\n${email.body}`);
      setCopy("done");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Field label={t.kind}>
        <Select
          value={kind}
          onChange={(event) => setKind(event.target.value as InterviewEmailKind)}
        >
          {INTERVIEW_EMAILS.map((key) => (
            <option key={key} value={key}>
              {t.kinds[key]}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.name}>
          <Input autoComplete="name" value={text.name} onChange={edit("name")} />
        </Field>
        <Field label={t.contact}>
          <Input autoComplete="off" value={text.contact} onChange={edit("contact")} />
        </Field>
        <Field label={t.company}>
          <Input autoComplete="organization" value={text.company} onChange={edit("company")} />
        </Field>
        <Field label={t.role}>
          <Input autoComplete="organization-title" value={text.role} onChange={edit("role")} />
        </Field>
        <Field label={t.day}>
          <Input type="date" value={day} onChange={(event) => setDay(event.target.value)} />
        </Field>
        {kind === "thankYou" ? (
          <Field label={t.detail} hint={t.detailHint}>
            <Input autoComplete="off" value={text.detail} onChange={edit("detail")} />
          </Field>
        ) : null}
      </div>

      <section aria-live="polite" className="rounded-2xl border border-border bg-surface-muted p-5">
        <h2 className="text-base font-semibold text-ink">{t.result.title}</h2>
        <p className="mt-1 text-sm text-muted">{t.timing[kind]}</p>
        {email ? (
          <>
            <p className="mt-3 text-sm text-muted">
              {t.result.subject}: <span className="font-medium text-ink">{email.subject}</span>
            </p>
            <div className="mt-3 rounded-xl border border-border bg-surface p-5 text-[15px] leading-relaxed whitespace-pre-line text-ink">
              {email.body}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <SiteButton onClick={copyEmail}>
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
