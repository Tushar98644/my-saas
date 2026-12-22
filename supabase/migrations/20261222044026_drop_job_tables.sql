-- Drops the job tables from the app's database: the app reads every job from the job files in R2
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
    or marker.exported_at < (extract(epoch from now()) * 1000)::bigint - 259200000) then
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
