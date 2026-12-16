-- no-transaction
-- The optional emails run reads only opted-in accounts (src/lib/cron/optional-emails.ts).
create index concurrently if not exists user_settings_marketing_opt_in_idx
  on public.user_settings (marketing_opt_in_at) where marketing_opt_in_at is not null;
