"use client";

import { useState } from "react";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useLocalDay } from "@/features/tools/lib/dates/use-local-day";
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import {
  NOTICE_UNITS,
  dayToDate,
  noticeEnd,
  parseDay,
  type NoticeUnit,
} from "@/features/tools/lib/notice/period";

const MAX: Record<NoticeUnit, number> = { days: 365, weeks: 52, months: 12 };

export function NoticePeriodTool({
  t,
  locale,
}: {
  t: Messages["noticePeriod"]["tool"];
  locale: Locale;
}) {
  const format = formatFor(locale);
  const [picked, setGiven] = useState<string | null>(null);
  const [amount, setAmount] = useState("30");
  const [unit, setUnit] = useState<NoticeUnit>("days");
  const [countFirstDay, setCountFirstDay] = useState(false);

  const today = useLocalDay();
  const given = picked ?? today;

  const start = parseDay(given);
  const length = Number(amount);
  const valid = Number.isInteger(length) && length >= 1 && length <= MAX[unit];
  const result = start && valid ? noticeEnd(start, length, unit, countFirstDay) : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto]">
        <Field label={t.given}>
          <Input type="date" value={given} onChange={(event) => setGiven(event.target.value)} />
        </Field>
        <Field label={t.amount}>
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX[unit]}
            value={amount}
            invalid={Boolean(amount) && !valid}
            onChange={(event) => setAmount(event.target.value)}
          />
        </Field>
        <Field label={t.unit}>
          <Select value={unit} onChange={(event) => setUnit(event.target.value as NoticeUnit)}>
            {NOTICE_UNITS.map((key) => (
              <option key={key} value={key}>
                {t.units[key]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="size-4 accent-current"
            checked={countFirstDay}
            onChange={(event) => setCountFirstDay(event.target.checked)}
          />
          {t.countFirstDay}
        </label>
        <p className="mt-1 pl-6 text-sm text-muted">{t.countFirstDayHint}</p>
      </div>

      <section aria-live="polite" className="rounded-2xl border border-border bg-surface-muted p-5">
        <h2 className="text-base font-semibold text-ink">{t.result.title}</h2>
        {!valid && amount ? (
          <p className="mt-2 text-sm font-medium text-fail-ink">{t.invalid}</p>
        ) : result ? (
          <>
            <p className="mt-3 text-2xl font-semibold text-ink">
              {format.date(dayToDate(result.lastDay), { dateStyle: "full" })}
            </p>
            <ul className="mt-3 space-y-1 text-sm text-ink">
              <li>{format.plural(t.result.calendar, result.calendarDays)}</li>
              <li>{format.plural(t.result.working, result.workingDays)}</li>
            </ul>
            {result.weekday === 0 || result.weekday === 6 ? (
              <p className="mt-3 text-sm font-medium text-ink">{t.result.weekend}</p>
            ) : null}
            <p className="mt-3 text-sm text-muted">{t.result.note}</p>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted">{t.empty}</p>
        )}
      </section>
    </div>
  );
}
