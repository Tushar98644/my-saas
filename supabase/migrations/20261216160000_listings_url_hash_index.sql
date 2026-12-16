-- no-transaction
-- A link's hash instead of the whole link: 16 bytes an entry on the few jobs with their own link, to fit more jobs
-- (scripts/listings-size.ts, 2026-12-16). applications/links.ts compares hashtext(url) first, then the link itself.
create index concurrently if not exists listings_url_hash_idx
  on public.listings (hashtext(url))
  where url <> '';
