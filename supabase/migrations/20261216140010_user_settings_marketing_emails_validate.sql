-- Checks every row against the rules the last file added (all null so far).
alter table public.user_settings validate constraint user_settings_marketing_opt_in_source_check;
alter table public.user_settings validate constraint user_settings_marketing_weekly_for_check;
alter table public.user_settings validate constraint user_settings_campaign_emailed_check;
