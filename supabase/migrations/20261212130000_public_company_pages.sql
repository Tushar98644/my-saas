-- Each public company page's facts, built once a day on GitHub's runner (src/lib/job-feed/company-pages.ts), so a page reads one row by its slug instead of the whole companies list.
create table if not exists public.public_company_pages (
  slug text primary key,
  data jsonb not null,
  built_at timestamptz not null
);

alter table public.public_company_pages enable row level security;
