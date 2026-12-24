// Uses the pooler: GitHub's IPv4-only runners can't reach the database's direct host.
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { schema, type Db } from "@/db/client";
import { appPoolOptions, connectionTarget } from "@/db/connection";
import { closeJobDb, jobDbConfigured, openJobDb, refuseJobDb } from "@/db/job-db";
import {
  parseTitleVectorsStep,
  runTitleVectorsStep,
  TITLE_VECTORS_USAGE,
} from "@/features/jobs/lib/match/title-vectors-ci";
import "@/features/jobs/lib/job-titles/kind-model-file";
import { jobRows } from "@/features/jobs/lib/store/store";

const CONNECTIONS = 5;

async function main(): Promise<number> {
  const step = parseTitleVectorsStep(process.argv.slice(2));
  if (!step) {
    console.error(TITLE_VECTORS_USAGE);
    return 1;
  }
  if ("app" in step && step.app) {
    const url = process.env.APP_DATABASE_URL?.trim();
    if (!url) {
      console.error("Set APP_DATABASE_URL (the app's database) for an --app step.");
      return 1;
    }
    const target = connectionTarget(url);
    const client = postgres(target.url, appPoolOptions(target, 1));
    try {
      const app = drizzle(client, { schema }) as unknown as Db;
      console.log(await runTitleVectorsStep(app, step, Date.now()));
      return 0;
    } finally {
      await client.end({ timeout: 5 }).catch(() => undefined);
    }
  }
  if (!jobDbConfigured()) {
    console.error(
      "Set DATABASE_URL (Supabase's pooled connection string) to the production database, or JOB_DB_DIR.",
    );
    return 1;
  }
  const db: Db = await openJobDb(CONNECTIONS);
  try {
    const before = step.step === "rebuild" ? await jobRows(db) : 0;
    console.log(await runTitleVectorsStep(db, step, Date.now()));
    if (step.step !== "rebuild") return 0;
    const after = await jobRows(db);
    if (after === before) return 0;
    refuseJobDb(`${before} jobs before the match index build, ${after} after it`);
    return 1;
  } finally {
    // PGlite writes its last pages only on a clean shutdown.
    await closeJobDb();
  }
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error);
    process.exit(1);
  },
);
