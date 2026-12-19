-- Autovacuum on the job tables after 2% of their rows change, not Postgres's 20%, so the space closed and rewritten
-- jobs leave is free for new ones within the same daily run instead of growing the files (production: 964 bytes a
-- job on 2026-12-17 against about 540 packed; Supabase Free stops at 500 MB). Only table settings change: no rewrite,
-- and the lock taken (share update exclusive) never blocks reads or writes.
alter table public.listings set (
  autovacuum_vacuum_scale_factor = 0.02,
  autovacuum_vacuum_insert_scale_factor = 0.05,
  autovacuum_analyze_scale_factor = 0.02
);
alter table public.titles set (
  autovacuum_vacuum_scale_factor = 0.02,
  autovacuum_analyze_scale_factor = 0.05
);
alter table public.job_history set (
  autovacuum_vacuum_scale_factor = 0.02,
  autovacuum_analyze_scale_factor = 0.05
);
-- Every company page is written once a day.
alter table public.public_company_pages set (autovacuum_vacuum_scale_factor = 0.05);
