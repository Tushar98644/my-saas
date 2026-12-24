"use client";

import { useId, useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Select } from "@/components/ui/select";
import { Choices } from "@/features/tools/components/shared/choices";
import {
  ANSWER_NOTE,
  Answer,
  AnswerValue,
  WorkColumn,
  WorkCheck,
  WorkError,
  WorkForm,
} from "@/features/tools/components/shared/workbench";
import { useLocalDay } from "@/features/tools/lib/dates/use-local-day";
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import {
  NOTICE_UNITS,
  dayToDate,
  noticeEnd,
  parseDay,
  type CalendarDay,
  type NoticeUnit,
} from "@/features/tools/lib/notice/period";
import { LAST_DAY, NoticeMonth } from "./notice-month";

const MAX: Record<NoticeUnit, number> = { days: 365, weeks: 52, months: 12 };
const USUAL: Record<NoticeUnit, string> = { days: "30", weeks: "2", months: "1" };
const BLANK = "–";
const COMMON = ["2-weeks", "30-days", "1-months", "60-days", "90-days", "3-months"] as const;

export function NoticePeriodTool({
  t,
  locale,
}: {
  t: Messages["noticePeriod"]["tool"];
  locale: Locale;
}) {
  const format = formatFor(locale);
  const [picked, setGiven] = useState<string | null>(null);
  const [typed, setAmount] = useState<string | null>(null);
  // Something that is no number ("--"): the browser shows it but gives its value as empty.
  const [unreadable, setUnreadable] = useState(false);
  const [unit, setUnit] = useState<NoticeUnit>("days");
  const [countFirstDay, setCountFirstDay] = useState(false);
  const limitId = useId();

  const today = useLocalDay();
  const given = picked ?? today;
  const amount = typed ?? USUAL[unit];

  const start = parseDay(given);
  const length = Number(amount);
  const valid = Number.isInteger(length) && length >= 1 && length <= MAX[unit];
  const wrong = unreadable || (amount !== "" && !valid);
  const result = start && valid ? noticeEnd(start, length, unit, countFirstDay) : null;
  const written = (day: CalendarDay | undefined, length: "long" | "short") =>
    day
      ? format.date(dayToDate(day), {
          weekday: length,
          month: length,
          day: "numeric",
          year: "numeric",
        })
      : BLANK;

  const period = `${amount}-${unit}`;
  const common = COMMON.map((value) => {
    const [count, name] = value.split("-") as [string, NoticeUnit];
    const label = format.number(Number(count), {
      style: "unit",
      unit: name.slice(0, -1),
      unitDisplay: "long",
    });
    return { value, label };
  });
  const facts = [
    { label: t.result.ends, value: written(result?.lastDay, "short"), mark: LAST_DAY },
    {
      label: t.result.calendar,
      value: result ? format.number(result.calendarDays) : BLANK,
      mark: "bg-(--soft)",
    },
    { label: t.result.working, value: result ? format.number(result.workingDays) : BLANK },
  ];

  return (
    <WorkColumn live>
      <WorkForm title={t.title} onSubmit={(event) => event.preventDefault()}>
        <div className="flex flex-wrap gap-x-4 gap-y-5">
          <Field label={t.given} className="w-full sm:[&_input]:w-[calc(50%-0.5rem)]">
            <Input
              type="date"
              max="9999-12-31"
              value={given}
              onChange={(event) => setGiven(event.target.value)}
            />
          </Field>
          <Field label={t.amount} className="flex-1">
            <NumberInput
              min={1}
              max={MAX[unit]}
              value={amount}
              invalid={wrong}
              aria-describedby={limitId}
              onChange={({ target }) => {
                setAmount(target.value);
                setUnreadable(target.validity.badInput);
              }}
            />
          </Field>
          <Field label={t.unit} className="flex-1">
            <Select value={unit} onChange={(event) => setUnit(event.target.value as NoticeUnit)}>
              {NOTICE_UNITS.map((key) => (
                <option key={key} value={key}>
                  {t.units[key]}
                </option>
              ))}
            </Select>
          </Field>
          <div className="-mt-3 w-full">
            {wrong ? (
              <WorkError id={limitId}>{t.limit[unit]}</WorkError>
            ) : (
              <p id={limitId} className="text-sm text-muted">
                {t.limit[unit]}
              </p>
            )}
          </div>
          <Choices
            legend={t.amount}
            hideLegend
            options={common}
            value={period as (typeof COMMON)[number]}
            onChange={(value) => {
              const [count, name] = value.split("-") as [string, NoticeUnit];
              setAmount(count);
              setUnit(name);
              setUnreadable(false);
            }}
          />
        </div>
        <WorkCheck
          label={t.countFirstDay}
          hint={t.countFirstDayHint}
          checked={countFirstDay}
          onChange={setCountFirstDay}
        />
      </WorkForm>

      <Answer id="notice-answer" title={t.result.title}>
        <AnswerValue className="max-sm:text-[length:min(6.4vw,26px)]">
          {written(result?.lastWorkday, "long")}
        </AnswerValue>
        <div className="grid gap-x-8 gap-y-5 border-t border-border pt-5 sm:grid-cols-[266px_minmax(0,1fr)]">
          <NoticeMonth
            given={start}
            result={result}
            countFirstDay={countFirstDay}
            format={format}
          />
          <dl className="divide-y divide-border max-sm:border-t max-sm:border-border">
            {facts.map(({ label, value, mark }) => (
              <div key={label} className="flex flex-col-reverse gap-0.5 py-3 sm:first:pt-0">
                <dt className="flex items-center gap-2 text-[14px]/5 text-muted">
                  {mark ? (
                    <span aria-hidden className={cn("size-3.5 flex-none rounded-full", mark)} />
                  ) : null}
                  {label}
                </dt>
                <dd className="font-display text-[24px]/[1.2] text-ink lining-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className={ANSWER_NOTE}>{t.result.note}</p>
      </Answer>
    </WorkColumn>
  );
}
