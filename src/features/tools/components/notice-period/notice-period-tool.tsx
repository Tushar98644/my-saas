"use client";

import { useId, useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  ANSWER_LIST,
  ANSWER_NOTE,
  Answer,
  AnswerRow,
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
import {
  NOTICE_UNITS,
  dayToDate,
  noticeEnd,
  parseDay,
  type CalendarDay,
  type NoticeUnit,
} from "@/features/tools/lib/notice/period";

const MAX: Record<NoticeUnit, number> = { days: 365, weeks: 52, months: 12 };
// Stands in the box until a number is typed, so picking another unit is never an error by itself.
const USUAL: Record<NoticeUnit, string> = { days: "30", weeks: "2", months: "1" };
// Holds the answer's place until there is one, so nothing moves when it comes.
const BLANK = "–";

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

  return (
    <WorkColumn>
      <WorkForm onSubmit={(event) => event.preventDefault()}>
        <div className="flex flex-wrap gap-x-4 gap-y-5">
          <Field label={t.given} className="w-full sm:w-auto sm:flex-1">
            <Input
              type="date"
              max="9999-12-31"
              value={given}
              onChange={(event) => setGiven(event.target.value)}
            />
          </Field>
          <Field label={t.amount} className="flex-1">
            <Input
              type="number"
              inputMode="numeric"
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
          {/* Starts under the number it belongs to, past the date. */}
          <div className="-mt-3 w-full sm:pl-[calc((100%-2rem)/3+1rem)]">
            {wrong ? (
              <WorkError id={limitId}>{t.limit[unit]}</WorkError>
            ) : (
              <p id={limitId} className="text-sm text-muted">
                {t.limit[unit]}
              </p>
            )}
          </div>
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
        <ul className={ANSWER_LIST}>
          <AnswerRow label={t.result.ends}>{written(result?.lastDay, "short")}</AnswerRow>
          <AnswerRow label={t.result.calendar}>
            {result ? format.number(result.calendarDays) : BLANK}
          </AnswerRow>
          <AnswerRow label={t.result.working}>
            {result ? format.number(result.workingDays) : BLANK}
          </AnswerRow>
        </ul>
        <p className={ANSWER_NOTE}>{t.result.note}</p>
      </Answer>
    </WorkColumn>
  );
}
