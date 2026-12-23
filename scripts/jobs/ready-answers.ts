// Writes the ready answers (src/features/jobs/lib/files/ready-answers.ts, docs/job-files.md "Ready answers") for the newest job
// files: the daily workflow runs it after them, and Actions > Company pages runs it alone.
//   bun scripts/jobs/ready-answers.ts              to R2 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and the
//                                             read names R2_READ_ACCESS_KEY_ID, R2_READ_SECRET_ACCESS_KEY)
//   bun scripts/jobs/ready-answers.ts --dir <out>  to a folder; JOB_FILES_DIR=.jobs-data reads a local run
//   bun scripts/jobs/ready-answers.ts --processes 3  the work split between so many processes at most: fewer when their
//                                             copies of the run would not fit the runner's memory (fitting)
//   bun scripts/jobs/ready-answers.ts --missing    only when the live run has none yet: for a day whose own job files failed,
//                                             after one whose answers did
import { fork, type ChildProcess } from "node:child_process";
import type { AnswersPart } from "@/features/jobs/lib/files/ready-answers";
import type { NameCounts } from "@/features/board/lib/suggest";

process.env.JOBS_FROM_FILES = "1";

const { exportReadyAnswers } = await import("@/features/jobs/lib/files/ready-answers");
const { bucketName } = await import("@/features/jobs/lib/files/layout");
const { jobRun } = await import("@/features/jobs/lib/files/read");
const { runsInUse } = await import("@/features/jobs/lib/files/prune");
const { localSink, r2Sink } = await import("@/features/jobs/lib/files/sink");
const { R2Client, r2ConfigFromEnv } = await import("@/lib/r2/client");

const option = (name: string) => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
};

function bucket() {
  const config = r2ConfigFromEnv("write");
  if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY");
  return new R2Client(config, { usageBucket: bucketName("private") });
}

function target() {
  const dir = option("--dir");
  return dir ? localSink(dir) : r2Sink(bucket());
}

type Done = { answers: number; companies: number; bytes: number };
type FromHelper = { counts: NameCounts } | { done: Done };

// The next message of a kind from a process; it fails when the process ends without one.
function next<K extends string>(from: ChildProcess | NodeJS.Process, kind: K): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const onMessage = (message: unknown) => {
      if (!(message && typeof message === "object" && kind in message)) return;
      from.off("message", onMessage);
      from.off("exit", onExit);
      resolve((message as Record<K, unknown>)[kind]);
    };
    const onExit = (code: number | null) =>
      reject(new Error(`a helper process ended early (${code})`));
    from.on("message", onMessage);
    from.on("exit", onExit);
  });
}

// A process holds about 3 GB at 800,000 jobs (2026-12-20); together they may take 12 of a runner's 16 GB: 3 processes to
// 1 million jobs, 2 to 1.6 million, then 1.
const BYTES_A_JOB = 3_750;
const MEMORY = 12e9;
async function fitting(of: number): Promise<number> {
  if (of === 1) return of;
  const { meta } = await jobRun();
  return Math.max(1, Math.min(of, Math.floor(MEMORY / (BYTES_A_JOB * meta.counts.openJobs))));
}

// This process and `of` - 1 helpers, each with its own copy of the run, each writing its share of the files.
async function together(of: number, now: number): Promise<Done> {
  // Its own count first: option() takes the first of a name.
  const args = ["--processes", String(of), ...process.argv.slice(2)];
  const helpers = Array.from({ length: of - 1 }, (_, i) =>
    fork(process.argv[1]!, [...args, "--helper", String(i + 1), "--now", String(now)]),
  );
  // Listened for from the start: a helper may be done before this process asks.
  const counted = Promise.all(helpers.map((helper) => next(helper, "counts")));
  const finished = Promise.all(helpers.map((helper) => next(helper, "done")));
  counted.catch(() => undefined);
  finished.catch(() => undefined);
  try {
    const total = await exportReadyAnswers(target(), {
      now,
      log: (line) => console.log(`ready answers: ${line}`),
      part: {
        at: 0,
        of,
        async exchange(mine) {
          const all = [mine, ...((await counted) as NameCounts[])];
          for (const helper of helpers) helper.send({ names: all });
          return all;
        },
        others: async () => void (await finished),
      },
    });
    for (const done of (await finished) as Done[])
      for (const key of ["answers", "companies", "bytes"] as const) total[key] += done[key];
    return total;
  } finally {
    for (const helper of helpers) helper.kill();
  }
}

async function help(at: number, of: number, now: number): Promise<void> {
  const send = (message: FromHelper) =>
    new Promise<void>((resolve) => process.send!(message, undefined, undefined, () => resolve()));
  const names = next(process, "names") as Promise<NameCounts[]>;
  names.catch(() => undefined);
  const part: AnswersPart = {
    at,
    of,
    async exchange(mine) {
      await send({ counts: mine });
      return names;
    },
    others: async () => {},
  };
  await send({ done: await exportReadyAnswers(target(), { now, part }) });
}

async function main() {
  const started = Date.now();
  const asked = Number(option("--processes") ?? 1);
  if (!(Number.isInteger(asked) && asked >= 1 && asked <= 8))
    throw new Error("--processes takes a number from 1 to 8");
  const helper = Number(option("--helper") ?? 0);
  if (helper > 0) {
    await help(helper, asked, Number(option("--now")));
    process.exit(0);
  }
  if (process.argv.includes("--missing")) {
    const used = await runsInUse(bucket());
    if (!used) throw new Error("latest.json or answers.json can't be read");
    if (used.answers === used.live.version) {
      console.log(`ready answers: ${used.answers} has its own already; nothing to make.`);
      process.exit(0);
    }
  }
  const of = await fitting(asked);
  const stats = await together(of, started);
  console.log(
    `ready answers: ${stats.answers} answers, ${stats.companies} companies, ` +
      `${(stats.bytes / 1024 ** 2).toFixed(1)} MB in ${Math.round((Date.now() - started) / 1000)}s` +
      `${of > 1 ? ` by ${of} processes` : ""}.`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  // A connection that failed on every address has no message of its own (2026-12-23), only a code.
  const { code } = error as { code?: string };
  const message = (error instanceof Error && error.message) || `${String(error)} ${code ?? ""}`;
  console.error(`::error::ready answers: ${message.slice(0, 300)}`);
  process.exit(1);
});
