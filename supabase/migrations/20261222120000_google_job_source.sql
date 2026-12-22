-- Google's own careers feed (docs/job-sources.md, 2026-12-22): a new job source. Every collector seeds all boards in one
-- insert, so a source missing here stops the daily run. The CHECK only grows, so no stored row changes; the next file
-- validates it, so adding it here doesn't scan the table under a write lock. RLS is unchanged. "if exists": the app's own
-- database has no job tables (20261222044026).

-- squawk-ignore ban-drop-constraint
alter table if exists public.job_boards drop constraint if exists job_boards_source_check;
alter table if exists public.job_boards add constraint job_boards_source_check check (source in (
  'greenhouse', 'lever', 'ashby', 'workable', 'recruitee', 'personio', 'workday',
  'gem', 'pinpoint', 'jobvite', 'teamtailor', 'homerun', 'jazzhr', 'zoho', 'jobscore', 'levereu', 'manatal', 'hirehive',
  'successfactors', 'phenom', 'hrmos', 'softgarden', 'pageup', 'easycruit', 'talentsoft',
  'himalayas', 'remoteok', 'jobicy', 'usajobs', 'jobtech', 'mpsv',
  'teachingvacancies', 'seasonaljobs', 'taiwanjobs', 'nhsjobs', 'trudvsem', 'google')) not valid;
