-- The three official registers read since 2026-12-19 (docs/job-sources.md) and missing here: Teaching Vacancies (UK),
-- Seasonal Jobs (US) and Taiwan Jobs. Every collector seeds all boards in one insert, so the missing names stopped the
-- daily run of 2026-12-20. The CHECK only grows, so no stored row changes; the next file validates it, so adding it
-- here doesn't scan the table under a write lock. RLS is unchanged.

-- squawk-ignore ban-drop-constraint
alter table public.job_boards drop constraint job_boards_source_check;
alter table public.job_boards add constraint job_boards_source_check check (source in (
  'greenhouse', 'lever', 'ashby', 'workable', 'recruitee', 'personio', 'workday',
  'gem', 'pinpoint', 'jobvite', 'teamtailor', 'homerun', 'jazzhr', 'zoho',
  'himalayas', 'remoteok', 'jobicy', 'usajobs', 'jobtech', 'mpsv',
  'teachingvacancies', 'seasonaljobs', 'taiwanjobs')) not valid;
