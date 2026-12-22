import { titleKey } from "@/features/board/lib/display";
import { boardOfId } from "@/features/jobs/lib/store/codes";
import type { ScanData } from "./format";

// The same job posted in more places (one board and company, one title once its place is taken off: "Dental
// Assistant - Quincy" and "Dental Assistant" in Seekonk) gets one group number, so the board lists it once with
// "+3 places" across all results, not only on one page. Numbers start at 1 in id order and only go to titles posted
// twice or more; every other job keeps 0, which costs next to nothing once the scan is Brotli'd.
export type RepeatInput = { id: number; title: string; location: string; company: string };

export function repeatGroups(jobs: readonly RepeatInput[]): Int32Array {
  const out = new Int32Array(jobs.length);
  const keys: (string | null)[] = jobs.map((job) => {
    const title = titleKey(job.title ?? "", job.location ?? "");
    return title ? `${boardOfId(job.id)}|${(job.company ?? "").toLowerCase()}|${title}` : null;
  });
  const counts = new Map<string, number>();
  for (const key of keys) if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  const numbers = new Map<string, number>();
  keys.forEach((key, i) => {
    if (!key || counts.get(key)! < 2) return;
    let n = numbers.get(key);
    if (n === undefined) numbers.set(key, (n = numbers.size + 1));
    out[i] = n;
  });
  return out;
}

type RepeatScan = Pick<ScanData, "id" | "posted" | "payCode" | "payMin" | "payMax">;

// The highest group number of each numbering.
const groupsOf = new WeakMap<Int32Array, number>();

// One row per repeat group: whether a matching row is the same listing as its group's newest matching one (same
// pay, or one without). Give it matching rows newest first; it answers the leader to fold into, or -1 to count it.
export function foldRepeats(
  { payCode, payMin, payMax }: Pick<RepeatScan, "payCode" | "payMin" | "payMax">,
  rep: Int32Array | null,
): (row: number) => number {
  if (rep === null) return () => -1;
  let groups = groupsOf.get(rep);
  if (groups === undefined) {
    groups = 0;
    for (const group of rep) if (group > groups) groups = group;
    groupsOf.set(rep, groups);
  }
  // Each group's leader, plus 1.
  const leaders = new Int32Array(groups + 1);
  return (i) => {
    const group = rep[i]!;
    if (group === 0) return -1;
    const lead = leaders[group]! - 1;
    if (lead < 0) {
      leaders[group] = i + 1;
      return -1;
    }
    const same =
      payCode[lead] === 0 ||
      payCode[i] === 0 ||
      (payCode[lead] === payCode[i] && payMin[lead] === payMin[i] && payMax[lead] === payMax[i]);
    return same ? lead : -1;
  };
}

// The ids the board folds into another row when it lists the rows `keep` lets through: for a count made in SQL,
// which knows no repeats, to leave out.
export function foldedIds(
  scan: RepeatScan & { rep?: Int32Array },
  keep: (row: number) => boolean,
): number[] {
  const { rep, posted } = scan;
  if (!rep) return [];
  const rows: number[] = [];
  for (let i = 0; i < rep.length; i++) if (rep[i] !== 0 && keep(i)) rows.push(i);
  rows.sort((a, b) => posted[b]! - posted[a]! || a - b);
  const foldInto = foldRepeats(scan, rep);
  return rows.filter((row) => foldInto(row) >= 0).map((row) => scan.id[row]!);
}
