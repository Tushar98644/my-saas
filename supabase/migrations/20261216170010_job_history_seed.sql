-- Starts the history from the jobs open today: each key's earliest post or first sighting, and one post.
insert into public.job_history (dedupe, listing, first, last, posts)
select dedupe, max(id), min(case when posted > 0 then least(posted, seen) else seen end), max(seen), 1
from public.listings
group by dedupe
on conflict (dedupe) do nothing;
