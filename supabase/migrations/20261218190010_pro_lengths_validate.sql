-- Checks every row against the rule the last file added (old rows hold 'month' or 'year', both allowed).
alter table public.users validate constraint users_plan_interval_check;
