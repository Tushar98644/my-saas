-- no-transaction
-- tidyJobs reads valid once a day: a scan of the table the daily rebuild reads anyway, cheaper than an index on
-- every job (scripts/listings-size.ts, 2026-12-16).
drop index concurrently if exists public.listings_valid_idx;
