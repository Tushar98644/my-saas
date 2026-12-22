// The daily workflow's title vector and match index steps, on GitHub's runner straight against the
// database, so Vercel spends none of its daily CPU on them (src/features/jobs/lib/match/title-vectors-ci.ts):
//   bun scripts/matching/title-vectors-ci.ts collected DIR OUT.json          the collectors' new jobs' titles with no code yet
//   bun scripts/matching/title-vectors-ci.ts waiting OUT.json [--limit N]   the titles still waiting, as {"keys": [...]}
//   bun scripts/matching/title-vectors-ci.ts save VECTORS.json               what scripts/matching/title-vectors.py embed wrote
//   bun scripts/matching/title-vectors-ci.ts rebuild                         the match index and counts
// Uses DATABASE_URL or POSTGRES_URL (the pooler): GitHub's IPv4-only runners can't reach the direct host; with
// JOB_DB_DIR, the workflow's own job database (src/db/job-db.ts). --app steps use APP_DATABASE_URL, the app's database,
// for the titles people chose (docs/job-files.md).
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { schema, type Db } from "@/db/client";
import { appPoolOptions, connectionTarget } from "@/db/connection";
import { closeJobDb, jobDbConfigured, openJobDb, refuseJobDb } from "@/db/job-db";
import { codedTitles, shareTitles } from "@/features/jobs/lib/match/title-vectors";
import {
  parseTitleVectorsStep,
  runTitleVectorsStep,
  TITLE_VECTORS_USAGE,
} from "@/features/jobs/lib/match/title-vectors-ci";
import { jobRows } from "@/features/jobs/lib/store/store";

// The app's own pool size, so the rebuild runs as it did inside the site.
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
      if (step.step === "share") {
        if (!jobDbConfigured())
          throw new Error("share needs JOB_DB_DIR (or DATABASE_URL), the job database.");
        const rows = await codedTitles(await openJobDb(1));
        await closeJobDb();
        console.log(
          `${await shareTitles(app, rows)} of ${rows.length} job titles' codes shared with the app's database`,
        );
        return 0;
      }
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
    // The build writes every changed board again, and never adds or closes a job.
    const after = await jobRows(db);
    if (after === before) return 0;
    refuseJobDb(`${before} jobs before the match index build, ${after} after it`);
    return 1;
  } finally {
    // Closed so the step ends as soon as the work does (and PGlite writes its last pages).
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
