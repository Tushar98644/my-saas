// Writes the job files (docs/job-files.md, src/features/jobs/lib/files) from the job database: the daily workflow uploads them
// to R2 after the match index and company pages; --local writes them from the local PGlite (.pglite, stop the dev
// server first) into .jobs-data, for a dev server run with JOBS_FROM_FILES=1 JOB_FILES_DIR=.jobs-data.
//   bun scripts/jobs/jobs-export.ts            R2 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, DATABASE_URL)
//   bun scripts/jobs/jobs-export.ts --local    .jobs-data from .pglite
//   bun scripts/jobs/jobs-export.ts --dir out  that folder from DATABASE_URL
// APP_DATABASE_URL, when set, is where job_files_state is written (the app's database, when the jobs live elsewhere),
// with the common job titles' codes; else DATABASE_URL. Uploads nothing when the buckets would pass 5 GB (sink.ts
// R2_MAX_BYTES).
// JOB_DB_DIR: the daily workflow's own job database (src/db/job-db.ts); it needs APP_DATABASE_URL, and latest.json
// then says so (jobDb, with JOB_DB_RUNS), which scripts/db/jobs-cutover.ts checks.
import path from "node:path";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";

// The export reads the database, never the files it writes.
delete process.env.JOBS_FROM_FILES;

const { schema } = await import("@/db/client");
const { closeJobDb, jobDbConfigured, jobDbDir, openJobDb } = await import("@/db/job-db");
const { appPoolOptions, connectionTarget } = await import("@/db/connection");
const { exportJobFiles } = await import("@/features/jobs/lib/files/export");
const { buildPages } = await import("@/features/jobs/lib/files/pages");
const { bucketName } = await import("@/features/jobs/lib/files/layout");
const { localSink, r2Sink } = await import("@/features/jobs/lib/files/sink");
const { pruneBuckets, runsInUse } = await import("@/features/jobs/lib/files/prune");
const { R2Client, r2ConfigFromEnv } = await import("@/lib/r2/client");
const { shareTitles } = await import("@/features/jobs/lib/match/title-vectors");
const { egressLine } = await import("@/features/jobs/lib/store/egress");

const arg = (name: string) => {
  const at = process.argv.indexOf(name);
  return at >= 0 ? process.argv[at + 1] : undefined;
};

async function main() {
  const started = Date.now();
  const local = process.argv.includes("--local");
  const dir = local ? path.join(process.cwd(), ".jobs-data") : arg("--dir");
  let db;
  if (local) {
    process.env.OTTO_PGLITE_DIR ||= path.join(process.cwd(), ".pglite");
    db = await (await import("@/db/local")).openLocalDb();
  } else {
    if (!jobDbConfigured()) {
      console.error("job files: set DATABASE_URL (the job database) or JOB_DB_DIR.");
      process.exit(1);
    }
    if (jobDbDir() && !dir && !process.env.APP_DATABASE_URL?.trim()) {
      console.error(
        "job files: JOB_DB_DIR needs APP_DATABASE_URL, where job_files_state is written.",
      );
      process.exit(1);
    }
    db = await openJobDb(4);
  }
  let sink;
  if (dir) sink = localSink(dir);
  else {
    const config = r2ConfigFromEnv("write");
    if (!config) {
      console.error("job files: set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY.");
      process.exit(1);
    }
    const client = new R2Client(config, { usageBucket: bucketName("private") });
    // The files of every run the site no longer reads go first (prune.ts), so the guard counts what stays.
    const used = await runsInUse(client);
    if (used)
      await pruneBuckets(
        client,
        (run) => !used.uses(run),
        (line) => console.log(`job files: ${used.live.version} is live; ${line}`),
      );
    sink = r2Sink(client);
  }
  const now = Date.now();
  const run = process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT ?? "1"}`
    : `l${now.toString(36)}`;
  const stats = await exportJobFiles(db, sink, {
    now,
    run,
    pages: process.argv.includes("--no-pages") ? null : buildPages,
    log: (line) =>
      console.log(`job files: [${Math.round((Date.now() - started) / 1000)}s] ${line}`),
    jobDb: jobDbDir() ? { kind: "ci", runs: Number(process.env.JOB_DB_RUNS ?? 0) || 0 } : undefined,
  });
  // The workflow's job database is only read: shut it down cleanly before the marker goes to the app's database.
  if (!local && jobDbDir()) await closeJobDb();

  // The marker the drop of the job tables waits for (20261218210000_job_files_state.sql).
  if (!dir) {
    const appUrl = process.env.APP_DATABASE_URL?.trim();
    const target = appUrl ? connectionTarget(appUrl) : null;
    const app = target ? drizzle(postgres(target.url, appPoolOptions(target, 1)), { schema }) : db;
    await app.execute(sql`insert into public.job_files_state (id, version, jobs, exported_at)
      values (1, ${stats.version}, ${stats.jobs}, ${now})
      on conflict (id) do update set version = excluded.version, jobs = excluded.jobs,
        exported_at = excluded.exported_at, served_at = null`);
    if (target) {
      try {
        const written = await shareTitles(app, stats.titles, now);
        console.log(
          `job files: ${stats.titles.length} common titles, ${written} written to the app`,
        );
      } catch (error) {
        // The files are live by now. Only the code: the error's text holds the titles.
        const { code } = ((error as Error).cause ?? error) as { code?: string };
        console.log(`::warning::Common titles not written to the app's database (${code ?? "?"}).`);
      }
    }
  }
  const mb = (n: number) => `${(n / 1024 ** 2).toFixed(1)} MB`;
  console.log(
    `job files: ${stats.version}, ${stats.jobs} jobs, ${stats.files} files (${Object.entries(
      stats.bytes,
    )
      .map(([kind, n]) => `${kind} ${mb(n)}`)
      .join(", ")}) in ${Math.round((Date.now() - started) / 1000)}s; ${egressLine()}.`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(`job files: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
