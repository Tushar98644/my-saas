-- A feed's post as Brotli bytes (src/lib/job-feed/post-bytes.ts), under half of what pglz kept of it as text in
-- `post` (TOAST was about 20 MB of the listings table). A constant default, so no row is rewritten. `post` keeps the
-- text of jobs stored before this until they close (a feed's jobs age out within 30 days); a later file drops it.
alter table public.listings add column if not exists post_br bytea not null default ''::bytea;
