import type { Db } from "@/db/client";
import { COUNTRY_CODES } from "@/features/eligibility/lib/places";
import { unpackOccupation } from "@/features/jobs/lib/store/codes";
import { occupationOf } from "@/features/jobs/lib/job-titles";
import {
  convertPay,
  currencyOfCode,
  currencyOfCountry,
  currencyPart,
  PAY_CURRENCIES,
  PAY_RATES_AS_OF,
} from "@/features/jobs/lib/facts/pay";
import { SENIORITIES, type Seniority } from "@/features/jobs/lib/types";
import { REGIONS } from "@/features/jobs/lib/files/regions";
import { qRowsFor } from "./postings";
import { plainRole } from "./display";
import { boardData } from "./data";
import { currencyCounts, mainCurrency, median, PAY_MIN_N, quantile, sortedYearly } from "./pay";
import type { SalariesQuery } from "./query";
import { preparedFor, whereTest, type Prepared, type RowTest, oldestShown } from "./search";

// Only counts and medians leave here: no job, link, post or source.

export type SalaryStats = { n: number; median: number; p25: number; p75: number };

export type SalariesResponse = {
  updatedAt: string;
  n: number;
  currency: string | null;
  median: number | null;
  p25: number | null;
  p75: number | null;
  currencies: { currency: string; n: number }[];
  byLevel: Partial<Record<Seniority, SalaryStats>>;
  // Only jobs paid in the country's own currency; median is converted at fixed rates (ratesAsOf).
  byCountry: {
    country: string;
    n: number;
    median: number;
    currency: string;
    localMedian: number;
  }[];
  ratesAsOf: string;
  roles: { title: string; n: number; median: number }[];
  excluded: number;
  histogram: { from: number; to: number; count: number }[];
  more?: { roles: number; countries: number };
};

const TOP_COUNTRIES = 12;
const TOP_ROLES = 15;
const OPEN_ROLES = 5;
const BUCKETS = 10;
const TOP_CURRENCIES = 8;

const statsOf = (sorted: Float64Array): SalaryStats => ({
  n: sorted.length,
  median: median(sorted),
  p25: Math.round(quantile(sorted, 0.25)),
  p75: Math.round(quantile(sorted, 0.75)),
});

function niceStep(raw: number): number {
  if (!(raw > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  for (const times of [1, 2, 2.5, 5, 10]) if (times * power >= raw) return times * power;
  return 10 * power;
}

export function histogramOf(sorted: Float64Array): SalariesResponse["histogram"] {
  if (sorted.length === 0) return [];
  // The 2nd to 98th percentile set the scale, so one odd post doesn't squash the rest into a bucket.
  const low = quantile(sorted, 0.02);
  const high = quantile(sorted, 0.98);
  const step = niceStep(high > low ? (high - low) / (BUCKETS - 1) : Math.max(1, low / BUCKETS));
  const start = Math.max(0, Math.floor(low / step) * step);
  const counts = new Array<number>(BUCKETS).fill(0);
  for (const value of sorted)
    counts[Math.min(BUCKETS - 1, Math.max(0, Math.floor((value - start) / step)))]!++;
  return counts.map((count, i) => ({ from: start + i * step, to: start + (i + 1) * step, count }));
}

export type SalaryFilters = {
  query: SalariesQuery;
  qRows: Uint8Array | null;
  where: RowTest | null;
};

const occupationNames = new Map<number, string | null>();
function roleOf(occ: number): string | null {
  let name = occupationNames.get(occ);
  if (name === undefined) {
    const found = occupationOf(unpackOccupation(occ))?.name;
    name = found ? plainRole(found) : null;
    occupationNames.set(occ, name);
  }
  return name;
}

export function salaryStats(
  prep: Prepared,
  filters: SalaryFilters,
): Omit<SalariesResponse, "updatedAt"> {
  const { query, qRows, where } = filters;
  const { scan } = prep.data;
  const fresh = oldestShown(prep.data);
  let levelMask = 0;
  for (const value of query.level) levelMask |= 1 << SENIORITIES.indexOf(value);
  let regionMask = 0;
  for (const value of query.region) regionMask |= 1 << REGIONS.indexOf(value);

  const paid: number[] = [];
  let excluded = 0;
  for (const i of prep.order) {
    if (scan.posted[i]! < fresh) break;
    if (scan.payCode[i] === 0) continue;
    if (qRows && qRows[i] !== 1) continue;
    if (where && !where(i)) continue;
    if (levelMask !== 0 && (levelMask & (1 << prep.level[i]!)) === 0) continue;
    if (regionMask !== 0 && (regionMask & prep.region[i]!) === 0) continue;
    if (prep.payOdd[i] === 1) {
      excluded++;
      continue;
    }
    paid.push(i);
  }
  const counts = currencyCounts(scan, paid);
  const currencies = counts
    .slice(0, TOP_CURRENCIES)
    .map(([currency, n]) => ({ currency: currencyOfCode(currency << 3)!, n }));
  const wanted = query.currency
    ? PAY_CURRENCIES.indexOf(query.currency as (typeof PAY_CURRENCIES)[number]) + 1
    : (mainCurrency(counts, where === null && query.region.length === 0)?.[0] ?? 0);
  const currency = wanted > 0 ? currencyOfCode(wanted << 3) : null;
  const rows = paid.filter((row) => currencyPart(scan.payCode[row]!) === wanted);
  const all = sortedYearly(scan, rows);
  const enough = all.length >= PAY_MIN_N;

  const groups = <K>(key: (row: number) => K | null) => {
    const out = new Map<K, number[]>();
    for (const row of rows) {
      const k = key(row);
      if (k === null) continue;
      const list = out.get(k);
      if (list) list.push(row);
      else out.set(k, [row]);
    }
    return [...out].filter(([, list]) => list.length >= PAY_MIN_N);
  };
  const ranked = <K>(entries: [K, number[]][], top: number) =>
    entries
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, top)
      .map(([key, list]) => ({ key, n: list.length, median: median(sortedYearly(scan, list)) }));

  const byLevel: SalariesResponse["byLevel"] = {};
  const levels = new Map(groups((row) => prep.level[row]!));
  SENIORITIES.forEach((level, code) => {
    const list = levels.get(code);
    if (list) byLevel[level] = statsOf(sortedYearly(scan, list));
  });

  return {
    n: rows.length,
    currency,
    median: enough ? median(all) : null,
    p25: enough ? Math.round(quantile(all, 0.25)) : null,
    p75: enough ? Math.round(quantile(all, 0.75)) : null,
    currencies,
    byLevel,
    byCountry: currency ? countryPay(prep, paid, currency) : [],
    ratesAsOf: PAY_RATES_AS_OF,
    roles: ranked(
      groups((row) => roleOf(scan.occ[row]!)),
      TOP_ROLES,
    ).map(({ key, n, median }) => ({ title: key, n, median })),
    excluded,
    histogram: enough ? histogramOf(all) : [],
  };
}

function countryPay(
  prep: Prepared,
  paid: readonly number[],
  currency: string,
): SalariesResponse["byCountry"] {
  const { scan } = prep.data;
  const perCountry = new Map<number, number[]>();
  const own = new Map<number, string | null>();
  for (const row of paid) {
    const country = prep.country[row]!;
    if (country < 0) continue;
    if (!own.has(country)) own.set(country, currencyOfCountry(COUNTRY_CODES[country]!));
    if (currencyOfCode(scan.payCode[row]!) !== own.get(country)) continue;
    const list = perCountry.get(country);
    if (list) list.push(row);
    else perCountry.set(country, [row]);
  }
  return [...perCountry]
    .filter(([, list]) => list.length >= PAY_MIN_N)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, TOP_COUNTRIES)
    .flatMap(([country, list]) => {
      const local = own.get(country)!;
      const localMedian = median(sortedYearly(scan, list));
      const converted = convertPay(localMedian, local, currency);
      return converted === null
        ? []
        : [
            {
              country: COUNTRY_CODES[country]!,
              n: list.length,
              median: Math.round(converted),
              currency: local,
              localMedian,
            },
          ];
    });
}

export function typicalPay(
  prep: Prepared,
  paid: readonly number[],
): { median: number; currency: string; n: number } | null {
  const { scan } = prep.data;
  const main = mainCurrency(currencyCounts(scan, paid), true)?.[0];
  const currency = main ? currencyOfCode(main << 3) : null;
  if (!currency) return null;
  const rows = paid.filter((row) => currencyPart(scan.payCode[row]!) === main);
  if (rows.length < PAY_MIN_N) return null;
  return { median: median(sortedYearly(scan, rows)), currency, n: rows.length };
}

export function openPart<T extends Pick<SalariesResponse, "roles" | "byCountry">>(
  answer: T,
): T & Pick<SalariesResponse, "more"> {
  const roles = answer.roles.slice(0, OPEN_ROLES);
  const more = { roles: answer.roles.length - roles.length, countries: answer.byCountry.length };
  return more.roles || more.countries ? { ...answer, roles, byCountry: [], more } : answer;
}

// The open part unless the query says `full`: shared copies never do.
export async function salariesPage(
  db: Db,
  query: SalariesQuery,
  now = Date.now(),
): Promise<SalariesResponse> {
  const data = await boardData(db);
  const prep = preparedFor(data, now);
  const qRows = await qRowsFor(data, query.q);
  const stats = salaryStats(prep, { query, qRows, where: whereTest(prep, query.where) });
  return {
    updatedAt: new Date(data.updatedAt).toISOString(),
    ...(query.full ? stats : openPart(stats)),
  };
}
