// The daily workflow's title vector and match index steps, on GitHub's runner straight against the
// database, so Vercel spends none of its daily CPU on them (src/lib/job-feed/title-vectors-ci.ts):
//   bun scripts/title-vectors-ci.ts waiting OUT.json [--limit N]   the titles still waiting, as {"keys": [...]}
//   bun scripts/title-vectors-ci.ts save VECTORS.json               what scripts/title-vectors.py embed wrote
//   bun scripts/title-vectors-ci.ts rebuild                         the match index and counts
// Uses DATABASE_URL or POSTGRES_URL (the pooler): GitHub's IPv4-only runners can't reach the direct host.
import { openDb, type Db } from "@/db/client";
import {
  parseTitleVectorsStep,
  runTitleVectorsStep,
  TITLE_VECTORS_USAGE,
} from "@/lib/job-feed/title-vectors-ci";

// The app's own pool size, so the rebuild runs as it did inside the site.
const CONNECTIONS = 5;

type Closable = { $client: { end: (options: { timeout: number }) => Promise<void> } };

async function main(): Promise<number> {
  const step = parseTitleVectorsStep(process.argv.slice(2));
  if (!step) {
    console.error(TITLE_VECTORS_USAGE);
    return 1;
  }
  if (!process.env.POSTGRES_URL?.trim() && !process.env.DATABASE_URL?.trim()) {
    console.error(
      "Set DATABASE_URL (Supabase's pooled connection string) to the production database.",
    );
    return 1;
  }
  const db: Db = openDb(CONNECTIONS);
  try {
    console.log(await runTitleVectorsStep(db, step, Date.now()));
    return 0;
  } finally {
    // Closed so the step ends as soon as the work does; a failed close mustn't hide the step's result.
    await (db as unknown as Closable).$client.end({ timeout: 5 }).catch(() => undefined);
  }
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error);
    process.exit(1);
  },
);
