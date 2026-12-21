import type { R2Object } from "@/lib/r2/client";

// The run a job file belongs to: v/<day>/<run>/... (layout.ts versionOf), else null.
export function runOfKey(key: string): string | null {
  const parts = key.split("/");
  return parts[0] === "v" && parts.length > 3 ? `${parts[1]}/${parts[2]}` : null;
}

export type RunStore = {
  list(prefix: string): Promise<R2Object[]>;
  delete(key: string): Promise<void>;
};

// Deletes one bucket's job files of every run but `keep` (the live one), `parallel` at a time. An export runs it
// before it uploads (scripts/jobs/jobs-export.ts), so R2 holds the live run and the new one, never a day of dead runs, and
// the 5 GB guard counts what stays. Deletes are free on R2; the list is one call a thousand files.
export async function pruneRuns(
  store: RunStore,
  keep: ReadonlySet<string>,
  parallel = 16,
): Promise<{ files: number; bytes: number; runs: string[] }> {
  const dead = (await store.list("v/")).filter((item) => {
    const run = runOfKey(item.key);
    return run !== null && !keep.has(run);
  });
  // Ready answers lay outside v/ until 2026-12-20: nothing reads those.
  dead.push(...(await store.list("answers/")));
  let at = 0;
  const worker = async () => {
    while (at < dead.length) await store.delete(dead[at++]!.key);
  };
  await Promise.all(Array.from({ length: Math.min(parallel, dead.length) }, worker));
  return {
    files: dead.length,
    bytes: dead.reduce((sum, item) => sum + item.size, 0),
    runs: [...new Set(dead.flatMap((item) => runOfKey(item.key) ?? []))].sort(),
  };
}
