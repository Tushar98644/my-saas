-- Where an account first came from, read from the otto_src cookie (src/lib/analytics/signup-source.ts) and written once when its users row is created (src/lib/users.ts ensureUser): the first page's path, the referring site's host, and utm_source, utm_medium, utm_campaign and ref if the landing address had them. Never the full address or anything about the person. Nullable: accounts from before this, and visitors who refuse tracking or arrive with no cookie, have none.
alter table public.users
  add column if not exists signup_path text,
  add column if not exists signup_referrer text,
  add column if not exists signup_utm_source text,
  add column if not exists signup_utm_medium text,
  add column if not exists signup_utm_campaign text,
  add column if not exists signup_ref text;
