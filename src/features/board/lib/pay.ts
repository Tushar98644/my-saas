import { FACTS_SHIFT } from "@/features/jobs/lib/store/packs";
import {
  currencyOfCode,
  currencyPart,
  isFromCode,
  isOteCode,
  PER_YEAR,
  periodOfCode,
} from "@/features/jobs/lib/facts/pay";
import type { ScanData } from "@/features/jobs/lib/files/format";

// Pay over the scan's pay columns (jobs/lib/facts/pay.ts): one currency at a time, never converted. A yearly figure is a
// range's midpoint times 12 months, 52 weeks, 260 days or 2,080 hours.

// ote: on-target earnings (base plus commission); from: only the least is known ("From $20 an hour"). Shown as such and
// left out of medians.
export type BoardPay = {
  min: number;
  max: number;
  currency: string;
  period: string;
  ote?: boolean;
  from?: boolean;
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
  if (isFromCode(code)) pay.from = true;
  return pay;
}

export const yearlyMid = (scan: ScanData, row: number): number =>
  ((scan.payMin[row]! + scan.payMax[row]!) / 2) * PER_YEAR[periodOfCode(scan.payCode[row]!)];

// The scan's currency code part (pay.ts currencyPart) of each row, counted; most first, the first seen first on a tie.
export function currencyCounts(scan: ScanData, rows: readonly number[]): [number, number][] {
  const counts = new Uint32Array(currencyPart(0xffff) + 1);
  const seen: number[] = [];
  for (const row of rows) {
    const currency = currencyPart(scan.payCode[row]!);
    if (counts[currency]!++ === 0) seen.push(currency);
  }
  return seen
    .map((currency): [number, number] => [currency, counts[currency]!])
    .sort((a, b) => b[1] - a[1]);
}

// The currency an answer is in: the one most of its jobs name (currencyCounts). A list of the whole world is in dollars
// when a fair share of its pay is, since one country's register can hold more paid jobs than any other place, and its
// currency means nothing to the rest.
const USD_SHARE = 0.1;
export function mainCurrency(
  counts: readonly [number, number][],
  world: boolean,
): [number, number] | undefined {
  const [most] = counts;
  const dollars = world && counts.find(([code]) => currencyOfCode(code << 3) === "USD");
  return dollars && dollars[1] >= most![1] * USD_SHARE ? dollars : most;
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

// The median of values in no order, which it moves about: only the ones beside the middle are put in theirs
// (quickselect), as a search has a hundred thousand.
export function middleOf(values: Float64Array): number {
  const middle = Math.floor((values.length - 1) / 2);
  for (let from = 0, to = values.length - 1; from < to;) {
    const pivot = values[(from + to) >>> 1]!;
    let low = from;
    let high = to;
    while (low <= high) {
      while (values[low]! < pivot) low++;
      while (values[high]! > pivot) high--;
      if (low > high) break;
      [values[low], values[high]] = [values[high]!, values[low]!];
      low++;
      high--;
    }
    if (middle <= high) to = high;
    else if (middle >= low) from = low;
    else break;
  }
  const next =
    values.length % 2 === 0 ? values.subarray(middle + 1).reduce((a, b) => Math.min(a, b)) : 0;
  return median(values.length % 2 === 0 ? [values[middle]!, next] : [values[middle]!]);
}

export const sortedYearly = (scan: ScanData, rows: readonly number[]): Float64Array =>
  Float64Array.from(rows, (row) => yearlyMid(scan, row)).sort();

// Rows whose pay no median should count (1): on-target earnings, floors, and ranges far from their currency and level's
// median over every row given (groups of PAY_MIN_N or more; smaller groups use the currency's median).
export function oddPay(scan: ScanData, rows: readonly number[]): Uint8Array {
  const odd = new Uint8Array(scan.n);
  const byGroup = new Map<number, number[]>();
  const byCurrency = new Map<number, number[]>();
  for (const row of rows) {
    const code = scan.payCode[row]!;
    if (code === 0) continue;
    if (isOteCode(code) || isFromCode(code)) {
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
// by amount. Ties keep their order (newest first). At least the first `most` of them.
export function byPay(
  scan: ScanData,
  rows: readonly number[],
  odd: Uint8Array | null = null,
  most = rows.length,
  world = false,
): number[] {
  const counts = currencyCounts(scan, rows);
  const main = mainCurrency(counts, world);
  const rank = new Map(
    [...(main ? [main] : []), ...counts.filter((one) => one !== main)].map(([code], i) => [
      code,
      i,
    ]),
  );
  const groups: number[][] = [];
  for (const row of rows) {
    const group = (odd?.[row] ?? 0) * rank.size + rank.get(currencyPart(scan.payCode[row]!))!;
    (groups[group] ??= []).push(row);
  }
  const out: number[] = [];
  for (const group of groups) {
    const room = most - out.length;
    if (room <= 0) break;
    if (!group) continue;
    const yearly = Float64Array.from(group, (row) => yearlyMid(scan, row));
    const least = group.length > room ? yearly.slice().sort()[group.length - room]! : -Infinity;
    const best: number[] = [];
    yearly.forEach((value, at) => value >= least && best.push(at));
    best.sort((a, b) => yearly[b]! - yearly[a]! || a - b);
    for (const at of best) out.push(group[at]!);
  }
  return out;
}
