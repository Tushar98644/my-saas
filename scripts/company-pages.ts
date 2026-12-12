// Builds one row per public company page (src/lib/job-feed/company-pages.ts), so each page reads one
// small row instead of the whole companies list. Run by the daily workflow after the job read and the
// match index; .github/workflows/company-pages.yml runs it alone.
// Uses POSTGRES_URL or DATABASE_URL (the pooler): GitHub's IPv4-only runners can't reach the direct host.
import { openDb } from "@/db/client";
import { buildCompanyPages } from "@/lib/job-feed/company-pages";

// One more connection than the build reads at once, for the writes.
const CONNECTIONS = 9;

async function main() {
  if (!process.env.POSTGRES_URL?.trim() && !process.env.DATABASE_URL?.trim()) {
    console.error(
      "Set POSTGRES_URL (Supabase's pooled connection string) to the production database.",
    );
    process.exit(1);
  }
  const started = Date.now();
  const built = await buildCompanyPages(openDb(CONNECTIONS), started);
  console.log(
    `Done in ${Math.round((Date.now() - started) / 1000)}s: ${built.companies} companies, ` +
      `${built.written} pages written, ${built.deleted} gone pages removed.`,
  );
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
