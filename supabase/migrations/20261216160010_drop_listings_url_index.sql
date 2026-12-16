-- no-transaction
-- listings_url_hash_idx finds the same rows.
drop index concurrently if exists public.listings_url_idx;
