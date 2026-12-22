// The last step of moving the jobs out of Supabase (docs/job-files.md, "Cut-over"): checks that the job files are
// current and that production has served from them, then writes the migration that drops the job tables from the
// app's database. Never run by a deploy: the owner runs it once, reads the migration, and commits it.
//   DATABASE_URL=<app database> bun scripts/db/jobs-cutover.ts --ingest-moved
// --ingest-moved says the daily workflow now keeps the jobs in its own database (JOB_DB_IN_CI), so nothing writes
// job_packs in Supabase any more. It is checked, not trusted: latest.json must come from that job database
// (jobDb.kind "ci") on a run that began from its archive in R2 (jobDb.runs >= 1), so the restore has worked once.
// The migration checks the served marker again when it runs, and does nothing on a PGlite (dev, tests and the
// workflow's own job database set otto.keep_job_tables, src/db/local-schema.ts).
import { writeFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { appPoolOptions, connectionTarget } from "../../src/db/connection";

const DAY_MS = 86_400_000;
const FRESH_MS = 1.5 * DAY_MS;

export const DROP_SQL = `-- Drops the job tables from the app's database: the app reads every job from the job files in R2
-- (docs/job-files.md) and the daily workflow keeps the jobs in its own database. Written by scripts/db/jobs-cutover.ts
-- after it checked the files were current and served. Checked again here: a database whose job files were never
-- served in production keeps its tables (the deploy fails loudly instead), and every PGlite (dev, tests, the
-- workflow's job database) skips this file.
do $$
declare
  marker record;
begin
  if current_setting('otto.keep_job_tables', true) = '1' then
    return;
  end if;
  select * into marker from public.job_files_state where id = 1;
  -- A new, empty database has no jobs to lose.
  if exists (select 1 from public.job_packs) and (marker is null or marker.served_at is null
    or marker.exported_at < (extract(epoch from now()) * 1000)::bigint - ${3 * DAY_MS}) then
    raise exception 'job files not served in production yet: keeping the job tables (docs/job-files.md)';
  end if;
  drop view if exists public.packed_jobs;
  drop function if exists public.build_job_words(integer);
  drop table if exists public.job_packs, public.job_words, public.job_words_next, public.job_posts,
    public.job_history_packs, public.companies, public.job_counts, public.company_page_shards,
    public.skills, public.company_visa;
  drop table if exists public.job_boards;
  drop sequence if exists public.job_boards_id_seq;
end $$;
`;

async function main() {
  if (!process.argv.includes("--ingest-moved")) {
    console.error(
      "Add --ingest-moved once the daily workflow keeps the jobs in its own database (docs/job-files.md).",
    );
    process.exit(1);
  }
  const raw = process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim();
  if (!raw) {
    console.error("Set DATABASE_URL to the app's (production) database.");
    process.exit(1);
  }
  const target = connectionTarget(raw);
  const sql = postgres(target.url, appPoolOptions(target, 1));
  const [marker] = await sql<{ version: string; exported_at: string; served_at: string | null }[]>`
    select version, exported_at, served_at from public.job_files_state where id = 1`;
  await sql.end();
  const now = Date.now();
  const problems: string[] = [];
  if (!marker) problems.push("no job files were ever exported (job_files_state is empty)");
  else {
    if (now - Number(marker.exported_at) > FRESH_MS)
      problems.push(`the last export (${marker.version}) is over 36 hours old`);
    if (marker.served_at === null) problems.push(`production never served ${marker.version}`);
  }
  const base = (process.env.JOBS_DATA_URL?.trim() || "https://data.ottosensei.com").replace(
    /\/$/,
    "",
  );
  try {
    const latest = (await (await fetch(`${base}/latest.json`)).json()) as {
      version: string;
      at: number;
      jobDb?: { kind?: string; runs?: number };
    };
    if (latest.jobDb?.kind !== "ci")
      problems.push(
        "latest.json was not written from the workflow's own job database: switch on JOB_DB_IN_CI first",
      );
    else if ((latest.jobDb.runs ?? 0) < 1)
      problems.push(
        "the workflow's job database has not served a run restored from R2 yet: wait for the next Daily run",
      );
    if (marker && latest.version !== marker.version)
      problems.push(`latest.json names ${latest.version}, the database ${marker.version}`);
    if (now - latest.at > FRESH_MS) problems.push("latest.json is over 36 hours old");
  } catch (error) {
    problems.push(`latest.json can't be read: ${String(error)}`);
  }
  if (problems.length > 0) {
    console.error(`Not yet:\n- ${problems.join("\n- ")}`);
    process.exit(1);
  }
  const stamp = new Date(now).toISOString().replace(/\D/g, "").slice(0, 14);
  const file = path.join(process.cwd(), "supabase/migrations", `${stamp}_drop_job_tables.sql`);
  writeFileSync(file, DROP_SQL);
  console.log(
    `Ready. Wrote ${path.relative(process.cwd(), file)}: read it, then commit it with the release.`,
  );
}

if (import.meta.main) await main();
