-- Checks every stored board against the source list the last file widened.
alter table if exists public.job_boards validate constraint job_boards_source_check;
