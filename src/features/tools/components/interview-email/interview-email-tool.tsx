"use client";

import { useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { CopyButton, useCopy } from "@/features/tools/components/shared/answer-letter";
import { Choices } from "@/features/tools/components/shared/choices";
import { LetterText, Paper, PaperPanel } from "@/features/tools/components/shared/letter-paper";
import { WorkColumn, WorkError, WorkForm } from "@/features/tools/components/shared/workbench";
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import {
  INTERVIEW_EMAILS,
  interviewEmail,
  type InterviewEmailKind,
} from "@/features/tools/lib/letter/interview-email";
import { dayToDate, parseDay } from "@/features/tools/lib/notice/period";

type Text = "name" | "contact" | "company" | "role" | "detail";

const HALF = "w-full sm:w-[calc(50%-0.5rem)]";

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
  const [days, setDays] = useState({ interview: "", application: "" });
  const which = kind === "checkIn" ? "application" : "interview";
  const date = parseDay(days[which]);

  const orBlank = (key: "name" | "company" | "role") => text[key].trim() || `[${t[key]}]`;
  const email = interviewEmail(words, {
    ...text,
    kind,
    name: orBlank("name"),
    company: orBlank("company"),
    role: orBlank("role"),
    day: date ? formatFor(locale).date(dayToDate(date), { dateStyle: "long" }) : "",
  });
  const copying = useCopy(`${email.subject}\n\n${email.body}`);
  const copiedBlanks =
    copying.done && ![text.name, text.company, text.role].every((value) => value.trim());
  const edit = (key: Text) => (event: { target: { value: string } }) =>
    setText((now) => ({ ...now, [key]: event.target.value }));

  return (
    <WorkColumn live>
      <WorkForm title={t.title} onSubmit={(event) => event.preventDefault()}>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-5">
          <Choices
            legend={t.kind}
            options={INTERVIEW_EMAILS.map((key) => ({ value: key, label: t.kinds[key] }))}
            value={kind}
            onChange={setKind}
            className="w-full"
          />
          <Field label={t.name} className={HALF}>
            <Input autoComplete="name" value={text.name} onChange={edit("name")} />
          </Field>
          <Field label={t.contact} className={HALF}>
            <Input autoComplete="off" value={text.contact} onChange={edit("contact")} />
          </Field>
          <Field label={t.company} className={HALF}>
            <Input autoComplete="off" value={text.company} onChange={edit("company")} />
          </Field>
          <Field label={t.role} className={HALF}>
            <Input autoComplete="off" value={text.role} onChange={edit("role")} />
          </Field>
          <Field label={t.day[which]} className="w-full sm:[&_input]:w-[calc(50%-0.5rem)]">
            <Input
              type="date"
              value={days[which]}
              onChange={(event) => setDays((now) => ({ ...now, [which]: event.target.value }))}
            />
          </Field>
          {kind === "thankYou" ? (
            <Field label={t.detail} hint={t.detailHint} className="w-full">
              <Input autoComplete="off" value={text.detail} onChange={edit("detail")} />
            </Field>
          ) : null}
        </div>
      </WorkForm>

      <PaperPanel
        id="email-answer"
        title={t.result.title}
        actions={
          <CopyButton
            copying={copying}
            variant="primary"
            words={{ copy: t.result.copy, copied: t.result.copied }}
          />
        }
      >
        <div className="min-h-11 text-[14.5px]/[1.5] text-pretty text-(--deep) max-sm:min-h-16 max-sm:px-1">
          {copying.failed ? (
            <WorkError>{t.result.cantCopy}</WorkError>
          ) : (
            <p role="status" className={cn(copiedBlanks && "font-semibold")}>
              {copiedBlanks ? t.result.blanks : t.timing[kind]}
            </p>
          )}
        </div>
        <Paper>
          <p className="border-b border-border pb-4 text-[15px]/6 text-muted">
            {t.result.subject}:{" "}
            <span className="font-semibold text-ink">
              <LetterText>{email.subject}</LetterText>
            </span>
          </p>
          <p className="pt-5 whitespace-pre-line">
            <LetterText>{email.body}</LetterText>
          </p>
        </Paper>
      </PaperPanel>
    </WorkColumn>
  );
}
