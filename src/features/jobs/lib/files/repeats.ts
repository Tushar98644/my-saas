import { titleKey } from "@/features/board/lib/display";
import { boardOfId } from "@/features/jobs/lib/store/codes";
import type { ScanData } from "./format";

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

const groupsOf = new WeakMap<Int32Array, number>();

// Give it matching rows newest first; it answers the leader to fold into, or -1 to count it.
export function foldRepeats(
  { payCode, payMin, payMax }: Pick<RepeatScan, "payCode" | "payMin" | "payMax">,
  rep: Int32Array | null,
): (row: number) => number {
  if (rep === null) return () => -1;
  let groups = groupsOf.get(rep);
  if (groups === undefined) {
    groups = 0;
    for (let i = 0; i < rep.length; i++) if (rep[i]! > groups) groups = rep[i]!;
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
