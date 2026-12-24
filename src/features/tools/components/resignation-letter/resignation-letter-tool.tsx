"use client";

import { useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CopyButton, useCopy } from "@/features/tools/components/shared/answer-letter";
import { Choices } from "@/features/tools/components/shared/choices";
import { LetterText, Paper, PaperPanel } from "@/features/tools/components/shared/letter-paper";
import {
  WorkColumn,
  WorkCheck,
  WorkError,
  WorkForm,
} from "@/features/tools/components/shared/workbench";
import { useLocalDay } from "@/features/tools/lib/dates/use-local-day";
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import {
  RESIGNATION_REASONS,
  RESIGNATION_TONES,
  resignationLetter,
  type ResignationReason,
  type ResignationTone,
} from "@/features/tools/lib/letter/resignation";

type Text = "name" | "manager" | "company" | "role";

const HALF = "w-full sm:w-[calc(50%-0.5rem)]";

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

  const blank = (value: string, label: string) => value.trim() || `[${label}]`;
  const letter = resignationLetter(words, {
    name: blank(text.name, t.name),
    manager: text.manager,
    company: blank(text.company, t.company),
    role: blank(text.role, t.role),
    lastDay: blank(longDate(lastDay, locale), t.lastDay),
    reason,
    tone,
    help,
    immediate,
  });
  const copying = useCopy(letter.body);
  const edit = (key: Text) => (event: { target: { value: string } }) =>
    setText((now) => ({ ...now, [key]: event.target.value }));

  return (
    <WorkColumn live>
      <WorkForm title={t.title} onSubmit={(event) => event.preventDefault()}>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-5">
          <Field label={t.name} className={HALF}>
            <Input autoComplete="name" value={text.name} onChange={edit("name")} />
          </Field>
          <Field label={t.manager} className={HALF}>
            <Input autoComplete="off" value={text.manager} onChange={edit("manager")} />
          </Field>
          <Field label={t.company} className={HALF}>
            <Input autoComplete="organization" value={text.company} onChange={edit("company")} />
          </Field>
          <Field label={t.role} className={HALF}>
            <Input autoComplete="organization-title" value={text.role} onChange={edit("role")} />
          </Field>
          <Field label={t.reason} className={HALF}>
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
          <Choices
            legend={t.tone}
            options={RESIGNATION_TONES.map((key) => ({ value: key, label: t.tones[key] }))}
            value={tone}
            onChange={setTone}
            className={`${HALF} self-start`}
          />
          <Field
            label={t.lastDay}
            hint={t.lastDayHint}
            className="w-full sm:[&_input]:w-[calc(50%-0.5rem)]"
          >
            <Input
              type="date"
              value={lastDay}
              disabled={immediate}
              onChange={(event) => setLastDay(event.target.value)}
            />
          </Field>
        </div>
        <div className="flex flex-col gap-3 max-sm:gap-0">
          <WorkCheck label={t.immediate} checked={immediate} onChange={setImmediate} />
          <WorkCheck label={t.help} checked={help} onChange={setHelp} />
        </div>
      </WorkForm>

      <PaperPanel
        id="letter-answer"
        title={t.result.title}
        actions={
          <CopyButton
            copying={copying}
            variant="primary"
            words={{ copy: t.result.copy, copied: t.result.copied }}
          />
        }
      >
        {copying.failed ? <WorkError>{t.result.cantCopy}</WorkError> : null}
        <p className="rounded-[10px] bg-surface px-11 py-3 text-[15px]/6 break-words text-muted max-sm:px-5">
          {t.result.subject}:{" "}
          <span className="font-medium text-ink">
            <LetterText>{letter.subject}</LetterText>
          </span>
        </p>
        <Paper className="whitespace-pre-line">
          <LetterText>{letter.body}</LetterText>
        </Paper>
      </PaperPanel>
    </WorkColumn>
  );
}
