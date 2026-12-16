-- A company page row's name, hiring system and open-job count as their own columns, for the A to Z directory (/companies/a-z/<letter>) and the hiring-system lists (/companies/ats/<system>): those pages read slug, name and jobs only, never the jsonb page. Nullable: a row from before this migration has none until the next daily build (src/lib/job-feed/company-pages.ts), and the directory reads its name from data meanwhile.
alter table public.public_company_pages
  add column if not exists name text,
  add column if not exists source text,
  add column if not exists jobs integer;

create index if not exists public_company_pages_source_jobs
  on public.public_company_pages (source, jobs desc);
