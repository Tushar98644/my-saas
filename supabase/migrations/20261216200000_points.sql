-- Points for steps in a job search (src/lib/points/points.ts): one row per step, so a step counts once.
-- key names the step and its job or application ("swipe:<job id>"); day is days since 1970 in the person's time zone.
create table if not exists public.points (
  user_id uuid not null references public.users (id) on delete cascade,
  key text not null,
  day integer not null,
  points smallint not null,
  primary key (user_id, key)
);

create index if not exists points_day_idx on public.points (day);

alter table public.points enable row level security;
