-- The paying-user funnel, read-only. Paste into the Supabase SQL editor and run.
-- Every step counts users who signed up in the window and did it at any time since.
-- Times are milliseconds since 1970 (bigint), like the rest of the schema.

-- 1. Funnel, last 90 days of signups
with cohort as (
  select id, plan, plan_status, created_at
  from public.users
  where created_at >= (extract(epoch from now() - interval '90 days') * 1000)::bigint
),
steps as (
  select
    c.id,
    exists (select 1 from public.resumes r where r.user_id = c.id) as has_resume,
    exists (select 1 from public.saved_jobs s where s.user_id = c.id)
      or exists (select 1 from public.applications a where a.user_id = c.id) as used_jobs,
    exists (select 1 from public.usage u where u.subject = c.id and u.feature = 'tailor' and u.count > 0) as tailored,
    c.plan in ('pro', 'max') and coalesce(c.plan_status, '') = 'trialing' as on_trial,
    c.plan in ('pro', 'max') and coalesce(c.plan_status, '') = 'active' as paying
  from cohort c
  where coalesce(c.plan_status, '') not like 'mock\_%'
)
select
  count(*) as signups,
  count(*) filter (where has_resume) as added_resume,
  count(*) filter (where used_jobs) as saved_or_tracked_a_job,
  count(*) filter (where tailored) as tailored_once,
  count(*) filter (where on_trial) as on_trial_now,
  count(*) filter (where paying) as paying_now
from steps;

-- 2. Signups and paying users by where they came from, last 90 days
select
  coalesce(
    nullif(signup_utm_source, ''),
    nullif(regexp_replace(coalesce(signup_referrer, ''), '^https?://(www\.)?([^/]+).*$', '\2'), ''),
    case when signup_path is null then '(not recorded)' else '(direct)' end
  ) as source,
  split_part(coalesce(signup_path, ''), '/', 2) as first_page_type,
  count(*) as signups,
  count(*) filter (where plan in ('pro', 'max') and plan_status = 'active') as paying_now
from public.users
where created_at >= (extract(epoch from now() - interval '90 days') * 1000)::bigint
  and coalesce(plan_status, '') not like 'mock\_%'
group by 1, 2
order by signups desc
limit 30;

-- 3. Signups per week, last 12 weeks
select
  date_trunc('week', to_timestamp(created_at / 1000)) as week,
  count(*) as signups
from public.users
where created_at >= (extract(epoch from now() - interval '12 weeks') * 1000)::bigint
group by 1
order by 1;
