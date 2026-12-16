-- no-transaction
-- listings_words_idx answers the public search now; the trigram index was 96 MB of the 500 MB plan.
drop index concurrently if exists public.listings_search_idx;
