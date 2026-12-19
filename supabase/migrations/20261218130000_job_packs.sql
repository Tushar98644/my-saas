-- The packed job store (src/lib/job-feed/packs.ts, docs/database.md) replaces listings in this one migration, so
-- 500,000 jobs fit the owner's 200 MB (2026-12-18): one row per board part (up to 128 jobs, by id) instead of one row
-- per job. Every listing is copied into the packs, the search postings are built, and listings is dropped, all in
-- the deploy's one transaction. Ids, dedupe keys, history, saved jobs, applications and match events don't change:
-- they hold job ids and keys, never a listings row.
create table if not exists public.job_packs (
  board smallint not null,
  part smallint not null,
  -- The part's first id: a job is in the board's part with the greatest lo at or below its id.
  lo bigint not null,
  -- Jobs in the part, and a number that changes with every write of it (a decoded part is cached by it).
  n integer not null,
  -- The part's first leads jobs are the openings the build marked (codes.ts FLAG.lead), the rest after, each by id:
  -- the match scan unnests only those.
  leads smallint not null default 0,
  sig integer not null,
  -- A job in it waits for the match index build (a title's occupation newly read, a board renamed).
  dirty boolean not null default false,
  -- Hot arrays, one entry per job (copies too), leads first and each by id, read in SQL through packed_jobs.
  ids bigint[] not null default '{}',
  dedupes bigint[] not null default '{}',
  hashes integer[] not null default '{}',
  -- least(posted, seen): when the job came, as every reader counts it.
  posted integer[] not null default '{}',
  -- codes.ts FLAG (13 bits) | 8192 (packs.ts HOT_HYBRID) when the location says hybrid | family << 14 | level << 19
  -- | min_years << 22 (packs.ts hotFacts): one array for a scan to unnest, not four.
  facts integer[] not null default '{}',
  occ integer[] not null default '{}',
  city integer[] not null default '{}',
  -- Its opening's places (oplaces) when set, else its own.
  places text[] not null default '{}',
  -- Skill ids, one int2vector a job: a scan reads them as smallint[] without parsing text.
  skills int2vector[] not null default '{}',
  -- The stored company ("" is the board's own).
  company text[] not null default '{}',
  -- The location only when the match scan's regexes need it (no city, or it says hybrid), else "".
  location text[] not null default '{}',
  -- Its search words (normalize.ts searchText); "" for copies, general applications and jobs past 90 days.
  search text[] not null default '{}',
  -- An opening's copies' cities, space separated.
  copy_cities text[] not null default '{}',
  -- The part's: the titles (titles.id) of its jobs that have no vector code yet, which titles keeps
  -- (title-vectors.ts pruneTitles), and how many such jobs.
  title_ids bigint[] not null default '{}',
  uncoded smallint not null default 0,
  -- Jobs the last read missed (closed after two misses): a read that finds them again writes the board.
  missed smallint not null default 0,
  -- The soonest a job here says it closes (valid-through, minutes since 1970), 0 when none says.
  expires integer not null default 0,
  -- codes.ts hash32 of each link a job keeps as its own, once each: a pasted link finds its job by them.
  url_hashes integer[] not null default '{}',
  -- Every job's other fields (not the id, dedupe key or hash: the hot arrays hold those), in their order: 0x01 and
  -- Brotli'd columnar JSON written by the app, or 0x00 and plain JSON written here.
  cold bytea not null,
  primary key (board, part)
);

-- Every packed job as a row named as listings' were, for the readers that count or filter jobs in SQL. oplaces is
-- always "" (places holds it); location is kept only where the match scan's regexes need it; seen is posted.
create or replace view public.packed_jobs as
select p.board, j.id, j.dedupe, j.hash, j.posted, j.posted as seen, j.occ, j.city,
  ((j.facts >> 14) & 31)::smallint as family, ((j.facts >> 19) & 7)::smallint as level,
  ((j.facts >> 22) & 31)::smallint as min_years, j.facts & 16383 as flags, j.places, ''::text as oplaces,
  j.skills::smallint[] as skills, j.company, j.location, j.search, j.copy_cities
from public.job_packs p
cross join lateral unnest(p.ids, p.dedupes, p.hashes, p.posted, p.facts, p.occ, p.city, p.places, p.skills,
  p.company, p.location, p.search, p.copy_cities)
  as j(id, dedupe, hash, posted, facts, occ, city, places, skills, company, location, search, copy_cities);

-- Search postings: each word's openings as delta varints of their numbers, newest first; "#r" holds the remote ones,
-- "#n" how many and "#m<k>" the ids of numbers k*4096.. as 8-byte big-endian. Rebuilt whole in job_words_next.
create table if not exists public.job_words (
  word text collate "C" primary key,
  docs bytea not null
);
create table if not exists public.job_words_next (
  word text collate "C" primary key,
  docs bytea not null
);

-- A feed's post (Himalayas, Remote OK, ...) as Brotli bytes by job id, kept apart so a card never reads it; text
-- holds a post stored as text before 2026-12-16 (post-bytes.ts unpackPost reads it first).
create table if not exists public.job_posts (
  id bigint primary key,
  br bytea not null default '',
  text text not null default ''
);

alter table public.job_packs enable row level security;
alter table public.job_words enable row level security;
alter table public.job_words_next enable row level security;
alter table public.job_posts enable row level security;

alter table public.job_packs set (autovacuum_vacuum_scale_factor = 0.05);
-- The arrays the match scan unnests stay in the row (toasted last), so a scan reads no toast for them.
alter table public.job_packs alter column ids set storage main, alter column posted set storage main,
  alter column facts set storage main, alter column occ set storage main, alter column city set storage main,
  alter column places set storage main, alter column skills set storage main;
alter table public.job_posts set (autovacuum_vacuum_scale_factor = 0.05);

-- The search postings from packed_jobs (packs.ts buildWords): the openings a search shows (no copies or general
-- applications, never Himalayas', first seen within 90 days, `fresh` in minutes since 1970) numbered newest first.
create or replace function public.build_job_words(fresh integer) returns integer
language plpgsql set search_path = public as $$
declare words integer;
begin
  truncate public.job_words_next;
  insert into public.job_words_next (word, docs)
  with docs as (
    select l.id, l.flags, l.search,
      (row_number() over (order by least(l.posted, l.seen) desc, l.id) - 1)::int as doc
    from public.packed_jobs l join public.job_boards b on b.id = l.board
    where (l.flags & 18) = 0 and b.source <> 'himalayas' and least(l.posted, l.seen) >= fresh
  ),
  pairs as (
    select w as word, doc from docs, unnest(string_to_array(search, ' ')) w where w <> ''
    union all select '#r', doc from docs where (flags & 9) <> 0
  ),
  deltas as (
    select word, doc, doc - coalesce(lag(doc) over (partition by word order by doc), -1) - 1 as d from pairs
  )
  -- d as a little-endian base-128 varint (packs.ts readDocs); deltas stay under 2^28.
  select word, string_agg(case when d < 128 then set_byte('\x00'::bytea, 0, d)
      when d < 16384 then set_byte(set_byte('\x0000'::bytea, 0, (d & 127) | 128), 1, d >> 7)
      when d < 2097152 then set_byte(set_byte(set_byte('\x000000'::bytea, 0, (d & 127) | 128), 1,
        ((d >> 7) & 127) | 128), 2, d >> 14)
      else set_byte(set_byte(set_byte(set_byte('\x00000000'::bytea, 0, (d & 127) | 128), 1,
        ((d >> 7) & 127) | 128), 2, ((d >> 14) & 127) | 128), 3, d >> 21) end, ''::bytea order by doc)
  from deltas group by word
  union all
  select '#m' || (doc / 4096), string_agg(int8send(id), ''::bytea order by doc) from docs group by doc / 4096
  union all
  select '#n', int4send(count(*)::int) from docs;
  truncate public.job_words;
  insert into public.job_words select * from public.job_words_next;
  truncate public.job_words_next;
  select count(*)::int into words from public.job_words;
  return words;
end $$;

-- Every listing into the packs, as packs.ts packBoard would part them; cold as plain JSON, which the app re-encodes
-- (Brotli) the next time it writes the board (packs.ts reads both). A title's vector code goes along as base64.
do $$
begin
  if to_regclass('public.listings') is null then
    return;
  end if;
  set local statement_timeout = 0;
  insert into public.job_packs (board, part, lo, n, leads, sig, dirty, ids, dedupes, hashes, posted, facts, occ, city,
    places, skills, company, location, search, copy_cities, title_ids, uncoded, missed, expires, url_hashes, cold)
  with j as (
    select l.*, coalesce(nullif(l.title_text, ''), t.text, '') as ttext,
      coalesce(translate(encode(t.code, 'base64'), E'\n', ''), '') as tcode,
      l.location ~* '(^|[^[:alnum:]])hybrid($|[^[:alnum:]])' as hybrid, (l.flags & 4) <> 0 as lead,
      ((row_number() over (partition by l.board order by l.id) - 1) / 128)::smallint as part
    from public.listings l
    left join public.titles t on t.id = l.title
  ),
  cc as (
    select board, grp, string_agg(city::text, ' ' order by id) as cities
    from public.listings
    where (flags & 16) <> 0 and city > 0
    group by board, grp
  )
  select j.board, j.part, min(j.id), count(*)::int, (count(*) filter (where j.lead))::smallint, hashtext(j.board || ':' || j.part || ':' || count(*)),
    -- Every part waits for the first build, which settles each board as the app does (lead and copy marks, rules
    -- text the compact-jobs migration copied) and writes its cold as Brotli (match-index.ts).
    true,
    array_agg(j.id order by j.lead desc, j.id), array_agg(j.dedupe order by j.lead desc, j.id), array_agg(j.hash order by j.lead desc, j.id),
    array_agg(least(j.posted, j.seen) order by j.lead desc, j.id),
    array_agg((j.flags & 8191) | case when j.hybrid then 8192 else 0 end | (j.family::int << 14)
      | (j.level::int << 19) | (least(j.min_years, 31)::int << 22) order by j.lead desc, j.id),
    array_agg(j.occ order by j.lead desc, j.id), array_agg(j.city order by j.lead desc, j.id),
    array_agg(case when j.oplaces <> '' then j.oplaces else j.places end order by j.lead desc, j.id),
    array_agg(array_to_string(j.skills, ' ') order by j.lead desc, j.id)::text[]::int2vector[],
    array_agg(j.company order by j.lead desc, j.id),
    array_agg(case when j.city = 0 or j.hybrid then j.location else '' end order by j.lead desc, j.id),
    array_agg(j.search order by j.lead desc, j.id),
    array_agg(case when (j.flags & 32) <> 0 then coalesce(cc.cities, '') else '' end order by j.lead desc, j.id),
    coalesce(array_agg(distinct j.title) filter (where j.tcode = ''), '{}'),
    (count(*) filter (where j.tcode = ''))::smallint,
    (count(*) filter (where j.missed > 0))::smallint,
    coalesce(min(j.valid) filter (where j.valid > 0), 0),
    coalesce(array_agg(distinct ('x' || left(encode(sha256(convert_to(j.url, 'UTF8')), 'hex'), 8))::bit(32)::int)
      filter (where j.url <> ''), '{}'),
    '\x00'::bytea || convert_to(json_build_object(
      'v', 0,
      'posted', array_agg(j.posted order by j.lead desc, j.id),
      'seen', array_agg(j.seen order by j.lead desc, j.id),
      'valid', array_agg(j.valid order by j.lead desc, j.id),
      'grp', array_agg(j.grp order by j.lead desc, j.id),
      'occ', array_agg(j.occ order by j.lead desc, j.id),
      'level', array_agg(j.level order by j.lead desc, j.id),
      'family', array_agg(j.family order by j.lead desc, j.id),
      'minYears', array_agg(j.min_years order by j.lead desc, j.id),
      'flags', array_agg(j.flags order by j.lead desc, j.id),
      'missed', array_agg(j.missed order by j.lead desc, j.id),
      'city', array_agg(j.city order by j.lead desc, j.id),
      'ext', array_agg(j.ext order by j.lead desc, j.id),
      'title', array_agg(j.ttext order by j.lead desc, j.id),
      'location', array_agg(j.location order by j.lead desc, j.id),
      'places', array_agg(j.places order by j.lead desc, j.id),
      'oplaces', array_agg(j.oplaces order by j.lead desc, j.id),
      'company', array_agg(j.company order by j.lead desc, j.id),
      'url', array_agg(j.url order by j.lead desc, j.id),
      'facts', array_agg(j.facts order by j.lead desc, j.id),
      'skills', array_agg(array_to_string(j.skills, ' ') order by j.lead desc, j.id),
      'code', array_agg(j.tcode order by j.lead desc, j.id)
    )::text, 'UTF8')
  from j
  left join cc on cc.board = j.board and cc.grp = j.grp
  group by j.board, j.part;

  insert into public.job_posts (id, br, text)
  select id, post_br, post from public.listings where length(post_br) > 0 or post <> '';

  perform public.build_job_words((extract(epoch from now()) / 60)::int - 90 * 1440);

  drop table public.listings;
end $$;
