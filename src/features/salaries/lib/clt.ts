// Monthly pay ÷ (weekly hours ÷ 6 × 30); EC 141/2026 cuts the legal week to 42, then 40 hours.
export type CltWeek = {
  hours: 44 | 42 | 40;
  divisor: 220 | 210 | 200;
  from?: string;
  until?: string;
};

export const CLT_WEEKS: readonly CltWeek[] = [
  { hours: 44, divisor: 220, until: "2026-12-15" },
  { hours: 42, divisor: 210, from: "2026-12-16", until: "2027-12-15" },
  { hours: 40, divisor: 200, from: "2027-12-16" },
];

function brasiliaDay(on: Date): string {
  return on.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

// Pages are built daily, so they move to 42 and 40 hours on the legal dates by themselves.
export function cltWeekOn(on: Date = new Date()): CltWeek {
  const day = brasiliaDay(on);
  return (
    CLT_WEEKS.find(
      (week) => (!week.from || week.from <= day) && (!week.until || day <= week.until),
    ) ?? CLT_WEEKS[CLT_WEEKS.length - 1]!
  );
}

export function cltHour(month: number, divisor: number): number {
  return month / divisor;
}

export function cltMonth(hour: number, divisor: number): number {
  return hour * divisor;
}
