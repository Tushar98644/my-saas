// Turns pay in one period into every other period, before tax, for the salary to hourly calculator.
export const PAY_PERIODS = ["hour", "day", "week", "biweek", "month", "year"] as const;
export type PayPeriod = (typeof PAY_PERIODS)[number];

export type WorkSchedule = { hoursPerWeek: number; daysPerWeek: number; weeksPerYear: number };

export const DEFAULT_SCHEDULE: WorkSchedule = {
  hoursPerWeek: 40,
  daysPerWeek: 5,
  weeksPerYear: 52,
};

export const SCHEDULE_LIMITS = {
  hoursPerWeek: { min: 1, max: 100 },
  daysPerWeek: { min: 1, max: 7 },
  weeksPerYear: { min: 1, max: 52 },
} as const satisfies Record<keyof WorkSchedule, { min: number; max: number }>;

export function validSchedule(schedule: WorkSchedule): boolean {
  return (Object.keys(SCHEDULE_LIMITS) as (keyof WorkSchedule)[]).every((key) => {
    const value = schedule[key];
    const { min, max } = SCHEDULE_LIMITS[key];
    return Number.isFinite(value) && value >= min && value <= max;
  });
}

// How many of each period fit in a working year.
function perYear(
  period: PayPeriod,
  { hoursPerWeek, daysPerWeek, weeksPerYear }: WorkSchedule,
): number {
  switch (period) {
    case "hour":
      return hoursPerWeek * weeksPerYear;
    case "day":
      return daysPerWeek * weeksPerYear;
    case "week":
      return weeksPerYear;
    case "biweek":
      return weeksPerYear / 2;
    case "month":
      return 12;
    case "year":
      return 1;
  }
}

export function payIn(
  amount: number,
  from: PayPeriod,
  schedule: WorkSchedule = DEFAULT_SCHEDULE,
): Record<PayPeriod, number> {
  const yearly = amount * perYear(from, schedule);
  return Object.fromEntries(
    PAY_PERIODS.map((period) => [period, yearly / perYear(period, schedule)]),
  ) as Record<PayPeriod, number>;
}
