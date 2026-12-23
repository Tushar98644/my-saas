-- Empties titles in the app's database once and gives its space back (delete would leave the 136 MB on disk). The
-- daily run had copied every job title there: 663,074 rows on 2026-12-23. The next one puts back only those that 3 or
-- more open jobs carry (title-vectors.ts shareTitles). Kept: the titles people chose. A copied title was stamped 11
-- days back; until 2026-12-19 it got its own day, as a person's choice does, so of those only saved ones stay.
-- Where the jobs live (every PGlite, as in 20261222044026_drop_job_tables.sql) titles holds the only copy of the
-- waiting jobs' codes: nothing happens there.
do $$
begin
  if current_setting('otto.keep_job_tables', true) = '1' or to_regclass('public.job_packs') is not null then
    return;
  end if;
  -- Before the copy, so no choice made meanwhile is lost.
  lock table public.titles in access exclusive mode;
  create temp table chosen_titles on commit drop as
    select * from public.titles
    where seen > greatest((now() at time zone 'utc')::date - 11, date '2026-12-19') - date '1970-01-01'
      or text in (
        select left(btrim(lower(target_title)), 120) from public.user_settings where target_title is not null
      );
  truncate public.titles;
  insert into public.titles select * from chosen_titles;
end $$;
