// Uses POSTGRES_URL (pooler): GitHub's IPv4-only runners can't reach the IPv6-only direct host.
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";

type Builder = {
  onLoad: (options: { filter: RegExp }, load: () => { contents: string; loader: "js" }) => void;
};
type BunRuntime = { plugin: (plugin: { name: string; setup: (build: Builder) => void }) => void };

const bun = (globalThis as { Bun?: BunRuntime }).Bun;
if (!bun) {
  console.error("Run this with Bun: bun scripts/jobs/jobs-ingest-ci.ts");
  process.exit(1);
}

// Bun can't make the pinned connection; swap the transport before anything imports it.
bun.plugin({
  name: "ci-job-transport",
  setup(build) {
    build.onLoad({ filter: /\/jobs\/lib\/posting\/transport\.ts$/ }, () => ({
      contents: readFileSync(new URL("./dev-transport.mjs", import.meta.url), "utf8"),
      loader: "js",
    }));
  },
});

const { closeJobDb, jobDbConfigured, openJobDb, refuseJobDb } = await import("@/db/job-db");
const { ingestConnections, runJobsIngest } = await import("@/features/jobs/lib/read/ingest");
await import("@/features/jobs/lib/job-titles/kind-model-file");
const { jobStats } = await import("@/features/jobs/lib/read/records");
const { STORE_LIMITS } = await import("@/features/jobs/lib/store/store");
const { egressLine } = await import("@/features/jobs/lib/store/egress");
const { applyCollected, collectFiles, collects, COLLECTORS, endRecord, fileSink, RowsLostError } =
  await import("@/features/jobs/lib/read/collect");
const { arriving, endedJobs } = await import("@/features/jobs/lib/read/collect-files");
const { tradeTitles } = await import("@/features/jobs/lib/match/title-vectors-ci");
const { bucketName } = await import("@/features/jobs/lib/files/layout");
const { R2Client, r2ConfigFromEnv } = await import("@/lib/r2/client");
const { BOARD_SEEDS, WORLDWIDE_SEEDS } = await import("@/features/jobs/lib/read/seeds");

function flag(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index === -1 ? null : (process.argv[index + 1] ?? null);
}

async function dropSiteCache(): Promise<void> {
  const base = process.env.OTTO_APP_URL?.trim().replace(/\/+$/, "");
  const secret = process.env.CRON_SECRET?.trim();
  if (!base || !secret) {
    console.log(
      "OTTO_APP_URL or CRON_SECRET not set: the site's cached /jobs pages refresh within a day.",
    );
    return;
  }
  const res = await fetch(`${base}/api/cron/jobs-cache`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(30_000),
  });
  console.log(res.ok ? "Site cache cleared." : `Site cache not cleared: HTTP ${res.status}.`);
}

// --collect N --out FILE: one collector of the daily matrix (collect.ts) on a read-only copy of the job database; its
// reads go to FILE, not the database; --workday-all reads every Workday site's whole list, not a seventh of them;
// --every-board reads every board, read lately or not (a one-off catch-up).
// --merge DIR: every collector's file in DIR saved into the job database, then the run's tidy and skill weights (the
// Match index step rebuilds the index); with --wait N the files come from R2 into DIR, each as its collector is done, for
// N minutes at most; --titles DIR trades titles with title-vectors.py follow meanwhile. Both need JOB_DB_DIR (JOB_DB_IN_CI).
async function collect(id: number, out: string, minutes: number, workers: number) {
  if (!(COLLECTORS as readonly number[]).includes(id)) {
    console.error(`--collect takes ${COLLECTORS.join(", ")}`);
    process.exit(1);
  }
  const db = await openJobDb(ingestConnections(workers));
  const started = Date.now();
  const progress = (line: string) =>
    console.log(`[${Math.round((Date.now() - started) / 1000)}s] ${line}`);
  setTimeout(
    () => {
      endRecord(out, id, { timedOut: 1 });
      console.log(
        "::warning::Still reading 5 minutes past the time limit; the file so far is kept.",
      );
      process.exit(0);
    },
    (minutes + 5) * 60_000,
  ).unref();
  const outcome = await runJobsIngest(
    { now: started, deadline: started + minutes * 60_000 },
    {
      db,
      workers,
      progress,
      visa: false,
      rebuild: false,
      workdayAll: process.argv.includes("--workday-all"),
      everyBoard: process.argv.includes("--every-board"),
      collect: {
        sink: fileSink(db, out),
        only: collects(id as (typeof COLLECTORS)[number]),
      },
    },
  );
  endRecord(out, id, outcome.stats);
  // The copy is thrown away: nothing to save.
  await closeJobDb();
  console.log(
    `Collector ${id} done in ${Math.round((Date.now() - started) / 1000)}s: ${outcome.stats.boards} boards, ` +
      `${outcome.stats.feeds} feeds, ${outcome.stats.boardsFailed} failed (${outcome.stats.boardsTimedOut} timed out), ` +
      `${outcome.stats.boardsLeft} left due. ` +
      `Job read: ${egressLine()}.`,
  );
  if (outcome.failed.length > 0)
    console.log(`::warning::Failed this run: ${outcome.failed.join(", ")}`);
  process.exit(0);
}

async function merge(dir: string, minutes: number, wait: number, titlesDir: string | null) {
  const db = await openJobDb(2);
  const started = Date.now();
  const progress = (line: string) =>
    console.log(`[${Math.round((Date.now() - started) / 1000)}s] ${line}`);
  let whole = true;
  // A title not embedded now is embedded later: never a reason to stop the merge.
  const titles = async (into: string) => {
    try {
      const saved = await tradeTitles(db, into);
      if (saved > 0) progress(`${saved} titles saved`);
    } catch (error) {
      console.log(`::warning::Titles not traded: ${String(error)}`);
    }
  };
  if (titlesDir) mkdirSync(titlesDir, { recursive: true });
  const config = wait > 0 ? r2ConfigFromEnv("write") : null;
  if (wait > 0 && !config) throw new Error("--wait needs the R2 names (R2_ACCOUNT_ID, ...).");
  const files = config
    ? arriving(new R2Client(config, { usageBucket: bucketName("private") }), {
        ids: COLLECTORS,
        run: Number(process.env.GITHUB_RUN_ID),
        attempt: Number(process.env.GITHUB_RUN_ATTEMPT ?? 1),
        dir,
        until: started + wait * 60_000,
        ended: endedJobs,
        trouble: (id, why) => {
          whole = false;
          console.log(
            `::warning::Collector ${id}: ${why}. Run the failed jobs again to save its reads.`,
          );
        },
        ...(titlesDir ? { meanwhile: () => titles(titlesDir) } : {}),
      })
    : collectFiles(dir);
  const stats = await applyCollected(db, files, {
    seeds: [...BOARD_SEEDS, ...WORLDWIDE_SEEDS],
    deadline: started + minutes * 60_000,
    progress,
  }).catch(async (error: unknown) => {
    if (!(error instanceof RowsLostError)) throw error;
    refuseJobDb(error.message);
    await closeJobDb();
    process.exit(1);
  });
  // Every collector read and was saved, for the run's summary.
  if (config && process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, `collect=${whole ? "success" : "failure"}\n`);
  if (stats.files === 0) console.log("::warning::No collector files: nothing read today.");
  const { openJobs } = await jobStats(db);
  await closeJobDb();
  console.log(
    `Merged ${stats.files} files (${stats.cutShort} cut short) in ${Math.round((Date.now() - started) / 1000)}s: ` +
      `${stats.boards} reads, ${stats.added} added, ${stats.updated} updated, ${stats.closed} closed, ` +
      `${stats.skipped} left out for room, ${stats.errors} records failed. ${openJobs} open jobs. ` +
      `Rows: ${stats.before} before, ${stats.after} after, as added and closed.`,
  );
  if (stats.cutShort > 0)
    console.log(
      `::warning::${stats.cutShort} collector files ended early; their boards read so far were saved.`,
    );
  process.exit(0);
}

async function main() {
  // JOB_DB_DIR: the daily workflow's own job database (src/db/job-db.ts, docs/job-files.md).
  if (!jobDbConfigured()) {
    console.error(
      "Set POSTGRES_URL (Supabase's pooled connection string) to the production database, or JOB_DB_DIR.",
    );
    process.exit(1);
  }
  const minutes = Number(flag("--minutes") ?? 45);
  // A first read of the Workday sites waits on their own hosts, so it may take more at once.
  const workers = Number(flag("--workers") ?? 4);
  if (!(minutes > 0) || !Number.isInteger(workers) || workers < 1) {
    console.error("--minutes takes a number, e.g. --minutes 20; --workers a whole number, e.g. 8");
    process.exit(1);
  }

  const collectId = flag("--collect");
  const mergeDir = flag("--merge");
  if ((collectId || mergeDir) && !process.env.JOB_DB_DIR?.trim()) {
    console.error("--collect and --merge work on the CI job database: set JOB_DB_DIR.");
    process.exit(1);
  }
  if (collectId) {
    const out = flag("--out");
    if (!out) {
      console.error("--collect N needs --out FILE");
      process.exit(1);
    }
    return collect(Number(collectId), out, minutes, workers);
  }
  if (mergeDir) return merge(mergeDir, minutes, Number(flag("--wait") ?? 0), flag("--titles"));

  // The daily workflow rebuilds the index once, after the new titles' codes are in.
  const rebuild = !process.argv.includes("--defer-rebuild");
  const db = await openJobDb(ingestConnections(workers));
  const started = Date.now();
  let last = "starting";
  const progress = (line: string) => {
    last = line;
    console.log(`[${Math.round((Date.now() - started) / 1000)}s] ${line}`);
  };
  // Ends a stuck run with its last step named, inside the workflow's own step limit.
  setTimeout(
    () => {
      console.log(`::error::Still running 10 minutes past the time limit. Last step: ${last}`);
      process.exit(1);
    },
    (minutes + 10) * 60_000,
  ).unref();
  // Three minutes of finishing passes keep a 20-minute read inside the workflow's 35-minute step.
  const outcome = await runJobsIngest(
    { now: started, deadline: started + minutes * 60_000 },
    { db, workers, finishMs: 3 * 60_000, rebuild, progress },
  );
  const { openJobs } = await jobStats(db);
  // PGlite writes its last pages only on a clean shutdown; everything below is logging and a site call.
  await closeJobDb();
  const { stats } = outcome;
  console.log(
    `Done in ${Math.round((Date.now() - started) / 1000)}s: ${stats.boards} boards and ${stats.feeds} feeds read, ` +
      `${stats.boardsFailed} boards failed, ${stats.added} added, ${openJobs} open jobs. ` +
      (outcome.complete
        ? "Every board was read."
        : "Stopped at the time limit; the next run continues."),
  );
  // What the jobs cost on disk, so the log answers "how big is the database" without a connection to it.
  if ((stats.jobBytes ?? -1) >= 0)
    console.log(
      `Size: jobs ${stats.jobsFileMb} MB (${stats.jobsDeadRows} dead rows), ` +
        `${stats.jobBytes} bytes a job with indexes, titles and history (${stats.historyRows} history keys), ` +
        `database ${stats.databaseMb} MB of the ${STORE_LIMITS.maxDatabaseBytes / 1048576} MB guard` +
        ((stats.skipped ?? 0) > 0 ? `; ${stats.skipped} new jobs left out for room.` : "."),
    );
  // The step's egress, counted at its big reads (each board's new and changed jobs, the duplicate keys).
  console.log(`Job read: ${egressLine()}.`);
  if (rebuild)
    await dropSiteCache().catch((error: unknown) =>
      console.log(`Site cache not cleared: ${String(error)}`),
    );
  else console.log("Index rebuild deferred to the workflow's Match index step.");
  if (outcome.failed.length > 0) {
    console.log(`::warning::Steps that failed this run: ${outcome.failed.join(", ")}`);
  }
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
