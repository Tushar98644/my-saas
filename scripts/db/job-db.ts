// The daily workflow's own job database (docs/job-files.md, "Job database in the workflow"): a PGlite folder that
// the job steps use through JOB_DB_DIR (src/db/job-db.ts), kept between runs as one archive in the private R2 bucket
// (src/features/jobs/lib/db/state.ts). Off unless the repository variable JOB_DB_IN_CI is 1.
//   bun scripts/db/job-db.ts restore --dir D      the newest whole archive into D (the read-only key will do)
//   bun scripts/db/job-db.ts bootstrap --dir D    once: today's job tables from DATABASE_URL (Supabase) into a new D
//   bun scripts/db/job-db.ts save --dir D          D back to R2: vacuum full, archive, pointer, keep the last 2
// R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY (the export's writer key). --store FOLDER uses a folder in
// place of R2 (a laptop, tests); bootstrap --from-pglite DIR copies from a local PGlite in place of DATABASE_URL.
// In GitHub Actions restore and bootstrap add JOB_DB_DIR, JOB_DB_RUNS and JOB_DB_BOOTSTRAP to $GITHUB_ENV.
import { appendFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";
import { appPoolOptions, connectionTarget } from "../../src/db/connection";
import { PGLITE_EXTENSIONS } from "../../src/db/pglite-extensions";
import { packDir, settleDir, unpackTo } from "../../src/features/jobs/lib/db/archive";
import {
  copyJobTables,
  copyOutSql,
  type CopySource,
} from "../../src/features/jobs/lib/db/bootstrap";
import {
  fetchState,
  folderStateStore,
  r2StateStore,
  saveState,
  type StateStore,
} from "../../src/features/jobs/lib/db/state";
import { bucketName } from "../../src/features/jobs/lib/files/layout";
import { R2Client, r2ConfigFromEnv } from "../../src/lib/r2/client";

const arg = (name: string) => {
  const at = process.argv.indexOf(name);
  return at >= 0 ? process.argv[at + 1] : undefined;
};
const mb = (n: number) => `${(n / 1048576).toFixed(1)} MB`;
const secs = (since: number) => `${((performance.now() - since) / 1000).toFixed(1)} s`;
const say = (line: string) => console.log(`job db: ${line}`);

// readOnly: a restore may use the read-only key (R2_READ_ACCESS_KEY_ID, R2_READ_SECRET_ACCESS_KEY), e.g. on a laptop
// or in the Content stats workflow.
function storeFromArgs({ readOnly = false } = {}): StateStore {
  const folder = arg("--store");
  if (folder) return folderStateStore(path.resolve(folder));
  const write = r2ConfigFromEnv("write");
  const config = write ?? (readOnly ? r2ConfigFromEnv("read") : null);
  if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY.");
  return r2StateStore(new R2Client(config, { usageBucket: write ? bucketName("private") : null }));
}

// For the steps after this one in the same job.
function exportEnv(values: Record<string, string>) {
  const file = process.env.GITHUB_ENV;
  if (!file) return;
  appendFileSync(
    file,
    Object.entries(values)
      .map(([k, v]) => `${k}=${v}\n`)
      .join(""),
  );
}

const runId = () =>
  process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT ?? "1"}`
    : `l${Date.now().toString(36)}`;

// 80% of the job database's size limit (store.ts CI_JOB_DB_LIMITS.maxDatabaseBytes, 1,500 MB).
const COMPACT_OVER_MB = 1_200;

async function databaseMb(dir: string): Promise<number> {
  const client = new PGlite(dir, { extensions: PGLITE_EXTENSIONS });
  try {
    const { rows } = await client.query<{ bytes: string }>(
      "select pg_database_size(current_database())::text as bytes",
    );
    return Math.round(Number(rows[0]?.bytes ?? 0) / 1048576);
  } finally {
    await client.close();
  }
}

async function restore(dir: string) {
  const started = performance.now();
  const { pointer, entry, bytes } = await fetchState(storeFromArgs({ readOnly: true }), say);
  const fetched = secs(started);
  const unpacking = performance.now();
  await unpackTo(bytes, dir);
  // A database near its size limit is compacted first, so the room check (store.ts jobRoom) reads jobs and not the
  // space an older run's rewrites left (archives saved before every save vacuumed full).
  const restored = await databaseMb(dir);
  let compacted: number | null = null;
  if (restored > COMPACT_OVER_MB)
    try {
      compacted = (await settleDir(dir)).mb;
    } catch (error) {
      // The run goes on with the archive as it was saved.
      say(
        `::warning::vacuum full after the restore failed (${String(error).slice(0, 200)}); unpacked again.`,
      );
      await unpackTo(bytes, dir);
    }
  const runs = pointer.runs + 1;
  exportEnv({ JOB_DB_DIR: dir, JOB_DB_RUNS: String(runs), JOB_DB_BOOTSTRAP: "0" });
  say(
    `restored ${entry.key} (${mb(entry.bytes)}, saved ${new Date(pointer.at).toISOString()}) in ${secs(started)} ` +
      `(download ${fetched}, unpack ${secs(unpacking)}); run ${runs} since the bootstrap; database ${restored} MB` +
      `${compacted === null ? "" : `, ${compacted} MB after a vacuum full`}.`,
  );
}

function supabaseSource(url: string): {
  source: CopySource;
  served: () => Promise<boolean>;
  end: () => Promise<void>;
} {
  const target = connectionTarget(url);
  const sql = postgres(target.url, appPoolOptions(target, 1));
  return {
    source: (table, columns) =>
      sql.begin(async (tx) => {
        await tx.unsafe("set local statement_timeout = '15min'");
        const stream = await tx.unsafe(copyOutSql(table, columns)).readable();
        const chunks: Buffer[] = [];
        for await (const chunk of stream) chunks.push(chunk as Buffer);
        return Buffer.concat(chunks);
      }),
    // The site must read its jobs from the files before the jobs stop reaching Supabase.
    served: async () => {
      const [row] = await sql<{ served_at: string | null }[]>`
        select served_at from public.job_files_state where id = 1`;
      return Boolean(row?.served_at);
    },
    end: () => sql.end({ timeout: 5 }),
  };
}

function pgliteSource(dir: string): { source: CopySource; end: () => Promise<void> } {
  const client = new PGlite(dir, { extensions: PGLITE_EXTENSIONS });
  return {
    source: async (table, columns) => {
      const result = await client.query(
        copyOutSql(table, columns).replace("to stdout", "to '/dev/blob'"),
      );
      return new Uint8Array(await result.blob!.arrayBuffer());
    },
    end: () => client.close(),
  };
}

async function bootstrap(dir: string) {
  const started = performance.now();
  const local = arg("--from-pglite");
  let from: { source: CopySource; end: () => Promise<void> };
  if (local) from = pgliteSource(path.resolve(local));
  else {
    const url = process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim();
    if (!url) throw new Error("set DATABASE_URL to the app's (Supabase) database.");
    const supabase = supabaseSource(url);
    if (!process.argv.includes("--force") && !(await supabase.served())) {
      await supabase.end();
      throw new Error(
        "production has not served the job files yet (job_files_state.served_at): set JOBS_FROM_FILES=1 on Vercel first (docs/job-files.md).",
      );
    }
    from = supabase;
  }
  // A new folder with every migration applied, as each later run opens it (src/db/local.ts).
  const { rm } = await import("node:fs/promises");
  await rm(dir, { recursive: true, force: true });
  process.env.OTTO_PGLITE_DIR = dir;
  const db = await (await import("../../src/db/local")).openLocalDb();
  const client = (db as unknown as { $client: PGlite }).$client;
  try {
    const copied = await copyJobTables(from.source, client, say);
    say(
      `bootstrapped from ${local ? local : "Supabase"}: ${copied.rows.job_packs ?? 0} job parts, ` +
        `${mb(copied.bytes)} read (the one-time egress) in ${secs(started)}.`,
    );
  } finally {
    await from.end();
    await client.close();
  }
  exportEnv({ JOB_DB_DIR: dir, JOB_DB_RUNS: "0", JOB_DB_BOOTSTRAP: "1" });
}

async function save(dir: string) {
  if (!existsSync(path.join(dir, "PG_VERSION")))
    throw new Error(`${dir} is not a job database folder: nothing saved.`);
  const started = performance.now();
  const { mb: size } = await settleDir(dir);
  const settled = secs(started);
  const packing = performance.now();
  const archive = await packDir(dir);
  const packed = secs(packing);
  const uploading = performance.now();
  const runs = Number(process.env.JOB_DB_RUNS ?? 0) || 0;
  const { pointer, deleted } = await saveState(storeFromArgs(), archive, {
    now: Date.now(),
    run: runId(),
    runs,
    bootstrap: process.env.JOB_DB_BOOTSTRAP === "1",
  });
  say(
    `saved ${pointer.key}: database ${size} MB, archive ${mb(archive.byteLength)}; ` +
      `vacuum full ${settled}, pack ${packed}, upload ${secs(uploading)}` +
      `${deleted.length > 0 ? `, ${deleted.length} older archive(s) deleted` : ""}; total ${secs(started)}.`,
  );
}

async function main() {
  const [command] = process.argv.slice(2);
  const dirArg = arg("--dir");
  if (!dirArg || !["restore", "bootstrap", "save"].includes(command ?? "")) {
    console.error(
      "Usage: bun scripts/db/job-db.ts restore|bootstrap|save --dir DIR [--store FOLDER]",
    );
    return 1;
  }
  const dir = path.resolve(dirArg);
  if (command === "restore") await restore(dir);
  else if (command === "bootstrap") await bootstrap(dir);
  else await save(dir);
  return 0;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(`::error::job db: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  },
);
