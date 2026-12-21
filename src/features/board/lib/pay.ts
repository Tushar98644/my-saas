import { FACTS_SHIFT } from "@/features/jobs/lib/store/packs";
import {
  currencyOfCode,
  currencyPart,
  isOteCode,
  PER_YEAR,
  periodOfCode,
} from "@/features/jobs/lib/facts/pay";
import type { ScanData } from "@/features/jobs/lib/files/format";

// Pay over the scan's pay columns (jobs/lib/facts/pay.ts): one currency at a time, never converted. A yearly figure is a
// range's midpoint times 12 months, 52 weeks, 260 days or 2,080 hours.

// ote: on-target earnings (base plus commission), shown as such and left out of medians.
export type BoardPay = {
  min: number;
  max: number;
  currency: string;
  period: string;
  ote?: boolean;
};

// Least jobs behind any median the board shows.
export const PAY_MIN_N = 5;
// A range this many times its currency and level's median (or this far under it) is an outlier: shown on its job,
// but left out of medians and put after the others in "Best pay".
export const OUTLIER_TIMES = 2.5;
const OUTLIER_UNDER = 0.3;

const round2 = (value: number) => Math.round(value * 100) / 100;

export function payOfRow(scan: ScanData, row: number): BoardPay | null {
  const code = scan.payCode[row]!;
  const currency = currencyOfCode(code);
  if (!currency) return null;
  const pay: BoardPay = {
    min: round2(scan.payMin[row]!),
    max: round2(scan.payMax[row]!),
    currency,
    period: periodOfCode(code),
  };
  if (isOteCode(code)) pay.ote = true;
  return pay;
}

export const yearlyMid = (scan: ScanData, row: number): number =>
  ((scan.payMin[row]! + scan.payMax[row]!) / 2) * PER_YEAR[periodOfCode(scan.payCode[row]!)];

// The scan's currency code part (pay.ts currencyPart) of each row, counted; most first, the first seen first on a tie.
export function currencyCounts(scan: ScanData, rows: readonly number[]): [number, number][] {
  const counts = new Map<number, number>();
  for (const row of rows) {
    const currency = currencyPart(scan.payCode[row]!);
    counts.set(currency, (counts.get(currency) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

// The q-th quantile (0..1) of ascending values, linearly between neighbours.
export function quantile(sorted: ArrayLike<number>, q: number): number {
  if (sorted.length === 0) return NaN;
  const at = (sorted.length - 1) * q;
  const low = Math.floor(at);
  const high = Math.min(low + 1, sorted.length - 1);
  return sorted[low]! + (sorted[high]! - sorted[low]!) * (at - low);
}

export const median = (sorted: ArrayLike<number>) => Math.round(quantile(sorted, 0.5));

export const sortedYearly = (scan: ScanData, rows: readonly number[]): Float64Array =>
  Float64Array.from(rows, (row) => yearlyMid(scan, row)).sort();

// Rows whose pay no median should count (1): on-target earnings, and ranges far from their currency and level's
// median over every row given (groups of PAY_MIN_N or more; smaller groups use the currency's median).
export function oddPay(scan: ScanData, rows: readonly number[]): Uint8Array {
  const odd = new Uint8Array(scan.n);
  const byGroup = new Map<number, number[]>();
  const byCurrency = new Map<number, number[]>();
  for (const row of rows) {
    const code = scan.payCode[row]!;
    if (code === 0) continue;
    if (isOteCode(code)) {
      odd[row] = 1;
      continue;
    }
    const currency = currencyPart(code);
    const level = (scan.facts[row]! >> FACTS_SHIFT.level) & 7;
    const yearly = yearlyMid(scan, row);
    const group = currency * 8 + level;
    (byGroup.get(group) ?? byGroup.set(group, []).get(group)!).push(yearly);
    (byCurrency.get(currency) ?? byCurrency.set(currency, []).get(currency)!).push(yearly);
  }
  const middle = (values: number[] | undefined) =>
    values && values.length >= PAY_MIN_N ? quantile(Float64Array.from(values).sort(), 0.5) : null;
  const groupMedian = new Map([...byGroup.keys()].map((key) => [key, middle(byGroup.get(key))]));
  const currencyMedian = new Map(
    [...byCurrency.keys()].map((key) => [key, middle(byCurrency.get(key))]),
  );
  for (const row of rows) {
    const code = scan.payCode[row]!;
    if (code === 0 || odd[row]) continue;
    const currency = currencyPart(code);
    const level = (scan.facts[row]! >> FACTS_SHIFT.level) & 7;
    const mid = groupMedian.get(currency * 8 + level) ?? currencyMedian.get(currency) ?? null;
    if (mid === null) continue;
    const yearly = yearlyMid(scan, row);
    if (yearly > mid * OUTLIER_TIMES || yearly < mid * OUTLIER_UNDER) odd[row] = 1;
  }
  return odd;
}

// sort=pay: the result's main currency first, highest yearly midpoint first, then each other currency (most jobs
// first) the same way; on-target earnings and outliers (odd) after every other paid job. Currencies are never compared
// by amount. Ties keep their order (newest first).
export function byPay(
  scan: ScanData,
  rows: readonly number[],
  odd: Uint8Array | null = null,
): number[] {
  const rank = new Map(currencyCounts(scan, rows).map(([currency], i) => [currency, i]));
  const keyed = rows.map((row) => ({
    row,
    odd: odd?.[row] ?? 0,
    rank: rank.get(currencyPart(scan.payCode[row]!))!,
    yearly: yearlyMid(scan, row),
  }));
  keyed.sort((a, b) => a.odd - b.odd || a.rank - b.rank || b.yearly - a.yearly);
  return keyed.map((entry) => entry.row);
}
