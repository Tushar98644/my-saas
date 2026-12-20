-- Checks every row against the rule the last file added (old rows hold '2week', 'month', '3month' or 'year', all allowed).
alter table public.users validate constraint users_plan_interval_check;
