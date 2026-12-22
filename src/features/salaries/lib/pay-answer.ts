// What the pay calculator answers, as text: the same code prints a page's answer (src/lean/pages/salary-parts.tsx) and
// writes the next one in the browser (src/lean/client/calc.ts).
import { fmt } from "@/i18n/fmt";
import { PAY_PERIODS, payIn, type PayPeriod, type WorkSchedule } from "./convert";

export type PayQuestion = {
  amount: number;
  from: PayPeriod;
  schedule: WorkSchedule;
  currency: string;
  // The page's Intl locale.
  tag: string;
  // Brazil's CLT week (./clt.ts), which its pages name the hour and the month by.
  divisor?: number;
};

type Asked = "hour" | "month" | "year";
export type PayWords = {
  // "{amount} an hour", "{amount} a month", "{amount} a year".
  labels: Record<Asked, string>;
  // What an hour's pay and a year's are answered in; any other is answered by the hour.
  asks: { hour: Asked; year: Asked };
  // The small print, with {hours}, {weeks} and the {total} of hours in a year.
  note: string;
};

// `rows` by period, `main` for the one thing it comes down to, `month14` for Spain's 14 payments a year, `cltHour` and
// `cltMonth` for Brazil. `twin`: the period's row that would only say the main answer again. Brazil's main answer is the
// CLT's, so none of its periods do.
export function payAnswer(
  { amount, from, schedule, currency, tag, divisor }: PayQuestion,
  { labels, asks, note }: PayWords,
): { rows: Record<string, string>; twin?: string; note: string } {
  const money = (value: number, digits: number) =>
    new Intl.NumberFormat(tag, {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: "always",
    }).format(value);
  const pay = payIn(amount, from, schedule);
  const cltMonth = from === "hour" ? amount * (divisor ?? 0) : pay.month;
  const cltHour = divisor ? cltMonth / divisor : pay.hour;
  const asked = from === "hour" || from === "year" ? asks[from] : "hour";
  const answer = { hour: cltHour, month: divisor ? cltMonth : pay.month, year: pay.year }[asked];
  const plain = new Intl.NumberFormat(tag, { useGrouping: "always" });
  return {
    twin: divisor ? undefined : asked,
    rows: {
      ...Object.fromEntries(
        PAY_PERIODS.map((key) => [key, money(pay[key], key === "hour" ? 2 : 0)]),
      ),
      main: fmt(labels[asked], { amount: money(answer, asked === "hour" ? 2 : 0) }),
      month14: money(pay.year / 14, 0),
      ...(divisor ? { cltHour: money(cltHour, 2), cltMonth: money(cltMonth, 0) } : {}),
    },
    note: fmt(note, {
      hours: plain.format(schedule.hoursPerWeek),
      weeks: plain.format(schedule.weeksPerYear),
      total: plain.format(schedule.hoursPerWeek * schedule.weeksPerYear),
    }),
  };
}
