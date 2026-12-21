// Writes the ready answers (src/features/jobs/lib/files/ready-answers.ts, docs/job-files.md "Ready answers") for the newest job
// files: the daily workflow runs it after them, and Actions > Company pages runs it alone.
//   bun scripts/jobs/ready-answers.ts              to R2 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and the
//                                             read names R2_READ_ACCESS_KEY_ID, R2_READ_SECRET_ACCESS_KEY)
//   bun scripts/jobs/ready-answers.ts --dir <out>  to a folder; JOB_FILES_DIR=.jobs-data reads a local run
process.env.JOBS_FROM_FILES = "1";

const { exportReadyAnswers } = await import("@/features/jobs/lib/files/ready-answers");
const { bucketName } = await import("@/features/jobs/lib/files/layout");
const { localSink, r2Sink } = await import("@/features/jobs/lib/files/sink");
const { R2Client, r2ConfigFromEnv } = await import("@/lib/r2/client");

async function main() {
  const started = Date.now();
  const at = process.argv.indexOf("--dir");
  const dir = at > 0 ? process.argv[at + 1] : undefined;
  let sink;
  if (dir) sink = localSink(dir);
  else {
    const config = r2ConfigFromEnv("write");
    if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY");
    sink = r2Sink(new R2Client(config, { usageBucket: bucketName("private") }));
  }
  const stats = await exportReadyAnswers(sink, {
    log: (line) => console.log(`ready answers: ${line}`),
  });
  console.log(
    `ready answers: ${stats.answers} answers, ${stats.companies} companies, ` +
      `${(stats.bytes / 1024 ** 2).toFixed(1)} MB in ${Math.round((Date.now() - started) / 1000)}s.`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`::error::ready answers: ${message.slice(0, 300)}`);
  process.exit(1);
});

export {};
