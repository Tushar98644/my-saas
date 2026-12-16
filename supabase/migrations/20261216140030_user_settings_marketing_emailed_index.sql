-- no-transaction
-- The daily email allowance counts the optional emails sent lately (src/lib/notifications/budget.ts).
create index concurrently if not exists user_settings_marketing_emailed_idx
  on public.user_settings (marketing_emailed_at) where marketing_emailed_at is not null;
