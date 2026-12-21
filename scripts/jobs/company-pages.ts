// Builds the public company pages into 256 shards (src/features/jobs/lib/companies/company-pages.ts, company_page_shards), which each
// deploy copies into its own files (scripts/site-build/company-pages-files.ts). Run by the daily workflow after the job read
// and the match index; .github/workflows/company-pages.yml runs it alone. Add --full to read every company again.
// COMPANY_PAGES_CACHE names a folder kept between runs (the workflows restore it with actions/cache): the stored
// shards are read from there when current, not from the database.
// COMPANY_PAGES_MINUTES: after that long no new company is read; the rest keep their page until the next run.
// Uses POSTGRES_URL or DATABASE_URL (the pooler): GitHub's IPv4-only runners can't reach the direct host; JOB_DB_DIR,
// the daily workflow's own job database when set (src/db/job-db.ts).
import { closeJobDb, jobDbConfigured, openJobDb } from "@/db/job-db";
import {
  buildCompanyPages,
  COMPANY_PAGE_REFRESH_DAYS,
} from "@/features/jobs/lib/companies/company-pages";
import { egressLine } from "@/features/jobs/lib/store/egress";

// One more connection than the build reads at once, for the writes.
const CONNECTIONS = 9;

async function main() {
  if (!jobDbConfigured()) {
    console.error(
      "Set POSTGRES_URL (Supabase's pooled connection string) to the production database, or JOB_DB_DIR.",
    );
    process.exit(1);
  }
  const started = Date.now();
  // --full reads every company again (after a change to what a page shows); most days only those that changed.
  const full = process.argv.includes("--full");
  const cacheDir = process.env.COMPANY_PAGES_CACHE?.trim() || null;
  const minutes = Number(process.env.COMPANY_PAGES_MINUTES) || Number.POSITIVE_INFINITY;
  const built = await buildCompanyPages(await openJobDb(CONNECTIONS), started, {
    full,
    cacheDir,
    deadline: started + minutes * 60_000,
  });
  await closeJobDb();
  console.log(
    `Done in ${Math.round((Date.now() - started) / 1000)}s: ${built.companies} companies, ` +
      `${built.written} pages built, ${built.kept} unchanged, ${built.waiting} changed but read again when ` +
      `their page is ${COMPANY_PAGE_REFRESH_DAYS} days old, ${built.deleted} gone pages removed, ` +
      `${built.shards} shards written.`,
  );
  console.log(`Company pages: ${egressLine()}.`);
  if (built.failed.length > 0) {
    console.log(
      `::warning::${built.failed.length} companies kept yesterday's page (first reason: ${built.error}): ` +
        built.failed.slice(0, 20).join(", "),
    );
  }
  // Most reads failing means the database or the job boards are down: fail the step so the run shows it.
  if (built.companies > 0 && built.failed.length > built.companies / 10) {
    console.error(`::error::${built.failed.length} of ${built.companies} company reads failed.`);
    process.exit(1);
  }
  process.exit(0);
}

// A failed insert's error carries every row it sent (megabytes), which buried the reason in the run's log:
// print the database's own message instead.
main().catch((error: unknown) => {
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause : null;
  const message =
    (error instanceof Error ? error.message : String(error)).split("\nparams:")[0] ?? "";
  console.error(`::error::${cause?.message || message.slice(0, 300)}`);
  if (cause) console.error(message.slice(0, 300));
  process.exit(1);
});
