-- Pro is sold for 2 weeks, 1 month or 3 months (src/config/plans.ts BillingInterval). 'year' stays
-- allowed for rows of the old yearly plan, which the app reads as 3 months; nothing writes it now.
-- The wider rule replaces the old one in this same transaction; every row already fits it, and the
-- next file validates it.
-- squawk-ignore ban-drop-constraint
alter table public.users drop constraint users_plan_interval_check;
alter table public.users add constraint users_plan_interval_check
  check (plan_interval in ('2week', 'month', '3month', 'year')) not valid;
