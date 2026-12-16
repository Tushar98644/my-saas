-- Optional emails, only for accounts that opt in with one tap (src/lib/notifications/updates.ts): the weekly
-- matches email and rare campaigns like the January push (src/lib/cron/optional-emails.ts). Nobody is opted in
-- by default, existing accounts included: every column is null until the account acts. Nullable with no
-- default, so no table rewrite.
alter table public.user_settings
  -- When the account said yes, and where ('card' on the dashboard, 'account' in settings); null when off.
  add column if not exists marketing_opt_in_at bigint,
  add column if not exists marketing_opt_in_source text,
  -- When the dashboard card was closed, so it's never asked again.
  add column if not exists marketing_prompt_closed_at bigint,
  -- When the last optional email went out: the 3-day gap and the daily allowance count it.
  add column if not exists marketing_emailed_at bigint,
  -- The ISO week ('2026-W51') whose weekly matches email was handled, sent or skipped for nothing new.
  add column if not exists marketing_weekly_for text,
  -- The last one-off campaign sent ('2027-01-january').
  add column if not exists campaign_emailed text;

alter table public.user_settings
  add constraint user_settings_marketing_opt_in_source_check
  check (marketing_opt_in_source is null or marketing_opt_in_source in ('card', 'account')) not valid;

alter table public.user_settings
  add constraint user_settings_marketing_weekly_for_check
  check (marketing_weekly_for is null or marketing_weekly_for ~ '^\d{4}-W\d{2}$') not valid;

alter table public.user_settings
  add constraint user_settings_campaign_emailed_check
  check (campaign_emailed is null or char_length(campaign_emailed) <= 40) not valid;
