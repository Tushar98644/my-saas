"use client";

import { useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  AnswerLetter,
  CopyButton,
  useCopy,
} from "@/features/tools/components/shared/answer-letter";
import {
  ANSWER_NOTE,
  Answer,
  Workbench,
  WorkError,
  WorkForm,
} from "@/features/tools/components/shared/workbench";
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
  // Two different days: when you applied isn't when the interview was.
  const [days, setDays] = useState({ interview: "", application: "" });
  const which = kind === "checkIn" ? "application" : "interview";
  const date = parseDay(days[which]);

  // A blank named after its field until it is filled in, so the email is there from the start.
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
    <Workbench>
      <WorkForm onSubmit={(event) => event.preventDefault()}>
        <div className="flex flex-wrap gap-x-4 gap-y-5">
          <Field label={t.kind} className="w-full">
            <Select
              className="sm:w-72 sm:max-w-full"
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
          <Field label={t.day[which]} className="w-full sm:[&_input]:w-40">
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

      <Answer
        id="email-answer"
        title={t.result.title}
        live={false}
        actions={
          <CopyButton
            copying={copying}
            variant="primary"
            words={{ copy: t.result.copy, copied: t.result.copied }}
          />
        }
      >
        {/* Two lines tall where the longest of these takes two, so the email under it stays where it is. */}
        <div className="max-sm:min-h-10 lg:max-xl:min-h-10">
          {copying.failed ? (
            <WorkError>{t.result.cantCopy}</WorkError>
          ) : (
            <p role="status" className={cn(ANSWER_NOTE, copiedBlanks && "font-medium text-ink")}>
              {copiedBlanks ? t.result.blanks : t.timing[kind]}
            </p>
          )}
        </div>
        {/* As tall as the longest form beside it, so the page keeps its height for each email and as it is filled in. */}
        <div className="flex flex-col gap-4 break-words lg:min-h-115 xl:min-h-97">
          <AnswerLetter subject={email.subject} subjectLabel={t.result.subject} body={email.body} />
        </div>
      </Answer>
    </Workbench>
  );
}
