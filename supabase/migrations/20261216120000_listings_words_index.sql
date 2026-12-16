-- no-transaction
-- The public search's words as a word index: one entry per word of an opening (about 11), where the pg_trgm index
-- it replaces kept one per three letters (about 90) and took 96 MB for 151,182 jobs. A query word is a prefix
-- ('word':*), as `like '% word%'` was (src/lib/job-feed/public-search.ts, searchWords). The expression must stay
-- the same as SEARCH_WORDS there, or the planner can't use it.
create index concurrently if not exists listings_words_idx
  on public.listings using gin (array_to_tsvector(array_remove(string_to_array(search, ' '), '')))
  where (flags & 18) = 0;
