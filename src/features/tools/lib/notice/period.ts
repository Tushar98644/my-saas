// Works out a last working day from the day notice is given, on plain calendar dates (no time zones).
export const NOTICE_UNITS = ["days", "weeks", "months"] as const;
export type NoticeUnit = (typeof NOTICE_UNITS)[number];

export type CalendarDay = { year: number; month: number; day: number };

const toDate = ({ year, month, day }: CalendarDay) => new Date(Date.UTC(year, month - 1, day));
const fromDate = (date: Date): CalendarDay => ({
  year: date.getUTCFullYear(),
  month: date.getUTCMonth() + 1,
  day: date.getUTCDate(),
});

// Null while the year is still being typed too (0002).
export function parseDay(value: string): CalendarDay | null {
  const [year, month, day] = value.split("-").map(Number);
  return year && year > 999 && month && day ? { year, month, day } : null;
}

// A month later lands on the same date, or the month's last day when it's shorter (31 January + 1 month = 28 February).
function addMonths(start: CalendarDay, months: number): CalendarDay {
  const total = start.month - 1 + months;
  const year = start.year + Math.floor(total / 12);
  const month = (total % 12) + 1;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { year, month, day: Math.min(start.day, last) };
}

function addDays(start: CalendarDay, days: number): CalendarDay {
  const date = toDate(start);
  date.setUTCDate(date.getUTCDate() + days);
  return fromDate(date);
}

export type NoticeResult = {
  // The day notice ends, and the last Monday to Friday day up to it.
  lastDay: CalendarDay;
  lastWorkday: CalendarDay;
  calendarDays: number;
  workingDays: number;
};

// countFirstDay: the day notice is given is day 1, so the period ends a day earlier, as many employers in India count it.
export function noticeEnd(
  given: CalendarDay,
  amount: number,
  unit: NoticeUnit,
  countFirstDay = false,
): NoticeResult {
  const end =
    unit === "months"
      ? addMonths(given, amount)
      : addDays(given, unit === "weeks" ? amount * 7 : amount);
  const lastDay = countFirstDay ? addDays(end, -1) : end;
  const from = countFirstDay ? given : addDays(given, 1);
  let workingDays = 0;
  for (let day = toDate(from); day <= toDate(lastDay); day.setUTCDate(day.getUTCDate() + 1)) {
    const weekday = day.getUTCDay();
    if (weekday !== 0 && weekday !== 6) workingDays += 1;
  }
  const calendarDays =
    Math.round((toDate(lastDay).getTime() - toDate(from).getTime()) / 86_400_000) + 1;
  const weekday = toDate(lastDay).getUTCDay();
  const friday = addDays(lastDay, weekday === 6 ? -1 : weekday === 0 ? -2 : 0);
  // Notice given and over within one weekend has no working day before it.
  const lastWorkday = toDate(friday) < toDate(given) ? lastDay : friday;
  return { lastDay, lastWorkday, calendarDays, workingDays };
}

export function dayToDate({ year, month, day }: CalendarDay): Date {
  return new Date(year, month - 1, day);
}
