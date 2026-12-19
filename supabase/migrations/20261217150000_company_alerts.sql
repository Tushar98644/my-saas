-- Email alerts for new jobs at one company, for visitors with no account (src/lib/company-alerts). Double opt-in:
-- nothing but the confirmation email goes out until confirmed_at is set from its link. token is the random secret
-- in the confirm and unsubscribe links; unsubscribing deletes every row of the address. Rows never confirmed are
-- deleted after 7 days by the daily run. Times are epoch ms; sent_at is the last digest that listed this company.
create table if not exists public.company_alerts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  company text not null,
  locale text not null,
  token text not null,
  created_at bigint not null,
  confirmed_at bigint,
  sent_at bigint,
  constraint company_alerts_email_company_key unique (email, company),
  constraint company_alerts_token_key unique (token)
);

create index if not exists company_alerts_confirmed_idx
  on public.company_alerts (email)
  where confirmed_at is not null;

alter table public.company_alerts enable row level security;
