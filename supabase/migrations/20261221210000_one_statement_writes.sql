-- Capped writes in one round trip. Each function locks the account's row, then reads: inside a volatile function every
-- statement takes a new snapshot, so it sees what another request committed while this one waited. A plain CTE would
-- count from before the wait, and two requests at once could both take the last place. No row back: no such account.

-- How many the account has, and whether it has this one (its id, link key or job) already.
create function public.account_room(account uuid, what text, same text default null)
returns table (held integer, mine boolean)
language plpgsql volatile rows 1 set search_path = '' as $$
begin
  perform 1 from public.users u where u.id = account for no key update;
  if not found then return; end if;
  if what = 'applications' then
    return query select count(*)::integer, coalesce(bool_or(t.id = same::uuid), false)
      from public.applications t where t.user_id = account;
  elsif what = 'writings' then
    return query select count(*)::integer, false from public.writings t where t.user_id = account;
  elsif what = 'saved_posts' then
    return query select count(*)::integer, coalesce(bool_or(t.url_key = same), false)
      from public.saved_posts t where t.user_id = account;
  elsif what = 'saved_jobs' then
    return query select count(*)::integer, coalesce(bool_or(t.job_id = same::uuid), false)
      from public.saved_jobs t where t.user_id = account;
  else
    raise exception 'account_room: unknown list %', what;
  end if;
end $$;

-- What a resume save is checked against. The kinds are counted, which opens every resume, only for a new copy or one
-- changing kind.
create function public.resume_room(account uuid, resume text, kind text)
returns table (buried boolean, stored bigint, stored_kind text, total integer, samples integer, tailored integer)
language plpgsql volatile rows 1 set search_path = '' as $$
begin
  perform 1 from public.users u where u.id = account for no key update;
  if not found then return; end if;
  buried := coalesce((select s.deleted_resumes ? resume from public.user_settings s where s.user_id = account), false);
  select r.updated_at, r.data->>'source' into stored, stored_kind
    from public.resumes r where r.user_id = account and r.id = resume;
  select count(*) into total from public.resumes r where r.user_id = account;
  if stored is null or stored_kind is distinct from kind then
    select count(*) filter (where r.data->>'source' = 'sample'), count(*) filter (where r.data->>'source' = 'tailored')
      into samples, tailored from public.resumes r where r.user_id = account;
  end if;
  return next;
end $$;

-- Deletes a resume, one another request was just saving too; true when there was one to leave a tombstone for.
create function public.drop_resume(account uuid, resume text) returns boolean
language plpgsql volatile set search_path = '' as $$
begin
  perform 1 from public.users u where u.id = account for no key update;
  if not found then return false; end if;
  delete from public.resumes r where r.user_id = account and r.id = resume;
  return found;
end $$;

-- Leaves the newest `keep` extension tokens, so a new one fits under the cap; false: no such account.
create function public.trim_extension_tokens(account uuid, keep integer) returns boolean
language plpgsql volatile set search_path = '' as $$
begin
  perform 1 from public.users u where u.id = account for no key update;
  if not found then return false; end if;
  delete from public.extension_tokens t where t.id in (
    select o.id from public.extension_tokens o where o.user_id = account
    order by o.created_at desc, o.id desc offset keep
  );
  return true;
end $$;

-- The account's credit and what its unpaid checkouts since then would add.
create function public.credit_room(account uuid, since bigint)
returns table (balance integer, pending integer)
language plpgsql volatile rows 1 set search_path = '' as $$
begin
  perform 1 from public.users u where u.id = account for no key update;
  if not found then return; end if;
  return query select u.credit_cents, (
      select coalesce(sum(b.cents), 0)::integer from public.billing_log b
      where b.user_id = account and b.kind = 'topup_checkout' and b.done_at is null and b.at > since
    ) from public.users u where u.id = account;
end $$;

-- Only the server calls them; on Supabase the Data API roles get no right to.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.account_room(uuid, text, text), public.resume_room(uuid, text, text),
      public.drop_resume(uuid, text), public.trim_extension_tokens(uuid, integer),
      public.credit_room(uuid, bigint) from public, anon, authenticated;
  end if;
end $$;
