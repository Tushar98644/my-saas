import { toMinutes, unpackOccupation } from "@/lib/job-feed/codes";
import { occupationOf } from "@/lib/job-feed/occupations";
import { FACTS_SHIFT, FRESH_FOR_MS } from "@/lib/job-feed/packs";
import { currencyPart, isOteCode } from "@/lib/job-feed/pay";
import { plainRole } from "./display";
import { median, yearlyMid } from "./pay";
import type { Prepared } from "./search";

// "About 12% above the usual pay for senior software developer jobs": a job's posted pay against the median of open
// jobs in the same occupation (O*NET, without its detail), level and currency. Never converted between currencies;
// on-target earnings and outliers (pay.ts oddPay) are left out on both sides; a repeat group counts once.

// Least jobs behind a comparison: under this, nothing is said.
export const USUAL_MIN_N = 10;

export type UsualPay = {
  // The job's yearly midpoint against the median, in whole percent (+12: 12% above).
  pct: number;
  // The occupation as people say it ("Software developer"), and how many jobs the median reads.
  role: string;
  n: number;
};

type Groups = Map<string, { median: number; n: number }>;
const built = new WeakMap<Prepared, Groups>();

const keyOf = (prep: Prepared, row: number): string | null => {
  const { scan } = prep.data;
  const occ = scan.occ[row]!;
  const code = scan.payCode[row]!;
  if (occ <= 0 || code === 0) return null;
  const level = (scan.facts[row]! >> FACTS_SHIFT.level) & 7;
  return `${Math.floor(occ / 100)}:${level}:${currencyPart(code)}`;
};

function groupsOf(prep: Prepared, now: number): Groups {
  const cached = built.get(prep);
  if (cached) return cached;
  const { scan } = prep.data;
  const fresh = toMinutes(now - FRESH_FOR_MS);
  const seen = new Set<number>();
  const values = new Map<string, number[]>();
  for (const row of prep.order) {
    if (scan.posted[row]! < fresh) break;
    if (prep.payOdd[row] === 1) continue;
    const key = keyOf(prep, row);
    if (!key) continue;
    const group = scan.rep?.[row] ?? 0;
    if (group !== 0) {
      if (seen.has(group)) continue;
      seen.add(group);
    }
    (values.get(key) ?? values.set(key, []).get(key)!).push(yearlyMid(scan, row));
  }
  const out: Groups = new Map();
  for (const [key, list] of values)
    if (list.length >= USUAL_MIN_N)
      out.set(key, { median: median(Float64Array.from(list).sort()), n: list.length });
  built.set(prep, out);
  return out;
}

const roleNames = new Map<number, string | null>();
function roleOf(occ: number): string | null {
  let name = roleNames.get(occ);
  if (name === undefined) {
    const found = occupationOf(unpackOccupation(occ))?.name;
    name = found ? plainRole(found) : null;
    roleNames.set(occ, name);
  }
  return name;
}

export function usualPayOf(prep: Prepared, row: number, now: number): UsualPay | null {
  const { scan } = prep.data;
  const code = scan.payCode[row]!;
  if (code === 0 || isOteCode(code) || prep.payOdd[row] === 1) return null;
  const key = keyOf(prep, row);
  const group = key ? groupsOf(prep, now).get(key) : undefined;
  if (!group || group.median <= 0) return null;
  const role = roleOf(scan.occ[row]!);
  if (!role) return null;
  const pct = Math.round((yearlyMid(scan, row) / group.median - 1) * 100);
  return { pct, role, n: group.n };
}
