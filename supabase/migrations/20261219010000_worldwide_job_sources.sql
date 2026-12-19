-- The job boards' sources grow (docs/job-sources.md, "Worldwide round", 2026-12-18): Teamtailor and Homerun (read
-- since 2026-12-18 but missing here), JazzHR and Zoho Recruit boards, and the JobTech (Sweden) and MPSV (Czech
-- Republic) registers. The CHECK only grows, so no stored row changes; the next file validates it, so adding it here
-- doesn't scan the table under a write lock. RLS is unchanged.

-- squawk-ignore ban-drop-constraint
alter table public.job_boards drop constraint job_boards_source_check;
alter table public.job_boards add constraint job_boards_source_check check (source in (
  'greenhouse', 'lever', 'ashby', 'workable', 'recruitee', 'personio', 'workday',
  'gem', 'pinpoint', 'jobvite', 'teamtailor', 'homerun', 'jazzhr', 'zoho',
  'himalayas', 'remoteok', 'jobicy', 'usajobs', 'jobtech', 'mpsv')) not valid;
