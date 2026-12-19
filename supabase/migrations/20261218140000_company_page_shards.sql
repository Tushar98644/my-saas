-- The public company pages move from one row per company (public_company_pages, ~24K rows of jsonb) to 256 Brotli'd
-- shards that the deploy copies into its own files, so a page view reads no database (src/lib/job-feed/
-- company-page-files.ts). Vercel runs the migrations after the build: the build that ships this reads the old rows
-- one last time (exportCompanyPages), and the next daily run fills the shards. Both statements take only their own
-- table's lock: nothing reads public_company_pages once this deploy is live.
create table if not exists public.company_page_shards (
  shard smallint primary key,
  data bytea not null,
  sigs bytea not null,
  sum text not null,
  built_at timestamptz not null
);
alter table public.company_page_shards enable row level security;
-- Already compressed: no pglz attempt on each write.
alter table public.company_page_shards alter column data set storage external;
alter table public.company_page_shards alter column sigs set storage external;

drop table if exists public.public_company_pages;
