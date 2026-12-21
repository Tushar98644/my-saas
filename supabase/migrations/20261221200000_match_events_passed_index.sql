-- no-transaction
-- Every Matches request reads the account's passes (src/features/jobs/lib/store/events.ts); without this it reads all
-- of its impressions too, a row per job shown for two weeks.
create index concurrently if not exists match_events_passed_idx
  on public.match_events (user_id, created_at) where kind = 'not_fit';
