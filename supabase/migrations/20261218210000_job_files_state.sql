-- The job files (docs/job-files.md, src/lib/job-files): one row the daily export writes after it uploads a run to R2
-- (exported_at, version) and the app stamps when it first serves from that run (served_at). The drop of the job
-- tables (scripts/jobs-cutover.ts) checks it, so job_packs, job_words and job_posts can't go before the files have
-- been written and read in production.
create table if not exists public.job_files_state (
  id smallint primary key default 1 check (id = 1),
  version text not null,
  jobs integer not null default 0,
  exported_at bigint not null,
  served_at bigint
);
alter table public.job_files_state enable row level security;
