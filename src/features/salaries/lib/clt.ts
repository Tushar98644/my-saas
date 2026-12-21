// Brazil's hourly pay (valor da hora): the monthly salary divided by the week's divisor, 30 days of the weekly
// hours spread over 6 days (44 ÷ 6 × 30 = 220), so the paid weekly rest is in it. Emenda Constitucional 141/2026
// (DOU 16/10/2026, art. 6) cuts the legal week to 42 hours two months after publication, 16/12/2026, and to 40 a
// year later, 16/12/2027; Decreto 13.173/2026 (art. 5) sets their divisors, 210 and 200.
export type CltWeek = {
  hours: 44 | 42 | 40;
  divisor: 220 | 210 | 200;
  // The first and last day the week is the legal maximum, in Brasília's calendar (YYYY-MM-DD).
  from?: string;
  until?: string;
};

export const CLT_WEEKS: readonly CltWeek[] = [
  { hours: 44, divisor: 220, until: "2026-12-15" },
  { hours: 42, divisor: 210, from: "2026-12-16", until: "2027-12-15" },
  { hours: 40, divisor: 200, from: "2027-12-16" },
];

// The day in Brasília, as YYYY-MM-DD.
function brasiliaDay(on: Date): string {
  return on.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

// The legal week on a day: pages are built daily, so they move to 42 hours on 16/12/2026 and 40 on 16/12/2027.
export function cltWeekOn(on: Date = new Date()): CltWeek {
  const day = brasiliaDay(on);
  return (
    CLT_WEEKS.find(
      (week) => (!week.from || week.from <= day) && (!week.until || day <= week.until),
    ) ?? CLT_WEEKS[CLT_WEEKS.length - 1]!
  );
}

// A month's pay by the hour, and an hour's by the month, on a divisor.
export function cltHour(month: number, divisor: number): number {
  return month / divisor;
}

export function cltMonth(hour: number, divisor: number): number {
  return hour * divisor;
}
