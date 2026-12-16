-- One row per job key (company, role and place: listings.dedupe), kept after the job closes, so a card can say
-- "Posted 3 times since Sep 4" (src/lib/job-feed/history.ts). listing is the last post's id, first and last are
-- minutes since 1970 (first seen, and when the last new post appeared), posts counts new posts 7+ days apart.
create table if not exists public.job_history (
  dedupe bigint primary key,
  listing bigint not null,
  first integer not null,
  last integer not null,
  posts smallint not null default 1
);

alter table public.job_history enable row level security;
