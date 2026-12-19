import { titleKey } from "@/lib/board/display";
import { boardOfId } from "@/lib/job-feed/codes";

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
