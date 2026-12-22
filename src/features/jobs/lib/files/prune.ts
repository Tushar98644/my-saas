import type { R2Client, R2Object } from "@/lib/r2/client";
import { NEWEST_ANSWERS, type NewestAnswers } from "@/features/board/lib/ready";
import { bucketName, LATEST, type Latest } from "./layout";

// The run a job file belongs to: v/<day>/<run>/... (layout.ts versionOf), else null. The collectors' files, under
// v/collect/ (read/collect-files.ts), are of no such run: the workflow deletes them itself once their jobs are saved.
export function runOfKey(key: string): string | null {
  return /^v\/(\d{4}-\d\d-\d\d\/[^/]+)\/./.exec(key)?.[1] ?? null;
}

export type RunStore = {
  list(prefix: string): Promise<R2Object[]>;
  delete(key: string): Promise<void>;
};

// Whether a run began before another: by day, then by GitHub's own rising run number.
export const runBefore = (run: string, other: string) =>
  run.localeCompare(other, "en", { numeric: true }) < 0;

// Deletes one bucket's job files of every run `old` says, `parallel` at a time. An export runs it
// before it uploads (scripts/jobs/jobs-export.ts), so the 5 GB guard counts what stays, and company-details.yml again a
// few hours later (scripts/jobs/jobs-prune.ts), so R2 holds two runs only while people still read the old one. Deletes are free on R2; the list is one call a thousand files.
export async function pruneRuns(
  store: RunStore,
  old: (run: string) => boolean,
  parallel = 48,
): Promise<{ files: number; bytes: number; runs: string[] }> {
  const dead = (await store.list("v/")).filter((item) => {
    const run = runOfKey(item.key);
    return run !== null && old(run);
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

// The live run, what latest.json names; null when it can't be read.
async function liveRun(client: Pick<R2Client, "get">): Promise<Latest | null> {
  const bytes = await client.get(bucketName("public"), LATEST).catch(() => null);
  return bytes ? (JSON.parse(bytes.toString("utf8")) as Latest) : null;
}

// Whether the site still reads a run's files: the live run, and the one its ready answers are of, which is older while
// the live run's answers are being made or have failed. Null when either can't be read: then nothing may be deleted.
export async function runsInUse(
  client: Pick<R2Client, "get">,
): Promise<{ live: Latest; answers: string | null; uses: (run: string) => boolean } | null> {
  const live = await liveRun(client);
  const bytes = await client.get(bucketName("public"), NEWEST_ANSWERS).catch(() => undefined);
  if (!live || bytes === undefined) return null;
  const answers = bytes && (JSON.parse(bytes.toString("utf8")) as NewestAnswers).version;
  return { live, answers, uses: (run) => run === live.version || run === answers };
}

// Both buckets, one line each.
export async function pruneBuckets(
  client: Pick<R2Client, "list" | "delete">,
  old: (run: string) => boolean,
  log: (line: string) => void,
): Promise<void> {
  for (const kind of ["public", "private"] as const) {
    const bucket = bucketName(kind);
    const gone = await pruneRuns(
      {
        list: (prefix) => client.list(bucket, prefix),
        delete: (key) => client.delete(bucket, key),
      },
      old,
    );
    log(
      `${kind}: ${gone.files} files of ${gone.runs.length} old runs deleted (${(gone.bytes / 1024 ** 2).toFixed(1)} MB).`,
    );
  }
}
