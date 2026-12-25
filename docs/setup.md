# Setup: put Otto Sensei online

Step by step, from nothing to a live app. Do the steps in order. About an hour, most of it waiting
for DNS and Google.

You will end up with:

```
Browser → Vercel (app, US East iad1) → Supabase (database + sign-in, US East)
                                     → Resend (sign-in emails, through Supabase)
                                     → Google (sign-in), OpenRouter (AI), Dodo Payments (payments)
```

What you need: accounts at vercel.com, supabase.com, resend.com (plus a domain you can add DNS
records to), console.cloud.google.com, openrouter.ai and dodopayments.com (test mode first; the same
account goes live once Dodo verifies it). On your laptop: `bun` and the Vercel CLI
(`bun add -g vercel`).

All commands run in this folder (`projects/resume-app/web`).

---

## 0. Local development (no setup)

```bash
bun install
bun dev            # http://localhost:3000
```

Sign in with any email address: no email is sent, the sign-in form shows
"Dev mode: your code is 123456". Type it and you're in. Plans, usage, resume backups, applications
and the "Upgrade" button (mock billing) all work.

- Everything is stored in the `.pglite/` folder, a real Postgres in a folder, created and migrated
  on the first request. Delete the folder to start over.
- New migration files are applied when `bun dev` starts, not while it runs. After pulling new
  files into `supabase/migrations/`, stop `bun dev` and start it again.
- `bun dev` stays local even after step 5 puts Supabase values in `.env.local`, so test accounts
  never land in the real database.
- To try real email codes and Google sign-in on your laptop (after steps 2 to 8), run
  `DEV_AUTH=supabase bun dev`. That uses the Supabase keys and `DATABASE_URL` from `.env.local`.
- Production never uses dev codes or `.pglite/`, whatever variables are set.
- **Jobs tab with real jobs locally.** The daily cron doesn't run on your laptop, so fill
  `.pglite/` with a sample once (it reads the same public job APIs, at the same polite pace):

  ```bash
  # stop bun dev first: only one process may open .pglite/
  bun scripts/jobs/jobs-ingest.ts              # 10 company boards + Himalayas + Remote OK, about 30 s
  bun scripts/jobs/jobs-ingest.ts --limit 40   # more boards
  bun dev                                 # then open /dashboard/jobs and /jobs
  ```

  Running it again the same day only reads boards it hasn't read in 20 hours.

---

## 1. Link the folder to Vercel

```bash
vercel login
vercel link
```

`vercel link` asks a few questions. Answer: set up the project **yes**, your own team, link to an
existing project **no**, name **otto-sensei**, code directory **./** (this folder).

The functions region is already set to **iad1** (US East, Washington DC) in `vercel.json`, next to
the Supabase database. Nothing to click.

> Deploying from GitHub instead of the CLI? In Vercel's project settings set **Root Directory** to
> `projects/resume-app/web`.

---

## 1b. Lock the account before the domain points at it

A new Vercel account starts with none of these. The rules in `vercel.json` come along by themselves: the refusals, and the human check for a Chrome older than version 150 (a scraper keeps the name it was written with; raise the number about twice a year, to ten versions behind the newest).

**First `STATIC_FILES_URL`** ([static-files.md](static-files.md)): until scripts and styles come from the bucket one page is
many requests, and the limits below would refuse people after a page or two.

1. **Plan:** Pro. Hobby is for personal, non-commercial sites, stops the whole site for 30 days past a limit, and has one rate
   limit rule. On Pro turn on **Flat Rate CDN** (Settings → Billing): "a one-day traffic spike doesn't change your bill".
   Switch **Observability Plus** off there: it is on by default and costs $1.20 for each million events.
2. **Spending stop:** Settings → Billing → Spend Management → **Team** budget of $20 with **Pause production deployments** on (without it
   a budget only sends notices) and the 50% and 75% notices on. The pause also stops the payment webhook: resume the same day.
3. **Firewall rules, in this order.** On a normal day only the limits per visitor are on (1, 5 to 9, 11). Rules 2 to 4 count
   everybody with the same kind of browser together, so they stay **switched off** until an attack from many addresses. Set each to
   **Log** for a day, look at what it would have refused, then switch it on. Counted per Vercel region; refused visits are not
   counted as CDN requests.

   | #   | Rule                                                                                                                                                                                                                                                                                                                                            | Counts by | In 10 minutes | Then                                                                                                          |
   | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------- | ------------------------------------------------------------------------------------------------------------- |
   | 1   | Tools seen attacking us: user agent and JA4 **together**, never a JA4 alone (every new Chrome shares one)                                                                                                                                                                                                                                       |           |               | Deny                                                                                                          |
   | 2   | (off) Pages: not `/api/`, `/auth`, `/login`, `/dashboard`, `/studio`, `/account` or a file; not Googlebot or bingbot, which can't pass a check                                                                                                                                                                                                  | JA4       | 60            | Challenge                                                                                                     |
   | 3   | (off) The same paths, everybody                                                                                                                                                                                                                                                                                                                 | JA4       | 200           | 429                                                                                                           |
   | 4   | (off) `/api/` but for `/api/billing/webhook`, `/api/cron/`, `/api/mcp`                                                                                                                                                                                                                                                                          | JA4       | 400           | 429                                                                                                           |
   | 5   | A flood, five times past any person: the same paths as 7                                                                                                                                                                                                                                                                                        | IP        | 600           | On Pro blocked for 1 hour, else 429; leave Googlebot and bingbot out (a block answers 403, which drops pages) |
   | 6   | The same paths without the `otto_si` cookie: signed out, the busiest person makes about 60. Not `/login`, `/auth`, `/api/auth`, `/api/extension/`, `/api/billing/webhook`, `/api/cron/` or the links in our emails, so that an office past it can still sign in. Anyone can send that cookie: this sorts honest visitors, 5 and 7 hold the rest | IP        | 80            | 429                                                                                                           |
   | 7   | Everything but `/api/mcp`. The busiest person makes about 100; an office of several editors may need 240                                                                                                                                                                                                                                        | IP        | 120           | 429                                                                                                           |
   | 8   | `/api/mcp`, whose callers share a few addresses. Every refusal of ours there is still a function run                                                                                                                                                                                                                                            | IP        | 300           | 429                                                                                                           |
   | 9   | `/api/import`, `/api/check`, `/api/transcribe`                                                                                                                                                                                                                                                                                                  | IP        | 40            | 429                                                                                                           |
   | 10  | Emergency, switched off: every path without the `otto_si` cookie, but for sign-in, the webhook, cron, email links, the extension, `/api/mcp`, robots and sitemaps; not Googlebot or bingbot, which can't pass a check                                                                                                                           |           |               | Challenge                                                                                                     |
   | 11  | **Last**, because a bypass skips every rule after it: `/api/`, `/sitemap`, `/robots.txt`, `/llms`, and paths ending in `.txt`, `.xml` or `.md`                                                                                                                                                                                                  |           |               | Bypass                                                                                                        |

   Rule 7 from the command line. A new rule is on at once: add `--no-enable` for 2, 3, 4 and 10.

   ```bash
   vercel firewall rules add "Every visitor" \
     --condition '{"type":"path","op":"re","neg":true,"value":"^/api/mcp"}' \
     --action rate_limit --rate-limit-window 600 --rate-limit-requests 120 --rate-limit-keys ip
   vercel firewall publish
   ```

   Vercel's guide doesn't say in words that a visit under one rule's limit goes on to the next. Check it once: with 7 on Log, its
   count must move for visits 6 let through.

   **Allow list for self-named bots**, one more group in rule 1: refuse when the path does not match `openPaths`, the user agent
   matches `botWords`, does not match `allow` and does not contain `notPeople`. The four patterns are in
   `docs/firewall-allow-list.json` and tested in `src/tests/firewall-rules.test.ts`: change the file and the rule together.
   Only search engines with visitors in our markets, AI assistants' search and question fetchers, link previews and our own tools
   are on it. The robots file stays open to every name: Google's crawlers share one copy of it, and a refusal reads as "no rules".
   Since 25 December 2026 it also holds Yandex's search crawlers, Seznam, Naver's Yeti, Mistral's search index and Amazon's
   search crawler: Vercel knows each by its network, and the daily IndexNow call invites the first three. The IndexNow key file
   (32 hex characters, `.txt`) is an open path for the same reason. Baidu, Petal, Sogou and ExaUser stay refused on purpose.

   **Icon files skip the bot check.** The bypass rule's path also lists `favicon.ico`, `icon.svg` and `apple-icon`: several
   icon fetchers (DuckDuckGo's among them) cannot be verified by Vercel and would otherwise get the human check on a picture.

   **Pages we ask other sites to link to skip the bot check.** Since 25 December 2026 the bypass rule's path also lists the
   home page, `/startup-jobs`, `/visa-sponsors`, `/jobs/visa-sponsorship`, `/free-tools`, `/resume-checker`,
   `/is-this-job-a-scam`, `/job-post-checker`, `/startup-hiring-report` with its `data.csv`, `/students` and the pictures under
   `/brand/`. Schools and list keepers test a link with a small program before they add it, and that program got the human
   check. All of these are stored pages, so the address's filters change nothing in the answer. The per-address limit and the
   refusals of rule 1 still come first: a checker that names itself as a bot and is not on the allow list is still refused.

Never let a search engine skip the limits by name: anyone can write "Googlebot", and Microsoft's network number (AS8075) also
holds GitHub's free runners. Real crawlers have fingerprints of their own, so visitors never use up their number.
Answer 429, not 403: search engines slow down on the first and drop pages on the second.

**Google's and Bing's own crawler addresses are left out of rule 7** (since 25 December 2026): the limit had answered the
real Googlebot with 429. The rule has three more conditions, each negated: the address is
one of Google's ranges (`developers.google.com/static/crawling/ipranges/common-crawlers.json`, 59 after joining
neighbours), one of Bing's (`bing.com/toolbox/bingbot.json`, 29), or matches one pattern over both, a second net. An
address can't be copied the way a name can. Read both lists again when Search Console's crawl report shows "Other client
error (4XX)" rising. Our own limit for pages made on request checks a search engine by its address's name first
(`src/lib/limits/search-engine.ts`) and gives it 300 pages a minute.

4. **Bot Protection:** Challenge (rule 11 lets the daily run, the webhook, AI apps and IndexNow skip it).
5. **The project's own `vercel.app` address**: **Settings** → **Domains** → redirect it to `www.ottosensei.com` (308).
6. **The old project**: disconnect it from GitHub, or each push also builds there and migrates the same database.
7. **The data domain** (Cloudflare → Security rules), for `data.ottosensei.com`:
   - Block a query string on any path that doesn't start with `/pages/`: each one misses the kept copy and reads R2 again. Never on
     `/pages/`: Vercel passes a visitor's `?utm_source=` or `?code=` on to it.
   - Limit `/v/` paths with `/answers/` in them to 60 requests in 10 seconds per address. Never `/pages/` or `/_next/`: the first is
     asked by Vercel's addresses for everybody, the second is many files a page.
   - Notifications → **R2 usage**: tell the owner before the free reads of the month (10 million) are gone.
8. **The guard**, once the site is live: a small program that checks the traffic every 5 minutes and every limit once a day
   ([guard.md](guard.md), about half an hour).

**Once a week** look at Usage. Requests are covered by the Flat Rate CDN's tier, so the spending stop doesn't see them. A single spike
changes nothing; a month past 1 million requests moves the plan up a tier ($20) from the next one.

---

## 2. Create the Supabase project

1. Go to supabase.com/dashboard, click **New project**.
2. **Name:** `otto-sensei`. **Database password:** click **Generate a password** and save it in your
   password manager. **Region:** **East US (North Virginia)**. Click **Create new project**.
3. Wait about two minutes until the project says it's ready.

> Free projects pause after a week with no visitors. Upgrade to Pro before launch, or open the
> dashboard and click **Restore** if it pauses.

---

## 3. Copy five values from Supabase

| Variable                               | Where to find it in the Supabase dashboard                                                                                                                               |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`                         | **Connect** (top of the page) → **Connection String** → Method **Transaction pooler** (port **6543**). Copy it and replace `[YOUR-PASSWORD]` with the database password. |
| `DIRECT_DATABASE_URL`                  | Same dialog, Method **Session pooler** (port **5432**). Replace `[YOUR-PASSWORD]` again.                                                                                 |
| `NEXT_PUBLIC_SUPABASE_URL`             | **Connect** → **App Frameworks** (pick Next.js) → the `..._SUPABASE_URL` line. Looks like `https://abcdefgh.supabase.co`.                                                |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Project Settings** → **API Keys** → **Publishable key** (`sb_publishable_...`).                                                                                        |
| `SUPABASE_SECRET_KEY`                  | **Project Settings** → **API Keys** → **Secret keys**. Click **Create new secret key** if there is none, then reveal and copy it (`sb_secret_...`).                      |

- Use the **Session pooler**, not "Direct connection", for `DIRECT_DATABASE_URL`: the direct one
  only works over IPv6, which many home networks don't have.
- If your password has `@ : / ? #` in it, URL-encode those characters, or generate one with
  letters and digits only.
- The secret key can delete any account. It only ever goes in `SUPABASE_SECRET_KEY`, never in a
  variable that starts with `NEXT_PUBLIC_`.
- Older projects show **anon** and **service_role** keys instead. They work too: use the names
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`.

---

## 4. Put the values into Vercel

Each command asks you to paste the value. Production first:

```bash
vercel env add DATABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY production
vercel env add SUPABASE_SECRET_KEY production
vercel env add NEXT_PUBLIC_APP_URL production      # https://otto-sensei.vercel.app, or your domain
```

Then the same five for **development**, plus the migration URL, so step 5 can bring them to your
laptop (`DIRECT_DATABASE_URL` is only used there, never by the live app):

```bash
vercel env add DATABASE_URL development
vercel env add NEXT_PUBLIC_SUPABASE_URL development
vercel env add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY development
vercel env add SUPABASE_SECRET_KEY development
vercel env add NEXT_PUBLIC_APP_URL development     # http://localhost:3000
vercel env add DIRECT_DATABASE_URL development
```

Want preview deployments to sign in too? Repeat the first list with `preview`.

**Optional, instead of typing them:** Supabase can push its values into Vercel for you. In the
Supabase dashboard: **Project Settings** → **Integrations** → **Vercel** → connect your Vercel
account and pick the `otto-sensei` project. It sets the Marketplace names (`POSTGRES_URL`,
`POSTGRES_URL_NON_POOLING`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
`SUPABASE_SECRET_KEY`, ...). The app accepts those names too, so pick one way, not both. You still
add `NEXT_PUBLIC_APP_URL` yourself.

---

## 5. Pull the values to your laptop and create the tables

> **Usually nothing to do here (owner's choice, 2026-11-08):** every production deploy creates and
> updates the tables itself. vercel.json's build command runs `bun scripts/db/migrate.ts --deploy`
> after `next build` succeeds, using the database URL the Supabase integration put in Vercel. Preview
> builds and builds without a database skip it. The steps below are only for running it by hand.

`vercel env pull` replaces `.env.local`, which holds your OpenRouter key today. Back it up first:

```bash
cp .env.local .env.local.backup
vercel env pull .env.local
```

If `OPENROUTER_API_KEY` isn't in Vercel yet (step 9), copy its line from `.env.local.backup` back
into `.env.local`. (`bun dev` keeps using the local `.pglite/` database; see step 0.)

Now create the tables (Bun reads `.env.local` on its own):

```bash
bun scripts/db/migrate.ts --status   # shows what it would do, changes nothing
bun scripts/db/migrate.ts
```

On a new database you should see one `done ...` line per file in `supabase/migrations/` (twelve
today: `init`, `share_links`, `feedback_referrals`, `notifications`, `work_profile`,
`application_prep`, `follow_up_dates`, `max_plan`, `plan_interval`, `jobs`, `portfolios`,
`portfolio_templates`) and `Applied 12 migrations.` Running it again prints `Up to date.` It records
what ran in `supabase_migrations.schema_migrations`, the same table the Supabase CLI uses. Run it again whenever a new file appears in `supabase/migrations/`, before
deploying the code that needs it.

Every table has Row Level Security on with no policies. That is on purpose: the app talks to the
database only from its server, so the public Supabase API (the publishable key) can't read or
write any of it.

---

## 6. Sign-in emails: Resend through Supabase

Supabase sends the 6-digit codes. Its built-in mailer only reaches your own team and a few emails
an hour, so it must send through Resend.

**6a. Resend**

1. resend.com → **Domains** → **Add Domain** → your domain (for example `ottosensei.com`). Add the
   DNS records it shows at your domain registrar, then click **Verify**. Wait until it says
   **Verified**.
2. **API Keys** → **Create API Key** → name `supabase-smtp`, permission **Sending access**, your
   domain. Copy the key (`re_...`). You only see it once.

**6b. Supabase SMTP** (Supabase dashboard → **Authentication** → **Emails** → **SMTP Settings**)

1. Turn on **Enable custom SMTP**.
2. **Sender email:** `login@yourdomain.com`. **Sender name:** `Otto Sensei`.
3. **Host:** `smtp.resend.com`. **Port:** `465`. **Username:** `resend`. **Password:** the Resend
   API key from 6a.
4. Click **Save changes**.

**6c. Sending limit** (**Authentication** → **Rate Limits**): set **Rate limit for sending emails**
to `30` emails per hour, then **Save**. The app also limits each address to 5 codes an hour,
each IP to 10 a day, and everybody together to 60 a day (`EMAIL_LIMITS`), all but the first 20 behind a
human check when step 10d is done.

**6d. The email sign-in itself** (**Authentication** → **Sign In / Providers**)

1. **User Signups:** **Allow new users to sign up** on.
2. Open **Email**: **Enable Email provider** on. **Email OTP Expiration:** `600` (seconds; the app
   tells people codes last 10 minutes). **Email OTP Length:** `6`. **Save**.

**6e. The email text** (**Authentication** → **Emails** → **Templates**)

New people get the **Confirm signup** email, returning people the **Magic Link** email, so change
**both** to send the code instead of a link. Paste exactly this into each:

Subject:

```
Your Otto Sensei code: {{ .Token }}
```

Body (Source / HTML):

```html
<div
  style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#12241d;max-width:480px"
>
  <img
    src="{{ .SiteURL }}/email/otto-head.png"
    width="48"
    height="48"
    alt="Otto"
    style="display:block;margin:0 0 16px;border:0"
  />
  <p style="margin:0 0 8px">Your Otto Sensei code is</p>
  <p style="margin:0 0 16px;font-size:32px;font-weight:700;letter-spacing:6px">{{ .Token }}</p>
  <p style="margin:0 0 16px">It expires in 10 minutes.</p>
  <p style="margin:0;color:#475850;font-size:14px">
    If you didn't ask for this, you can ignore this email.
  </p>
</div>
```

Click **Save** on each. The template must contain `{{ .Token }}` and no `{{ .ConfirmationURL }}`:
the app has no page for email links. `{{ .SiteURL }}` is the Site URL from step 7, so Otto's head
(`public/email/otto-head.png`, a PNG because email apps don't show SVG) loads from the live app.
Already pasted the older template? Paste this one again to add his head.

**Other languages.** Instead of pasting, `SUPABASE_ACCESS_TOKEN=<a personal access token> bun
scripts/assets/email-templates.ts --apply` writes both templates with a block per language (Spanish,
Portuguese, French, German; English for everyone else), picked by the account's `otto_locale` (see
`docs/i18n.md`). Without `--apply` it only shows what is saved.
Both templates were set this way on 2026-11-25 (pasted in the dashboard, no token): keep the subject
within Supabase's 255-character limit (`compactSubject()` in `src/features/auth/lib/code-email.ts`).

---

## 7. Where sign-in may send people back

Supabase dashboard → **Authentication** → **URL Configuration**:

1. **Site URL:** your live address, for example `https://otto-sensei.vercel.app`. **Save**.
2. **Redirect URLs** → **Add URL**, add both:
   - `https://otto-sensei.vercel.app/**` (your live address followed by `/**`)
   - `http://localhost:3000/**`

Google sign-in comes back to `/auth/callback?next=...`. An address that isn't on this list makes
Supabase send people to the Site URL instead, signed out.

> Google sign-in always returns to `NEXT_PUBLIC_APP_URL` (the live address), so on a preview
> deployment use the email code. It works everywhere.

---

## 7b. Faster page loads: asymmetric JWT signing keys

Every dashboard page checks the sign-in in `src/proxy.ts` with `getClaims()`. With the old shared
JWT secret that is a call to Supabase on every page; with an asymmetric signing key it is checked
on our own server against Supabase's public key, with no call. No code change is needed. API calls
still ask Supabase once each (`getUser()`), so a signed-out session stops at once.

Supabase dashboard → **Project Settings** → **JWT Keys** (JWT signing keys):

1. Click **Migrate JWT secret**. The old secret is imported and a new asymmetric key waits as
   standby. Nothing changes for anyone yet.
2. Click **Rotate keys**. New sign-ins and refreshes get tokens signed with the new key; tokens
   already handed out keep working until they expire, so nobody is signed out. The app never
   checks tokens against the old secret itself, and it has no Edge Functions.
3. Optional, at least 1 hour 15 minutes later: move the old secret to **Previously used**, then
   **Revoke** it. First check **Project Settings** → **API Keys**: the app must be on the
   **Publishable** and **Secret** keys (`sb_publishable_...`, `sb_secret_...`, see step 3). The old
   **anon** and **service_role** keys are signed with the old secret and stop working once it is
   revoked; turn them off there first and watch their "last used" time.

Changes on that page take about 5 minutes to settle.

---

## 8. Google sign-in

**8a. Google Cloud** (console.cloud.google.com)

1. Project picker (top left) → **New project** → name `Otto Sensei` → **Create**, then select it.
2. Search for **Google Auth Platform** and open it. Click **Get started** if asked.
3. **Branding:** App name `Otto Sensei`, your support email, App home page
   `https://otto-sensei.vercel.app`, Privacy policy `https://otto-sensei.vercel.app/privacy`,
   Terms of service `https://otto-sensei.vercel.app/terms`. **Authorized domains:** add your app's
   domain (for example `vercel.app` or `ottosensei.com`) and `supabase.co`. Developer contact: your
   email. **Save**.
4. **Audience:** User type **External**. Click **Publish app** so anyone can sign in (in "Testing"
   only listed test users can).
5. **Data Access** → **Add or remove scopes:** tick `.../auth/userinfo.email`,
   `.../auth/userinfo.profile` and `openid`. **Update**, then **Save**. These are basic scopes, so
   no Google review is needed.
6. **Clients** → **Create client**:
   - **Application type:** Web application. **Name:** `Otto Sensei web`.
   - **Authorized JavaScript origins:** `https://otto-sensei.vercel.app` and `http://localhost:3000`.
   - **Authorized redirect URIs:** `https://<project-ref>.supabase.co/auth/v1/callback`. Copy the
     exact value from Supabase: **Authentication** → **Sign In / Providers** → **Google** →
     **Callback URL (for OAuth)**.
   - **Create**. Copy the **Client ID** and **Client secret**.

**8b. Supabase** (**Authentication** → **Sign In / Providers** → **Google**)

1. Turn on **Enable Sign in with Google**.
2. **Client IDs:** paste the Client ID. **Client Secret (for OAuth):** paste the secret.
3. **Save**.

Someone who first used an email code and later uses Google with the same address lands in the
same account: Supabase links them because Google has verified the address.

---

## 9. AI: OpenRouter

1. openrouter.ai → **Credits** → add $10 to start.
2. openrouter.ai/keys → **Create Key** → name `otto-sensei`, **Credit limit** `$5`, reset **daily** (the most
   a bad day can cost; without a reset, ordinary use reaches the limit one day and AI stops for paying customers). Free accounts together
   stop at 500 AI calls a day before that (`FREE_AI`). Copy the key.
3. Add it to Vercel:

   ```bash
   vercel env add OPENROUTER_API_KEY production
   vercel env add OPENROUTER_API_KEY development
   ```

`AI_MODEL` and `AI_STRUCTURE_MODEL` are optional; both default to `z-ai/glm-5.3-flash`. After
changing one, check quality and cost with `bun scripts/checks/ai-smoke.ts` (a few cents).

---

## 10. Payments: Dodo Payments

Dodo Payments is the merchant of record (our online reseller): it runs the checkout page, charges
the card, adds sales tax or VAT, sends receipts and invoices, and hosts the customer portal.
Checkout is Dodo's own hosted page: the app asks Dodo for a checkout link and sends the buyer
there, so no payment script ever runs on our site. Dodo sends the buyer back to
`/api/billing/return`, which drops the email and ids Dodo adds to the address and opens
`/account?checkout=success` (or `checkout=cancelled`). The app only stores the plan its webhooks
report.

**What's free and what's paid.** There is one paid plan, Pro, sold for 1 week, 1 month or 3 months.
Prices and limits are in `src/config/plans.ts`. Free has job search, the recruiter view, editing, PDF
downloads, the application tracker, a few job matches a day, and a small monthly allowance of tailored
versions and line fixes. Apply links, founder details and every other AI feature are Pro; Free saves 10 jobs.
There is no trial. Max and yearly plans are no longer sold: steps below that test Max apply only if it is sold again.

**Test mode first.** One Dodo account has two modes, **test** and **live**, switched with the
**Live Mode** toggle in the dashboard sidebar. Products, API keys and webhook endpoints belong to
one mode (a product copied to live gets a new id). Test keys (`dodo_test_...`) only work on
`test.dodopayments.com`, live keys (`dodo_live_...`) only on `live.dodopayments.com`. The business
profile, bank account and verification are shared. Do steps 1 to 11 in test mode; step 12 goes
live.

**1. Account.** Sign up at dodopayments.com and pick the account type that matches you:
**Individual** (an Indian individual must give a PAN) or **Registered Entity** (a sole proprietor
with a GSTIN registers as one). The payout bank account's holder must match it. Then set the brand:
**Settings** → **Business** → **Brands** → the brand's **...** → **Edit**: brand name `Otto Sensei`,
support email `hello@ottosensei.com`, the logo. In the business profile set the statement
descriptor, for example `DODOPAY_OTTOSENSEI` (Dodo's default is `DODOPAY_` plus up to 14 letters of
the business name; the pricing page tells buyers their statement starts with `DODOPAY`).

**2. Dashboard settings.** Dodo keeps these in the dashboard only, so no test or script can check
them. Walk this list in test mode now and again in live mode (step 12); `scripts/billing/dodo-setup.ts`
prints the same list.

| Where                                                              | Setting                                                                                                                                                   | Why                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Settings** → **Pricing**                                         | **Adaptive Currency** off                                                                                                                                 | Buyers pay the USD price plus tax, as the pricing page says, with no 2-4% currency fee on top.                                                                                                                                                                                       |
| **Settings** → **Subscriptions** (customer portal)                 | **Allow Cancellation at Next Billing Date** on. **Allow Immediate Cancellation**, **Allow Subscription Updates** and **Allow Subscription Pause** off     | The terms promise the plan lasts to the end of the paid period. Plan changes happen in the app, and the app can't resume a pause.                                                                                                                                                    |
| **Settings** → **Subscriptions**                                   | **Allow Multiple Subscriptions** off                                                                                                                      | A second subscription fails with `CUSTOMER_HAS_EXISTING_SUBSCRIPTION` instead of charging twice. Checkout links can't be cancelled and stay payable for 24 hours.                                                                                                                    |
| **Settings** → **Subscriptions**                                   | **Subscription Grace Period** on, **3 days**, ending in **on hold**; **Payment Retries** on                                                               | A failed renewal keeps the plan for 3 days (`past_due`) while Dodo retries. After that the subscription is on hold and the account is on Free until the card is fixed.                                                                                                               |
| **Settings** → **Communication** → **Email** → **Customer Emails** | Keep Payment Succeeded, Subscription Plan Changed, Refund Successful, Subscription Cancelled, Subscription Set to Cancel and Upcoming Renewal Reminder on | These are Dodo's to send: the app sends no payment emails.                                                                                                                                                                                                                           |
| Disputes                                                           | **Visa RDR** on (the default, $100 threshold)                                                                                                             | Visa disputes of $100 or less (every price we have) are refunded automatically: an $18 fee instead of a $30 chargeback, and the chargeback rate stays under the 0.5% at which Dodo can end the account. They arrive as `dispute.lost` with `is_resolved_by_rdr`, which the app logs. |

Payment Failed and Subscription Renewal Failed emails are off by default. Turning them on tells
buyers to fix their card during the grace days; that is the owner's call.

**3. API keys.** **Developer** → **API Keys** → **Create New Key**, in the mode you are in. Each key
gets None, Read or Write per resource. Copy it at once: Dodo shows it only once. Leave the IP
allowlist empty: Vercel's outgoing addresses change.

- `otto-sensei-setup`: **Write** on Products and Webhooks. Only for `scripts/billing/dodo-setup.ts` on your
  laptop (step 4); never put it in Vercel.
- `otto-sensei`, the app's key (`DODO_API_KEY`), with only these:

| Resource          | Access | Used for                                                                                                                                  |
| ----------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Checkout Sessions | Write  | Creating each checkout link                                                                                                               |
| Subscriptions     | Write  | Finding live subscriptions, cancelling on account deletion                                                                                |
| Refunds           | Write  | Refunding the charges of a subscription paid for an account already deleted                                                               |
| Customers         | Read   | The same-email lookup and the **Manage billing** portal link                                                                              |
| Payments          | Read   | Finding the payments to refund for a deleted account; the account page's billing history and invoice PDFs (`GET /invoices/payments/{id}`) |
| Products          | Read   | The catalog check (step 8)                                                                                                                |
| Disputes          | Read   | Reading disputes; the app only logs dispute webhooks today                                                                                |
| Discounts         | Read   | Checking a launch code (`GET /discounts/code/{code}`) for the pricing page and before it goes on a checkout                               |

The portal link is a POST under Customers. If **Manage billing** says "payments aren't set up right
on our side" (Dodo answered `INSUFFICIENT_PERMISSION`), give Customers **Write** too.

**4. Products and webhook: the setup script.** Put the setup key in a local file (git ignores every
`.env*` file except `.env.example`, and `vercel --prod` leaves it out):

```bash
# .env.dodo.local
DODO_ENVIRONMENT=test
DODO_SETUP_API_KEY=dodo_test_...
# DODO_SETUP_APP_URL=https://www.ottosensei.com   (the default; it must be https)
```

Then run `bun --env-file=.env.dodo.local scripts/billing/dodo-setup.ts`. It:

- refuses a key that isn't `dodo_test_...` or `dodo_live_...`, a key from the other mode than
  `DODO_ENVIRONMENT`, and an app address that isn't https;
- finds our products by their `otto_plan` and `otto_interval` metadata, creates any that is missing, and updates one that drifted from the spec (the id stays; existing
  subscriptions keep their old price);
- creates the webhook endpoint `<app address>/api/billing/webhook` (or turns it back on, or fixes
  its event list), reads its secret and checks that it starts with `whsec_`;
- writes `DODO_ENVIRONMENT`, the `DODO_*_PRODUCT_ID` values and `DODO_WEBHOOK_SECRET` into the
  same file (mode 600), each as soon as it is known, and prints ids only, never a key or a secret;
- prints the dashboard checklist (step 2) and the next steps.

Running it again finds everything instead of making it twice. Exit code 2 means a product still
doesn't match after the update: read its `warning` lines. For live (step 12) use
`.env.dodo.live.local` with `DODO_ENVIRONMENT=live` and a live setup key, so the test values stay
usable.

The products, all in USD with tax added on top (not tax-inclusive), tax category SaaS, no
purchasing-power pricing, discounts or add-ons, and a 20-year subscription period (Dodo ends a
subscription when its period runs out, so it gets the longest one):

| Variable                               | Product                   | Bills every |
| -------------------------------------- | ------------------------- | ----------- |
| `DODO_PRO_MONTH_PRODUCT_ID` (required) | Otto Sensei Pro, 1 month  | 1 month     |
| `DODO_PRO_WEEK_PRODUCT_ID`             | Otto Sensei Pro, 1 week   | 1 week      |
| `DODO_PRO_3MONTH_PRODUCT_ID`           | Otto Sensei Pro, 3 months | 3 months    |

Each product's price is `PRICES_USD` in `src/config/plans.ts`.

- No product may have trial days or a trial charge: the catalog check (step 8) fails on either, and the webhook
  gives no Pro for a subscription still in an unpaid trial.
- Each option shows on the pricing page, the upgrade dialog and the account page only while its id
  is set (the month product is required). The webhook maps each product
  id to its plan and billing period, which sets the allowance, so no two variables may hold the
  same id.
- The app shows `PRICES_USD` from `src/config/plans.ts`; Dodo charges what the product says. Change
  both together: edit `plans.ts`, run the setup script again (it updates the products in place),
  then redeploy.
- Cancelling needs no code: the portal cancels at the next billing date (step 2), so someone who
  cancels keeps what they paid for. The app itself cancels at once only when an account is deleted.

**Launch codes.** A launch (Product Hunt, Reddit, a newsletter) gets its own Dodo discount code and
a link such as `https://ottosensei.com/pricing?code=PRODUCTHUNT`. Create the code in Dodo's
discounts: the percentage or USD amount, the subscription cycles, an expiry and a usage limit if
you want them, and the products it is restricted to (`restricted_to`; none means every plan). The app hard-codes none of it. The app's key needs **Discounts** read (table above):
without it no code shows and every checkout opens without one.

- Any page opened with `?code=` keeps the code (letters and digits, 3 to 32) in the `otto_promo`
  cookie for 14 days; the address stays as it is (`src/proxy.ts`, `src/features/billing/lib/promo-code.ts`).
- The pricing page shows one line about it, built only from Dodo's answer
  (`GET /api/billing/promo?code=`, cached 5 minutes): the saving, the plans it covers, how many
  billing periods, any cap, who may use it, and the expiry. A code Dodo doesn't know, or one
  expired, used up, not started yet or only for named customers, shows nothing.
- At checkout the app looks the code up again and sends it as `discount_codes` only when it covers
  that checkout's product, and adds `promo` to the metadata. `allow_discount_code` stays off, so
  the buyer still can't type or remove a code, and one code at most goes on a checkout: nothing
  stacks (invite bonuses are usage, not money off).
- If Dodo refuses the checkout with the code (a cart below its minimum, say), the app logs
  `billing.promo_refused` and opens the same checkout without it.
- PostHog gets `promo_applied` (code, plan, period) when a checkout opens with the code, and
  `checkout_completed` carries `promo` once it is paid, so each launch's paid users can be counted.

**5. The webhook endpoint** (made by step 4; **Developer** → **Webhooks** shows it):

- URL `https://<your app>/api/billing/webhook`, with exactly these 23 events: the 12
  `subscription.*` events (`active`, `renewed`, `updated`, `plan_changed`, `past_due`, `on_hold`,
  `paused`, `unpaused`, `cancelled`, `expired`, `failed`, `update_payment_method`),
  `payment.succeeded`, `payment.failed`, `refund.succeeded`, `refund.failed`, and the 7 `dispute.*`
  events (`opened`, `challenged`, `accepted`, `cancelled`, `expired`, `won`, `lost`). Others are
  answered 200 and ignored. Never leave the list empty: an endpoint with no events picked receives
  every event.
- Its signing secret (`whsec_...`, on the endpoint's **Overview** tab) is `DODO_WEBHOOK_SECRET`.
  Deliveries follow Standard Webhooks: `webhook-signature` is an HMAC-SHA256 of the `webhook-id`,
  the `webhook-timestamp` and the body. A wrong signature, or one more than 5 minutes off, gets 401. A `webhook-id` already applied gets 200 `duplicate`.
- Dodo retries any answer that isn't 2xx, up to 8 times over about 27 hours. The endpoint's
  **Logs** show each message and our answer, and can replay it.
- Don't delete and recreate the endpoint: a new one has a new secret. To change the secret, use
  **Rotate secret** (the old one keeps working for 24 hours), then put the new one in Vercel and
  redeploy within that day.
- Dodo's sending addresses change, so there is no IP allowlist: the signature is the only check.
- Test and live each have their own endpoint and secret.
- If the endpoint exists before the Dodo build runs in production, disable it in **Developer** →
  **Webhooks** until the cutover (step 10): the old build turns every delivery away, and Dodo keeps
  retrying. Running the setup script again turns it back on.

**6. The signing secret.** Make one with `openssl rand -hex 32` → `BILLING_SIGNING_SECRET`. The app
puts the account id in each checkout's metadata (`user_id`) with an HMAC of it made with this secret
(`user_sig`), and trusts an account id from a webhook only with that signature: anyone could
otherwise build a Dodo payment link carrying someone else's id. Production keeps one value for test
and live; your laptop gets its own (step 9). Changing it only drops the signature from later events of existing subscriptions, which still match
by their subscription id.

**7. Put them into Vercel** (production only: leave billing unset on preview deployments, since Dodo
reviews every new domain a checkout returns to):

```bash
vercel env add DODO_ENVIRONMENT production              # test now; live in step 12
vercel env add DODO_API_KEY production                  # the otto-sensei key, not the setup key
vercel env add DODO_WEBHOOK_SECRET production
vercel env add BILLING_SIGNING_SECRET production
vercel env add DODO_PRO_MONTH_PRODUCT_ID production
vercel env add DODO_PRO_WEEK_PRODUCT_ID production
vercel env add DODO_PRO_3MONTH_PRODUCT_ID production
```

| Variable                                      | Value                                                                                                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DODO_ENVIRONMENT`                            | `test` or `live`. Only `live` (or `live_mode`, `production`) uses Dodo's live API; anything else, or nothing, is test mode, so a typo never takes real money |
| `DODO_API_KEY`                                | The `otto-sensei` key (step 3): `dodo_test_...` or `dodo_live_...`, matching `DODO_ENVIRONMENT`                                                              |
| `DODO_WEBHOOK_SECRET`                         | The endpoint's `whsec_...` secret (step 5)                                                                                                                   |
| `BILLING_SIGNING_SECRET`                      | Step 6                                                                                                                                                       |
| `DODO_PRO_MONTH_PRODUCT_ID` and the other two | The `pdt_...` ids the setup script wrote (step 4); test and live ids differ                                                                                  |

They take effect with the next deploy (step 10). Billing turns on (`/api/me` answers
`billing.mode: "dodo"`) only when `DODO_API_KEY`, `DODO_WEBHOOK_SECRET`, `BILLING_SIGNING_SECRET`
and `DODO_PRO_MONTH_PRODUCT_ID` are all set and the key's prefix matches `DODO_ENVIRONMENT`.
Until then production shows "email us". A key from the other mode keeps billing off and logs
`billing.key_environment_mismatch`. `NEXT_PUBLIC_APP_URL` builds the return and cancel addresses,
so it must be the domain Dodo approved. Changed a value? Redeploy: the pricing page is built with
the product ids.

**8. Check the catalog** (it only reads). Add the app key and the signing secret to the same file,
the values you gave Vercel:

```bash
# also in .env.dodo.local
DODO_API_KEY=dodo_test_...
BILLING_SIGNING_SECRET=...
```

Run `bun --env-file=.env.dodo.local scripts/billing/check-dodo-catalog.ts`. It sends only GETs and checks:

- the key is from the mode `DODO_ENVIRONMENT` names, the webhook secret is `whsec_` plus base64,
  and the signing secret has at least 32 characters;
- the Pro month id is set, no id is used twice, and every id is a Dodo
  product id (`pdt_...`), not a leftover Paddle `pri_...`;
- each product is active and recurring, in USD, priced at `PRICES_USD`, billed as often as its
  variable says, runs 20 years, has tax added on top and tax category SaaS, has no
  purchasing-power or localized pricing, discounts or add-ons, and is named for its plan; none
  has trial days or a trial charge;
- the app address has exactly one webhook endpoint, it is on, it gets every event the app needs,
  and its secret equals `DODO_WEBHOOK_SECRET`.

Each line says `ok` or `problem` (keys and secrets are never printed), and any problem fails it:
fix them before testing. The app key has no Webhooks access, so the endpoint lines come out as a
note; the setup script already checked the endpoint when it ran. Run the check again after any
change, and in step 12 before the live redeploy.

**9. Test-mode spike: settle what Dodo doesn't document.** Several rules in the code come from Dodo's
docs alone. Before the cutover, run real test-mode flows once and settle every point below. If an
answer breaks the design (for example, a failed renewal arrives as `active`), stop and fix
the code before step 10.

How:

- Put the test values in `.env.local` (`DODO_ENVIRONMENT=test`, the app key from step 3, the
  product ids from step 4, and a new `BILLING_SIGNING_SECRET` from `openssl rand -hex 32`) and start
  `bun dev`. With them set, `bun dev` uses Dodo's test mode instead of mock billing; take them out
  again afterwards.
- Never reuse production's signing secret on your laptop. Production cancels and refunds a
  subscription signed for an account its database doesn't have, so with a shared secret it would
  cancel every checkout you make locally. With separate secrets, an event that reaches the other
  side arrives unsigned and is only logged.
- Forward Dodo's events to your laptop: `bun install -g dodopayments-cli`, then
  `dodo wh listen http://localhost:3000/api/billing/webhook` (test keys only). The CLI adds its own
  relay endpoint under **Developer** → **Webhooks**: put that endpoint's secret in `.env.local` as
  `DODO_WEBHOOK_SECRET` and restart `bun dev`. The relay rewrites the JSON, so a forwarded event can
  fail the signature check (`billing.webhook_invalid`) even with the headers intact; then read the
  raw payloads from the endpoint's **Logs** instead.
- Turn on **Test Mode Emails** (**Settings** → **Communication**) to see what buyers receive
  (subjects start `[TEST MODE]`, at most 100 a week).
- Add test funds to the wallet: refunds come out of the balance, in test mode too.
- Cards: `4242 4242 4242 4242`, any future date (for example 06/32), CVC `123`. Renewals fail with
  `4000 0000 0000 0341`.
- Save sanitized payloads (no emails, names, addresses or keys) in a new file,
  `src/features/billing/lib/dodo-fixtures.ts`, and load them in the billing tests. Write each answer under its item below and in the PR.

Each item says what the code assumes today and where to change it if Dodo does something else.

- [ ] **Id shapes.** The real `sub_`, `cus_`, `pay_`, `pdt_` and `ref_` ids: length and characters.
      Today: 8 to 64 letters and digits after the prefix, and never a Paddle-shaped `sub_` (26 lowercase
      letters or digits; the Paddle reset relies on that). Change: `isDodoId` in `dodo-status.ts`,
      `dodoId` in `dodo-testing.ts`.
- [ ] **Key prefixes.** Today: `dodo_test_` and `dodo_live_`; any other key leaves billing off.
      Change: `dodoKeyMatchesEnvironment` in `dodo.ts`, `keyEnvironment` in `dodo-catalog.ts`.
- [ ] **Timestamps.** Today: ISO 8601 with `Z` and microseconds; a time with no zone is read as UTC.
      Change: `toMs` in `dodo-status.ts` and its copy in `dodo-events.ts`.
- [ ] **The first payment.** Today: `payment.succeeded` with `charge_type` `new`, carrying the
      checkout metadata (`plan`, `interval`) as strings; otherwise the `checkout_completed`
      event never fires. A change made by hand in Dodo charges as `plan_change`, which fires
      nothing. Change: `recordPayment` in `webhook.ts`.
- [ ] **The return address.** Which `status` Dodo adds for a paid plan, a
      declined card, 3-D Secure and an abandoned checkout, and whether it joins its own parameters with
      `&`. Today: `active`, `succeeded`, `pending` and `processing` mean paid, anything else cancelled;
      `billing.checkout_returned` logs each status seen. Also: must the return address be on the
      approved domain, and does the checkout ask for a name when only the email is sent? Change:
      `PAID_STATUSES` in `src/app/api/billing/return/route.ts`.
- [ ] **Multiple subscriptions off.** Open two checkout links before paying either. Does
      `CUSTOMER_HAS_EXISTING_SUBSCRIPTION` come when the link is made or at payment? Today: it is shown
      as "You're already on that plan."; if Dodo only refuses at payment, the buyer sees Dodo's own
      error page. Change: `REASON_BY_CODE` in `dodo.ts`.
- [ ] **Cancel at the period end.** Set `cancel_at_next_billing_date` true, then false: which events
      come (expected: `subscription.updated`), and is the period end `cancelled` or `expired`? Can the
      portal resume a scheduled cancel, update the card and show invoices, and does a card update bring
      an `on_hold` subscription back? Today: a scheduled cancel is `scheduled_cancel`; the account page
      has a **Resume plan** button that opens the portal. If the portal can't resume, change that button.
- [ ] **Immediate cancel** (`PATCH` `status: cancelled`, as account deletion does): which events,
      and which HTTP status and code for an already-cancelled subscription and for a `pending` one.
      Today: a refused cancel is read back, and an ended subscription or one already set to end counts
      as done; if a pending one can't be cancelled, deleting that account stays blocked until it settles.
      Change: `cancelSubscription` in `dodo.ts`.
- [ ] **Refunds.** The `refund.succeeded` payload and the code for a second refund. Today:
      `PAYMENT_ALREADY_REFUNDED`, `PAYMENT_HAS_BEEN_REFUNDED`, `EXISTING_REFUND_REQUEST_PROCESSING` and
      `NOTHING_TO_REFUND` count as done. Change: `refundPayment` in `dodo.ts`.
- [ ] **A failed renewal** with `4000 0000 0000 0341` (move `next_billing_date` in test mode if Dodo allows it). Expect `subscription.past_due` and
      the plan kept for 3 days, then `subscription.on_hold` and Free. Today: on hold is Free
      but still cancelled on account deletion. Change: `internalStatus` in `dodo-status.ts`,
      `PLAN_BY_STATUS` in `entitlements.ts`.
- [ ] **Webhook delivery.** Header names (`webhook-id`, `webhook-timestamp`, `webhook-signature`
      with space-separated `v1,` entries) and a `whsec_` secret. Does a dashboard replay reuse the
      `webhook-id`? Do the events of one action share a timestamp? During **Rotate secret**, does Dodo
      sign with both secrets? Today: dedupe by `webhook-id`, order by the envelope `timestamp`. Change:
      `verifyWebhook` and `readEnvelope` in `dodo-events.ts`.
- [ ] **Payload fields.** Every subscription payload (pending and failed ones too) has
      `subscription_id`, `product_id` and `customer.customer_id`; payments have `payment_id`; refunds
      `refund_id`, `payment_id`, `status`, `is_partial`; disputes `dispute_id`, `payment_id`,
      `dispute_status`, `dispute_stage`, `amount`, `currency`. Metadata strings come back unchanged.
      Today: a payload missing one gets 500 `malformed`, and Dodo retries it for about a day. Change:
      the schemas in `dodo-status.ts` and `dodo-events.ts`.
- [ ] **API details.** The error body is `{code, message}`; which HTTP status each refusal uses;
      lists are `{items}` with `page_size` up to 100; does `page_number` start at 0 or 1; is
      `GET /customers?email=` an exact match; does `GET /products?archived=true` list only archived
      products; does `GET /webhooks` accept `limit=100`; the portal link call (`send_email=false`)
      answers `link`. Change: `dodo.ts`, `dodo-catalog.ts`.
- [ ] **Products.** Did `POST /products` take the 20-year period? Does
      `PATCH /products` take `addons: []` and `pricing_mode: null`? Change: `productSpec` in
      `dodo-catalog.ts`, `scripts/billing/dodo-setup.ts`.
- [ ] **Emails.** What a buyer receives from Dodo, and whether Payment
      Succeeded carries the invoice link the refund page mentions. Change: step 2, or the refund page.
- [ ] **What Dodo sends about the buyer.** The privacy page says Dodo's notices carry name, email,
      billing address and card network and last four, and that the app stores none of them. Change:
      `src/app/[lang]/(marketing)/privacy/view.tsx`.

**10. Cutover from the Paddle sandbox** (once, with the deploy that brings the Dodo code):

1. In the Paddle sandbox, deactivate the notification destination (**Events** → **Notifications**),
   so the old deployment can't write Paddle ids while the new build runs. Cancelling the sandbox
   subscriptions is optional: no money moves.
2. In Vercel, remove the nine Paddle variables from production (and preview and development, if
   they are there): `vercel env rm PADDLE_API_KEY production`, and the same for
   `PADDLE_WEBHOOK_SECRET`, `PADDLE_ENVIRONMENT`, `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`,
   `PADDLE_PRO_MONTHLY_PRICE_ID`, `PADDLE_PRO_TRIAL_PRICE_ID`, `PADDLE_PRO_YEARLY_PRICE_ID`,
   `PADDLE_MAX_MONTHLY_PRICE_ID` and `PADDLE_MAX_YEARLY_PRICE_ID`. The app no longer reads them.
   Add the Dodo test values (step 7).
3. Make sure the test-mode endpoint points at `https://www.ottosensei.com/api/billing/webhook` and is
   on: run the setup script again (step 4).
4. Push. The build applies `20261120000100_reset_paddle_plans.sql`: every account holding a Paddle
   sandbox id (`ctm_` or `sub_` plus 26 lowercase letters or digits) moves to Free with every billing
   field cleared, and the record of who has paid is emptied (nobody ever had). Mock plans and plans set by hand stay.
5. Signed in, `/api/me` answers `billing.mode: "dodo"`. Against the production database (the
   `.env.local` from step 5), `bun scripts/billing/reset-billing.ts --paddle` counts accounts still holding
   a Paddle id: it should say 0. `--paddle --apply` clears any that remain; it never touches Dodo
   ids.

Rollback before going live: revert the deploy and put the Paddle variables back; the reset sandbox
rows stay reset, which is fine for test data. After going live there is no way back to Paddle.

Creem ran in test mode only, before Paddle; its plans were reset by
`20261116000200_reset_creem_plans.sql`. Remove any `CREEM_*` variable still in Vercel.

**11. Test it end to end** (test mode, on the production domain, right after step 10). Keep this phase
short: until going live, anyone with a public test card can get Pro (the go-live reset clears it).

- A new account → **Get Pro** → the checkout shows the price of the length picked, plus tax. Back on the
  account page the plan shows Pro within a few seconds.
- Start a checkout and leave Dodo's page without paying: the account page says the checkout was
  cancelled.
- **Manage billing** opens Dodo's portal. Cancel there: the plan stays until the paid
  period ends, with no renewal date shown, then the account is on Free. Until then the upgrade card
  asks to resume it in **Manage billing** and offers no charge.
- Delete the account from the account page: its subscription shows cancelled in Dodo at once.
- A failed renewal (`4000 0000 0000 0341`): the plan stays for 3 days (`past_due`), then the account
  is on Free (`on_hold`) until the card is updated in **Manage billing**, which the account page
  shows with "Your last payment didn't go through" and no upgrade offer.
- Replay a delivery from the endpoint's **Logs**: the app answers `duplicate`. A request with a wrong
  signature gets 401.
- The logs show no `billing.unsigned_subscription`, `billing.unsigned_custom_data` or
  `billing.second_live_subscription`.

**12. Going live.**

1. **Compliance, early** (long lead time). Email compliance@dodopayments.com:
   - The category pre-check. Dodo often reviews AI writing tools, outreach tools and resume and
     hiring tools, and it prohibits scraping and mass outreach. Explain where the jobs feed comes
     from (public job board APIs, job-sources.md), that outreach drafts are sent by the user one at
     a time, and that the app never promises jobs or interviews.
   - The merchant-of-record sentence and the refund wording, for approval: Dodo's terms want the
     reseller notice "in a form agreed with Dodo Payments". The sentence lives in one place,
     `MERCHANT.disclosure` in `src/components/marketing/merchant.ts`, and the terms, refund,
     privacy and pricing pages all read it. The refund page defers to Dodo's buyer terms and promises
     nothing of its own. After any change, bump `LEGAL_LAST_UPDATED` in
     `src/components/site/routes.ts`.
2. **Website.** A visitor with no account must reach: pricing with the billing period, the terms,
   the privacy policy, the refund and cancellation policy, and a contact address. The footer links
   all of them, and they name Dodo Payments. The live site must match the verification form
   (product description, pricing, how it is delivered); give the public home page as the product
   address, never a sign-in page. Sales may only run on the approved site, so billing stays off on
   previews and other domains.
3. **Verification** (dashboard, in order): Product Information → Identity Verification (KYC through
   Persona: a government ID and a selfie, 3 tries) → Business Verification (KYB, Registered Entity
   only) → Bank Verification. Most reviews take 1 to 3 business days; a failed form can be appealed
   once. Live payments turn on when every form is approved; payouts also need Dodo's monitoring
   review.
4. **Payouts** (**Settings** → **Payouts**): add a **Local** transfer payout account (no SWIFT fee).
   Payouts run twice a month once the balance is over the minimum ($100 by default, $50 at the
   lowest), with a $5 fee for a payout under $1,000. Refunds and disputes come out of the balance:
   keep about $20 in it so early refunds don't fail.
5. **Vercel Pro.** Hobby forbids commercial use: upgrade before taking real money.
6. **The processor-change notice.** The terms and the privacy policy promise signed-in users an email
   before a change like this takes effect, so it goes out before going live. `--date` is the day live
   payments start (UTC); it must be after today. Against the production database (the `.env.local`
   from step 5, with `RESEND_API_KEY`, `EMAIL_FROM` and `NEXT_PUBLIC_APP_URL` set to the public
   https site):

   ```bash
   bun scripts/billing/send-processor-notice.ts --date 2026-12-01            # dry run: counts only
   bun scripts/billing/send-processor-notice.ts --date 2026-12-01 --apply    # sends
   ```

   - Every account with an email gets it once, whatever its email settings. Each is logged before it
     is sent, so a rerun never emails anyone twice.
   - A run sends at most what is left of the day's optional email allowance
     (`OPTIONAL_EMAILS_PER_DAY`, 20 by default), so run
     it once a day until it says `Still to notify: 0`, or pass `--limit N` on a paid Resend plan.
     Start early enough that the last one goes out before the date.
   - First read the copy (`processorNoticeEmail` in `src/features/notifications/lib/processor-notice.ts`)
     against the wording Dodo approved. Only the owner runs `--apply`.

7. **Switch to live**, back to back:
   1. Turn on **Live Mode** and walk step 2's settings again (Dodo says settings are shared between
      the modes; check each anyway).
   2. Make the live keys (step 3). Put `DODO_ENVIRONMENT=live` and the live setup key in
      `.env.dodo.live.local`, then run `bun --env-file=.env.dodo.live.local scripts/billing/dodo-setup.ts`.
   3. Add the live app key and `BILLING_SIGNING_SECRET` to that file, run
      `bun --env-file=.env.dodo.live.local scripts/billing/check-dodo-catalog.ts`, and fix every problem.
   4. In test mode, cancel every test subscription (they keep renewing until cancelled); each cancel
      reaches the app and moves that account to Free. Then disable the test-mode endpoint that
      points at production, and the CLI's relay endpoint.
   5. Against the production database, `bun scripts/billing/reset-billing.ts --go-live` prints how many
      accounts hold any billing state (it changes nothing). Then
      `bun --env-file=.env.local --env-file=.env.dodo.live.local scripts/billing/reset-billing.ts --go-live --apply` moves every one of them to Free, clears their
      billing fields, and forgets who has paid before. Test and live ids look alike, so this goes by billing state, not by id.
      It prints counts only, never emails, and refuses (as `--paddle --apply` does) without the live
      `DODO_API_KEY` or once Dodo has a live payment or subscription. Go straight to the next step. **This is the only time
      `--go-live --apply` is ever run**: once production is live, it would move paying customers to
      Free while Dodo keeps charging them.
      **Done on 2026-11-21**, after a test-mode check on production: migration
      `20261121000100_reset_dodo_test_billing.sql` applied this reset in the deploy that switched
      production back to live keys. Never run `--go-live --apply` again.
   6. In Vercel production, replace (`vercel env rm NAME production`, then
      `vercel env add NAME production`) `DODO_ENVIRONMENT` (now `live`), `DODO_API_KEY`,
      `DODO_WEBHOOK_SECRET` and the product ids with the live values. `BILLING_SIGNING_SECRET`
      stays. Redeploy. From now on, never roll production back to a build made with the test values.
8. **Live smoke test.** Buy Pro for 1 week with your own card (open the pricing page without a
   `?code=` link, so no launch code applies), and check the webhook and the plan. Then cancel in **Manage billing**, or refund yourself from the dashboard if the
   balance covers it. For 48 hours, watch the logs for `billing.webhook_invalid`,
   `billing.provider_failed`, `billing.unsigned_subscription`,
   `billing.second_live_subscription`, `billing.orphan_refund_failed`,
   `billing.orphan_subscription_cancelled`, `billing.orphan_cancel_failed`,
   `billing.plan_change_payment_failed` and
   `billing.key_environment_mismatch`.
9. **Afterwards.** Close the Paddle sandbox account and delete `.env.paddle.local` and
   `.env.paddle.live.local`. Watch Dodo's changelog: its API has no versions and changes in place.

**Mock billing.** In `bun dev` with no Dodo values every option is offered and nothing is charged:
a checkout switches the account to Pro at once, and **Manage billing** switches back to Free.

**Feedback and invites need no setup.** "Send feedback" notes land in the `feedback` table: read
them in Supabase → **Table Editor** → `feedback` (newest first by `created_at`). Invite links work
as soon as the `20261108000200_feedback_referrals.sql` migration has run (step 5).

---

## Optional services at a glance

Everything below step 10 is optional. Leave a variable out and that one feature switches off
quietly; the rest of the app runs the same.

| Variable                                                                                                      | Turns on                                                                                                                                                                                                                                       | Step |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| `DODO_PRO_WEEK_PRODUCT_ID`, `DODO_PRO_3MONTH_PRODUCT_ID`                                                      | Pro for 1 week and for 3 months                                                                                                                                                                                                                | 10   |
| `NEXT_PUBLIC_SENTRY_DSN` (+ `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_TRACES_SAMPLE_RATE`) | Error reports (+ readable stack traces, + the share of server requests traced)                                                                                                                                                                 | 10b  |
| `NEXT_PUBLIC_POSTHOG_KEY` (+ `NEXT_PUBLIC_POSTHOG_HOST` for EU)                                               | Page views, funnel events and page speed                                                                                                                                                                                                       | 10c  |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`                                                                  | A quick human check, in place of a refusal, once a bot has used up a free tool's day or the day's first 20 sign-in codes (both are needed)                                                                                                     | 10d  |
| `USAJOBS_API_KEY`, `USAJOBS_EMAIL`                                                                            | US federal jobs from USAJOBS in the Jobs tab (both are needed)                                                                                                                                                                                 | 10f  |
| `HIMALAYAS_API_KEY` as a GitHub secret                                                                        | All of Himalayas's live jobs, not only the last 30 days. Free: "Get a free API key" on https://himalayas.app/api                                                                                                                               |      |
| `CRON_SECRET`                                                                                                 | Daily cleanup, follow-up reminders (bell), and clearing /jobs after the daily job read (also a GitHub secret)                                                                                                                                  | 10e  |
| `GUARD_SECRET`                                                                                                | Lets the guard read our own daily numbers at `/api/cron/guard` ([guard.md](guard.md)); the same value there                                                                                                                                    | 10e  |
| `DATABASE_URL` as a GitHub secret                                                                             | The daily job read on GitHub's runner (the Transaction pooler URL, the same database as Vercel's)                                                                                                                                              | 10e  |
| `RESEND_API_KEY`, `EMAIL_FROM`                                                                                | Opt-in optional emails and one-time service notices; follow-ups, new matches and views are bell only                                                                                                                                           | 10e  |
| `MAIL_POSTAL_ADDRESS` (or `EMAIL_POSTAL_ADDRESS`)                                                             | The sender's postal address (a PO box or virtual mailbox is fine) in the footer of the opt-in optional emails. Until it's set, none of them is sent and the run logs `cron.optional_emails.no_postal_address`                                  | 10e  |
| `OPTIONAL_EMAILS_PER_DAY`                                                                                     | Optional, default 20: the daily allowance shared by one-time notices and the opt-in optional emails (weekly matches, campaigns), kept under Resend's free quota next to sign-in codes. Raise it on a paid Resend plan; 0 stops optional emails | 10e  |

---

## 10b. Error reports: Sentry (optional)

Skip this and the app runs the same, it just doesn't report crashes anywhere.

1. sentry.io → **Create project** → platform **Next.js** → name `otto-sensei`. Copy the **DSN**
   (`https://...@o123.ingest.sentry.io/456`).
2. **Project Settings** → **Security & Privacy**: turn on **Prevent Storing of IP Addresses** and
   **Data Scrubber**. The app already removes emails, phone numbers, resume text, request bodies,
   cookies and sign-in headers before anything is sent (`src/lib/observability/scrub.ts`); this
   is the second lock.
3. Readable stack traces (optional): **Settings** → **Auth Tokens** → **Create New Token** (scope
   `project:releases`). Note your organization slug and the project slug.

```bash
vercel env add NEXT_PUBLIC_SENTRY_DSN production   # the DSN from 1 (it's safe in the browser)
vercel env add SENTRY_DSN production               # the DSN of a second project, for the server only
vercel env add SENTRY_AUTH_TOKEN production         # optional, from 3: uploads source maps
vercel env add SENTRY_ORG production                # optional, with the token
vercel env add SENTRY_PROJECT production            # optional, with the token: otto-sensei
vercel env add SENTRY_TRACES_SAMPLE_RATE production # optional: off when unset (spans cost Vercel CPU), e.g. 0.05 for 5%
```

- Errors from every page (uncaught errors, failed promises and the error screens), from server
  rendering and route handlers (`onRequestError` in `src/instrumentation.ts`), from `log.error`
  and from cron runs that fail in whole or in part. No session replay; the browser never traces.
  Each release is the Git commit and the environment is Vercel's (production or preview).
- Browser reports go through our own `/api/relay` (Sentry's tunnel), so ad blockers don't drop
  them; it only forwards to our own project and is limited to 10 a minute per address.
- Without `SENTRY_AUTH_TOKEN` no source maps upload, and a failed upload never fails the build.
- `bun dev` sends nothing, even with a DSN in `.env.local`. To test reporting on your laptop, add
  `NEXT_PUBLIC_SENTRY_DEV=1` too.
- Landing, pricing, policy, portfolio and share pages don't load Sentry until the visitor moves into
  the app or something breaks there; errors from before it loads are still sent.

---

## 10c. Product analytics: PostHog (optional)

Skip this and the app runs the same, it just doesn't count page views or funnel steps anywhere.

1. posthog.com → create a project (US or EU cloud). Copy the **Project API key** (`phc_...`).
2. **Project settings** → turn on **Discard client IP data**. The app already sends only named
   events with counts and flags (never resume text, job posts, names or emails), strips query
   strings and share links from URLs, and skips anyone whose browser sends Do Not Track or Global
   Privacy Control (`src/lib/analytics/`); this is the second lock.

```bash
vercel env add NEXT_PUBLIC_POSTHOG_KEY production    # the project key (safe in the browser)
vercel env add NEXT_PUBLIC_POSTHOG_HOST production   # only for EU: https://eu.i.posthog.com
```

- No PostHog script on any page. The browser sends a small beacon to our own `/api/activity` once,
  when the page is hidden or left (with a tap, key, scroll or five seconds on it before, so a page
  only loaded and closed sends nothing), and the server forwards it to PostHog in one batch, each
  item stamped with the time it happened. Named events go at once, but for the ones that only say
  what someone looked at (`WAITING` in `src/lib/analytics/client.ts`) and `upgrade_clicked` pressed
  signed out: those wait for the page's one note, at most 10 of them, and never cost a call. A
  single page of the app sends nothing: `/api/start` counts it as it opens, and how it was left
  waits in the browser for the next.
- Page views on every page (`$pageview`): the page's template (`/resume-examples/[role]`, never
  the address with its ids or slugs), the referring site's name only, utm tags, the device type
  and a session id, so PostHog's **Web analytics** works. Web vitals (LCP, INP, CLS, TTFB) for a
  20% sample of page loads, by page (`$web_vitals`, PostHog's **Web vitals** tab).
- No autocapture, no session recording, no surveys, no cookies: a random id in local storage until
  sign-in, then the user id (never the email); the two are linked once, at the first page opened
  signed in, and signing out starts a new random id.
- Funnel: `landing_viewed` → `resume_imported` → `recruiter_view_seen` → `signup_started` →
  `signed_up` / `signed_in` → `line_fixed` → `tailor_run` → `screener_viewed` → `letter_written` →
  `pdf_downloaded` / `docx_downloaded` → `upgrade_clicked` → `checkout_started` →
  `checkout_completed`, plus `application_logged`. On the way to Pro: `job_opened` (its description
  was readable), `apply_link_wanted` (`place`: job, company or list), `description_limit_reached` (Free's
  descriptions of the day are used up), `pro_sheet_opened` (`reason`: which button) and
  `upgrade_clicked` (`signed_in`, `interval`), counted once when the press goes on through sign-in.
  `free_limit_reached` (`limit`: which wall was shown; once a page load for each), listed as `FreeLimit` in `src/lib/analytics/events.ts`.
  `pro_period_picked` (`interval`: the period chosen; `reason`: what opened the sheet, the pricing page or the app's dialog).
  From the server: `signed_up`, `signed_in`,
  `checkout_started`, `checkout_completed`, `line_fixed`, `tailor_run`, `letter_written`,
  `application_logged` and `ai_call` (task, model, latency, outcome). The Dodo webhook adds the
  billing events (renewals, cancels, ends, failed payments, refunds, disputes; listed
  under Billing events in `docs/architecture.md`), so revenue and churn need no Dodo connection.
- `bun dev` sends events when the key is in `.env.local`; leave it out locally unless you're
  testing analytics.

---

## 10d. Human check: Cloudflare Turnstile (optional, free)

Each free tool has a total a day for all signed-out visitors together, and so do sign-in emails. Without this step, a bot
that uses a total up shuts that tool to every signed-out visitor until the next day. With it, a visitor past the total
gets a quick check, in most cases without a click, and goes on. Nobody sees it on a normal day.

1. dash.cloudflare.com → **Turnstile** → **Add widget**.
2. **Widget name:** `Otto Sensei`. **Hostname management:** `ottosensei.com` (it covers `www` too; no `localhost`).
3. **Widget mode:** **Managed**. **Pre-clearance:** leave it off. **Create**.
4. Copy the **Site key** and the **Secret key** into Vercel, then deploy again:

```bash
vercel env add TURNSTILE_SITE_KEY production      # public, 0x4...
vercel env add TURNSTILE_SECRET_KEY production    # secret: only here, never in the browser or the repo
```

- To switch it off, remove either value and deploy again.
- `human_check.bad_secret` in Sentry: the secret key was pasted wrong, and the tools refuse past their total as before.
- To try it on your laptop, put Cloudflare's test keys in `.env.local` (`NEXT_PUBLIC_APP_URL` must be
  `http://localhost:3000` or empty) and set a tool's `together` in `src/config/plans.ts` to 1 for a moment: its second use asks. Site key
  `1x00000000000000000000AA` passes, `2x00000000000000000000AB` fails, `3x00000000000000000000FF` asks for a click; the
  secret is `1x0000000000000000000000000000000AA`. On the real site test keys never pass.

---

## 10e. Scheduled jobs (optional)

All schedules run once a day from GitHub Actions (`.github/workflows/daily.yml`, owner decision
2026-11-23); Vercel runs none (`vercel.json` has no crons). One run at 05:40 UTC does, in order:

```
GitHub Actions, 05:40 UTC daily (daily.yml)
  1. Jobs            bun scripts/jobs/jobs-ingest-ci.ts on the runner, straight to the database: every board and feed
                     that is due, the tidy and skill weights
  2. Title vectors   bun scripts/matching/title-vectors-ci.ts on the runner, straight to the database: JobBERT-v2
                     vectors for the day's new titles (scripts/matching/title-vectors.py), up to 15 rounds of 2,000
  2b. Match index    bun scripts/matching/title-vectors-ci.ts rebuild on the runner: the match index and counts, once
  2c. Company pages  bun scripts/jobs/company-pages.ts on the runner: every public company page in 256 shards
                     (company_page_shards); company-pages.yml runs this step alone, e.g. to fill them the first time.
                     Each deploy copies them into its files (scripts/site-build/company-pages-files.ts in "build")
  2d. Page cache     POST /api/cron/jobs-cache drops the site's cached job pages, after 2b; company pages
                     show the new shards after the next deploy (company-details.yml calls it with ?only=logos,
                     which drops the board's own pages alone)
  3. Daily routes    one call each: /api/cron/cleanup, company-alerts and optional-emails
  4. IndexNow        the URLs that changed in every sitemap /sitemaps/index.xml names (new, new lastmod,
                     removed), 100 a post a second apart, to Bing and the other IndexNow engines; a
                     sitemap seen for the first time is only remembered (scripts/jobs/indexnow.ts)
```

**Optional emails** (`/api/cron/optional-emails`, `src/lib/cron/optional-emails.ts`): only for accounts that
opted in with one tap (the dashboard card or Account → Reminders; `user_settings.marketing_opt_in_at`, null for
everyone until then). The weekly matches email on Mondays from 06:00 UTC (Tuesday catches up) and the January
push on 2027-01-04 only. At most one per account every 3 days, inside
`OPTIONAL_EMAILS_PER_DAY`, each with List-Unsubscribe headers and a one-click link (list `updates`), and none at
all until `MAIL_POSTAL_ADDRESS` is set. Each email is claimed under the account's lock before it's sent, so a
late or repeated daily run never sends one twice.

Each step goes on when one before it fails, and the run's summary lists every step's result.
**Actions** → **Daily** → **Run workflow** runs it by hand (its "minutes" box gives the job read more
time, for a first read of many new Workday sites). Every `/api/cron/*` route still answers a call
with `Authorization: Bearer <CRON_SECRET>`. Each daily route's windows already allow one run a day at
any hour, and each stops its own work
after about 45 s.

The job read takes about 15 to 20 minutes on a normal day (16 boards at a time, each host at its own
pace), and the whole run about 25, so about 750 of the 2,000 Actions minutes a month a private repo
gets free. CI and E2E run only by hand from the Actions tab.

**The one step for the job read:** give GitHub the database's address. It goes in GitHub only, never
in the code, and lets the runner write jobs straight to the database.

1. In Supabase, open the project and press **Connect** at the top.
2. Under **Transaction pooler**, copy the URI (it ends in `:6543/postgres`). Put the database password
   in place of `[YOUR-PASSWORD]`; reset it under **Project Settings** → **Database** if it's lost.
3. In GitHub, open the repo → **Settings** → **Secrets and variables** → **Actions**.
4. Press **New repository secret**. Name: `DATABASE_URL`. Secret: the URI from step 2. Press **Add secret**.

Until it's there, the daily run skips the job read, the title vectors and the match index with a
notice and runs the other steps. These heavy steps run on GitHub's free runner, not on Vercel, whose
Hobby plan allows 8 CPU minutes a day.

The other steps need, in the same place (most installs have them from before):

- Secret `CRON_SECRET`: the same value as on Vercel. Vercel hides sensitive values once saved, so make
  a new one if you don't have it: `openssl rand -hex 32`, set it on Vercel and here, then redeploy.
- Variable `OTTO_APP_URL`: the site's address, e.g. `https://ottosensei.com`.

To set up the secret and the emails:

1. Make a secret and add it (the daily run sends it to each route as `Authorization: Bearer <secret>`):

   ```bash
   openssl rand -hex 32
   vercel env add CRON_SECRET production
   ```

2. The optional emails and service notices (without it none is sent). In Resend,
   the domain from step 6a is already verified: **API Keys** → **Create API Key** → name
   `otto-reminders`, permission **Sending access**. Then:

   ```bash
   vercel env add RESEND_API_KEY production
   vercel env add EMAIL_FROM production   # Otto Sensei <otto@yourdomain.com>
   ```

3. Redeploy (`vercel --prod`), and add the same `CRON_SECRET` to GitHub (above). Each daily run's
   log and summary are under **Actions** → **Daily**.

- Marking a job applied sets its follow-up date by itself: 7 days after it was sent, never sooner
  than a day after it was logged. The board shows it when it's due; nothing is sent. Snooze moves the
  date 3 days on; Done or any other status clears it.
- Reminder, weekly jobs, tips and views emails are gone. The **Done** and **Snooze 3 days** links in
  ones already sent stopped working with the 2026-12-18 cuts (their page is gone); **Unsubscribe**
  links still work until `CRON_SECRET` changes.
- Cleanup stops after about 45 seconds and picks up the rest the next day. Running it
  twice does no harm. Run one by hand with
  `curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<your-domain>/api/cron/cleanup`.
- **Jobs** run on GitHub's runner (`scripts/jobs/jobs-ingest-ci.ts`, `DATABASE_URL` above); every source
  is a public API (job-sources.md) except USAJOBS (10f). It saves board by board, and the next run
  starts with the boards it didn't reach.
  The first run fills the table (about 15,000-20,000 jobs over a day or two; the table is capped at
  20,000 rows, roughly 100 MB). Its migration, `20261108001000_jobs.sql`, is applied by the deploy's
  build command like every other one. A run that answers 500 names the feed that failed (Himalayas
  or Remote OK); company boards that fail are only counted (`boardsFailed`) and retried tomorrow.
- **Portfolios** (`/p/<slug>`) need no keys, crons, storage or new variables. They are text only
  (owner decision 2026-11-10): no uploads and no pictures, so no Supabase Storage bucket. Their
  migrations, `20261108002000_portfolios.sql`, `20261108003000_portfolio_templates.sql` (round-1
  templates; its project-pictures column is unused now) and
  `20261108006000_reference_templates.sql` (the eight reference templates; moves pages
  margin→dock, broadsheet→paper, ledger→cv, showcase→folio, shell→bento, signal→navy; new pages
  start on navy), are applied by the deploy's build command like every other one; locally, restart
  `bun dev` once so `.pglite/` picks them up. The templates' fonts are self-hosted by next/font,
  fetched from Google Fonts once at build time.
- Cleanup keeps: rate-limit windows 2 days, deleted-resume markers 180 days, read notifications
  90 days (unread ones a year), billing webhook ids 400 days.

---

## 10f. US federal jobs: USAJOBS (optional)

The Jobs tab can add every open US federal job announcement that's open to the public, read once a
day from USAJOBS's free Search API. It stays off until both variables are set. The API needs a key
tied to a registration, and every call must carry the email you registered with as its user
agent, so use a shared address you're happy to send to the US government (for example a
`jobs@` mailbox), not a personal one.

1. Go to https://developer.usajobs.gov/apirequest/ and fill in the form. It asks for a first and
   last name, an email address, a phone number, the company (Otto Sensei) and a short description
   of the use (up to 255 characters), for example: "Otto Sensei shows open federal jobs to job
   seekers in its job matching, each linked to its official USAJOBS announcement." Tick "I agree
   to the USAJOBS Terms of Service" and send it.
2. The key arrives by email at that address.
3. Add both values to Vercel (production), exactly as registered:

```bash
vercel env add USAJOBS_API_KEY production
vercel env add USAJOBS_EMAIL production
```

4. Redeploy. The next daily jobs cron reads up to 20 pages of 500 announcements posted in the last
   30 days (`WhoMayApply=Public`), 1 second apart, and the jobs show "via USAJOBS" with a link to the
   official announcement. They close at their application deadline, or 30 days after posting.

- Terms: https://developer.usajobs.gov/guides/terms-of-service. Public data may be stored,
  republished and used commercially without prior approval; don't present changed text as official
  or imply that OPM endorses Otto. Keep the key private and the registration's contact details
  current.
- `data.usajobs.gov/robots.txt` is `Disallow: /` for every robot, while the API's own terms and
  docs invite keyed use by job boards. Setting the key is the owner's call on that point
  (docs/job-sources.md).
- To turn it off, remove either variable; its jobs close as their deadlines pass.

---

## 11. Deploy

```bash
vercel --prod
```

Added or changed an environment variable later? Run `vercel --prod` again: a deployment only sees
the values that existed when it was built.

**Custom domain** (optional): `vercel domains add ottosensei.com`, follow the DNS instructions, then
update the same address everywhere it was typed: `NEXT_PUBLIC_APP_URL` in Vercel, **Site URL** and
**Redirect URLs** in Supabase (step 7), **Authorized JavaScript origins** in Google (step 8a), and
in Dodo (step 10) the webhook endpoint: run `scripts/billing/dodo-setup.ts` again with `DODO_SETUP_APP_URL`
set to the new address, then delete the old endpoint and put the new endpoint's secret in Vercel. A
new domain is a new site for Dodo's review, so tell Dodo before checkouts return there. Redeploy.

---

## 12. Final checklist

- [ ] `https://<your-domain>/api/health` shows `{"ok":true,"db":"up"}`.
- [ ] `bun scripts/db/migrate.ts --status` says every file is `applied`.
- [ ] Sign in with an email code: the email arrives from your domain, within a minute, with a
      6-digit code, and the code signs you in.
- [ ] Sign out, then **Continue with Google**: you come back signed in, to the same account.
- [ ] Fix one line with Otto (proves OpenRouter and the usage counter).
- [ ] `/api/me` (signed in) answers `billing.mode: "dodo"`, and `bun --env-file=.env.dodo.local
scripts/billing/check-dodo-catalog.ts` prints no `problem` line (step 10.8).
- [ ] Run a test-mode checkout (card `4242 4242 4242 4242`, any future date, CVC `123`); the account
      shows Pro within a few seconds (proves the webhook).
- [ ] Delete that test account from the account page; it disappears from Supabase
      **Authentication** → **Users**, and its Dodo test subscription shows cancelled.
- [ ] Supabase **Project Settings** → **API Keys**: the secret key exists only in Vercel and your
      `.env.local`.
- [ ] GitHub **Actions** → **Daily** → **Run workflow**: the run's summary shows every step as
      `success` (a 401 in a step's log means `CRON_SECRET` differs between GitHub and Vercel; a skipped
      job read means `DATABASE_URL` isn't set yet). After it runs, `/jobs` lists openings and
      `/dashboard/jobs` ranks them for your resume.
- [ ] Share a resume from its card menu and open the link in a private window: the page loads,
      and **Download PDF** works.
- [ ] On a Pro test account, write a pitch in **Portfolio** → **Intro**: it shows in the preview,
      and the page has no pictures to upload anywhere.
- [ ] If PostHog is set: open the home page and upload a resume; PostHog **Activity** shows a
      `$pageview` for `/` and `resume_imported` within a minute.
- [ ] If Sentry is set: in the browser console on any page run
      `setTimeout(() => { throw new Error("Sentry check") })`; the Network tab shows a POST to
      `/api/relay` answered 200, and Sentry **Issues** shows "Sentry check" within a minute.

Delete accounts from the app's account page, not from the Supabase dashboard. Both remove the
user's data, but only the app cancels their subscription first.

---

## Alternative: Supabase through the Vercel Marketplace

If you'd rather let Vercel create and bill the Supabase project:

```bash
vercel integration add supabase
```

Pick region **US East** and a plan, and connect it to the `otto-sensei` project. Vercel then sets
the variables itself (`POSTGRES_URL`, `POSTGRES_URL_NON_POOLING`, `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `..._ANON_KEY`, `SUPABASE_SECRET_KEY` or
`SUPABASE_SERVICE_ROLE_KEY`, and a few the app doesn't use). The app reads those names as they are.

So skip steps 2 to 4 (still add `NEXT_PUBLIC_APP_URL`), run step 5 (`vercel env pull`, then
`bun scripts/db/migrate.ts`, which uses `POSTGRES_URL_NON_POOLING`), and continue from step 6. To open
the Supabase dashboard: Vercel project → **Storage** → your database → **Open in Supabase**.

---

## When something doesn't work

| What you see                                                                           | What it means                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "Sign-in isn't set up yet"                                                             | That deployment has no `NEXT_PUBLIC_SUPABASE_URL` or publishable key. Add them and redeploy. (Never in `bun dev`: it signs in with on-screen codes.)                                                                                                                                                                                                                                                                     |
| `bun dev` won't start the database, or acts strangely after a crash                    | Stop `bun dev`, delete the `.pglite/` folder, start again.                                                                                                                                                                                                                                                                                                                                                               |
| "We couldn't send the email"                                                           | Supabase couldn't mail the code: custom SMTP is off or wrong (step 6b), or the Resend domain isn't verified. Supabase → **Logs** → **Auth** shows the reason.                                                                                                                                                                                                                                                            |
| The email has a link, not a code                                                       | The template still uses `{{ .ConfirmationURL }}` (step 6e). Fix both templates.                                                                                                                                                                                                                                                                                                                                          |
| Google sends you to the home page, signed out                                          | The return address isn't in **Redirect URLs** (step 7).                                                                                                                                                                                                                                                                                                                                                                  |
| Google says `redirect_uri_mismatch`                                                    | The Google client's redirect URI isn't exactly the Supabase callback URL (step 8a.6).                                                                                                                                                                                                                                                                                                                                    |
| "GitHub didn't connect" after approving                                                | Supabase couldn't finish the link. Supabase → **Logs** → **Auth** shows why.                                                                                                                                                                                                                                                                                                                                             |
| "Account deletion isn't available right now"                                           | `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) is missing in Vercel.                                                                                                                                                                                                                                                                                                                                             |
| "Payments aren't live yet" in production                                               | Billing is off: `DODO_API_KEY`, `DODO_WEBHOOK_SECRET`, `BILLING_SIGNING_SECRET` or `DODO_PRO_MONTHLY_PRODUCT_ID` is missing, or the key is from the other mode than `DODO_ENVIRONMENT` (the log says `billing.key_environment_mismatch`). Fix it and redeploy (step 10.7).                                                                                                                                               |
| Paid, but the plan never changes                                                       | The webhook isn't arriving or is refused. Dodo → **Developer** → **Webhooks** → the endpoint → **Logs** shows each delivery and our answer: 401 (`billing.webhook_invalid`) means the wrong `DODO_WEBHOOK_SECRET` (test and live differ) or a value changed without a redeploy; 503 (`billing.webhook_not_configured`) means the webhook or signing secret is missing or unreadable. Replay the message once it's fixed. |
| "We couldn't open billing: payments aren't set up right on our side"                   | Dodo refused the app's key (`INSUFFICIENT_PERMISSION`, or an IP allowlist). Check the key's permissions (step 10.3).                                                                                                                                                                                                                                                                                                     |
| "We couldn't cancel your subscription, so your account wasn't deleted"                 | Dodo didn't confirm the cancel, so the account was kept; trying again usually works. A 404 (`billing.cancel_not_found`) usually means a test-mode id meeting the live key: the go-live reset (step 10.12) clears those. "We can't cancel your subscription right now" means `DODO_API_KEY` is missing in production.                                                                                                     |
| `/api/health` answers 503                                                              | `DATABASE_URL` is missing or wrong, or the project is paused.                                                                                                                                                                                                                                                                                                                                                            |
| `migrate.ts`: `password authentication failed`                                         | Wrong password in the URL, or special characters not URL-encoded.                                                                                                                                                                                                                                                                                                                                                        |
| `migrate.ts`: `getaddrinfo ENOTFOUND db.<ref>.supabase.co`                             | That's the IPv6-only direct URL. Use the **Session pooler** string (step 3).                                                                                                                                                                                                                                                                                                                                             |
| `migrate.ts`: `... needs a session connection (port 5432), not the transaction pooler` | The build only has the 6543 pooler URL, and a `-- no-transaction` file needs a session. Add `POSTGRES_URL_NON_POOLING` (the **Session pooler** string, port 5432) to Vercel production and redeploy.                                                                                                                                                                                                                     |
| `migrate.ts`: `a lock it needs was still taken after 6 tries`                          | Something held that table for about 2 minutes (a long query, or a `vacuum full` in the SQL editor). Nothing from that file was applied. Deploy again.                                                                                                                                                                                                                                                                    |
| `migrate.ts`: `canceling statement due to statement timeout`                           | A statement in the first file not marked `done` ran over 2 minutes, and nothing from that file was applied. Start that file with `set local statement_timeout = '10min';` and deploy again.                                                                                                                                                                                                                              |
| `migrate.ts`: `left an unusable index`                                                 | A `-- no-transaction` file left an index unusable. Run the `drop index concurrently public.<name>;` it names in the SQL editor, then deploy again. A named `create index concurrently` that stopped part-way needs nothing: the next deploy drops and builds it again.                                                                                                                                                   |
