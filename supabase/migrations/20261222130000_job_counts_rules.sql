-- Which rules every stored job was last settled by (src/features/jobs/lib/match/match-index.ts RULES_VERSION): when the
-- code's number is another one, the daily match index build reads every job again, once, from what is stored. Only the
-- job database has the table ("if exists": the app's own dropped it, 20261222044026). RLS is unchanged.
alter table if exists public.job_counts add column if not exists rules smallint not null default 0;
