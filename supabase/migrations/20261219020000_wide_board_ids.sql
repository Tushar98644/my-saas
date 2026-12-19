-- Board ids grow past smallint (docs/job-files.md, "Board ids"; 2026-12-18): 26,005 boards were seeded of the 32,767 a
-- smallint holds. Boards 32,768 to 65,534 get the negative listing ids (codes.ts listingId), so every stored id, public
-- job id and job file stays as it is; only the columns that hold a board number widen. job_boards holds about 26,000
-- rows and job_packs one row per 128 jobs, so the rewrite takes seconds. packed_jobs reads job_packs.board, so it is
-- dropped and made again exactly as 20261218130000_job_packs.sql made it.

-- squawk-ignore ban-drop-view
drop view if exists public.packed_jobs;

alter sequence public.job_boards_id_seq as integer maxvalue 65534;
-- squawk-ignore changing-column-type
alter table public.job_boards alter column id type integer;
-- squawk-ignore changing-column-type
alter table public.job_packs alter column board type integer;
-- squawk-ignore changing-column-type
alter table public.companies alter column board type integer;

create or replace view public.packed_jobs as
select p.board, j.id, j.dedupe, j.hash, j.posted, j.posted as seen, j.occ, j.city,
  ((j.facts >> 14) & 31)::smallint as family, ((j.facts >> 19) & 7)::smallint as level,
  ((j.facts >> 22) & 31)::smallint as min_years, j.facts & 16383 as flags, j.places, ''::text as oplaces,
  j.skills::smallint[] as skills, j.company, j.location, j.search, j.copy_cities
from public.job_packs p
cross join lateral unnest(p.ids, p.dedupes, p.hashes, p.posted, p.facts, p.occ, p.city, p.places, p.skills,
  p.company, p.location, p.search, p.copy_cities)
  as j(id, dedupe, hash, posted, facts, occ, city, places, skills, company, location, search, copy_cities);
