-- Checks every stored board against the source list the last file widened.
alter table public.job_boards validate constraint job_boards_source_check;
