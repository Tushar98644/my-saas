import { fmt } from "@/i18n/fmt";
import { PAY_PERIODS, payIn, type PayPeriod, type WorkSchedule } from "./convert";

export type PayQuestion = {
  amount: number;
  from: PayPeriod;
  schedule: WorkSchedule;
  currency: string;
  tag: string;
  divisor?: number;
};

type Asked = "hour" | "month" | "year";
export type PayWords = {
  labels: Record<Asked, string>;
  asks: { hour: Asked; year: Asked };
  note: string;
};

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
