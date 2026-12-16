-- Starts points from what people already did, so a streak counts the days before points existed:
-- swipes and tailorings from match_events, applications, and interviews reached. Days here are UTC days
-- (a saved time zone could be a name Postgres doesn't know); new points use the person's own day.
insert into public.points (user_id, key, day, points)
select user_id, 'swipe:' || job_id::text, min(created_at / 86400000)::integer, 1
from public.match_events
where kind in ('save', 'not_fit')
group by user_id, job_id
on conflict (user_id, key) do nothing;

insert into public.points (user_id, key, day, points)
select user_id, 'tailor:' || job_id::text, min(created_at / 86400000)::integer, 10
from public.match_events
where kind = 'tailor'
group by user_id, job_id
on conflict (user_id, key) do nothing;

insert into public.points (user_id, key, day, points)
select user_id, 'applied:' || id::text, (created_at / 86400000)::integer, 20
from public.applications
on conflict (user_id, key) do nothing;

insert into public.points (user_id, key, day, points)
select user_id, 'interview:' || id::text, (status_changed_at / 86400000)::integer, 50
from public.applications
where stage_reached in ('interview', 'offer')
on conflict (user_id, key) do nothing;
