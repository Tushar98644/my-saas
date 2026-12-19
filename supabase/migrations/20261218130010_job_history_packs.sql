-- job_history as 4,096 buckets of job keys (src/lib/job-feed/history.ts), so its 150,000 keys take about 5 MB of the
-- owner's 200 MB instead of 14 (2026-12-18): one row a bucket (a key's low 12 bits) holding its keys, each key's last
-- post (a job id), first sighting, last new post (minutes since 1970) and post count as arrays in key order.
create table if not exists public.job_history_packs (
  bucket smallint primary key,
  keys bigint[] not null default '{}',
  listings bigint[] not null default '{}',
  first integer[] not null default '{}',
  last integer[] not null default '{}',
  posts smallint[] not null default '{}'
);
alter table public.job_history_packs enable row level security;
alter table public.job_history_packs set (autovacuum_vacuum_scale_factor = 0.05);

do $$
begin
  if to_regclass('public.job_history') is null then
    return;
  end if;
  insert into public.job_history_packs (bucket, keys, listings, first, last, posts)
  select (dedupe & 4095)::smallint, array_agg(dedupe order by dedupe), array_agg(listing order by dedupe),
    array_agg(first order by dedupe), array_agg(last order by dedupe), array_agg(posts order by dedupe)
  from public.job_history
  group by 1
  on conflict (bucket) do nothing;
  drop table public.job_history;
end $$;
