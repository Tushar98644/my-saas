# The guard

A small program at Cloudflare (`workers/guard/`) that looks after Otto when nobody is watching. It runs outside Vercel and outside
the database, so it stays awake when the site is paused.

- **Every 5 minutes** it counts the site's visits. If somebody takes far too much, it finds who, and gives them an "are you human"
  check. Only if they pass the check and go on, it refuses them for 24 hours.
- **Every morning at 8:03 India time** it compares Vercel, Supabase, R2, the AI service, the emails and our own daily limits with what
  is allowed, and sends one email: "Otto: all fine", or "Otto: 2 things to look at".

## What it never does

- **Otto's own free tools, pages and sign-in are never closed for everybody.** The strongest thing it can do to all visitors is the
  "are you human" check for one hour, which a person passes in a few seconds.
- It never refuses a kind of browser or an address that did not get the check first. Real visitors with exactly the same browser on
  Linux are refused together with a scraper.
- It never refuses a kind of phone or computer that most people use (Windows, Mac, iPhone, iPad, Android, Chromebook), and no address
  that many different people seem to share. Those can only get the check.
- It never touches Google, Bing or another bot that Vercel has verified. A name can be copied, so every rule leaves out the networks of
  Google and Microsoft, and the network of each verified bot that had the same kind of connection in the last 24 hours.
- It never touches the visits that can't answer a check: AI apps, our daily run, the payment service, the Chrome extension and the links
  in our emails. If they or the bots ask very often, it only tells you. (The check for everybody can't leave them out, only the bots. The
  payment service sends its messages again for a day.)
- It never closes an account, never pauses the site, never raises a budget, and never changes your own firewall rules.
- What it can't read is "couldn't check" in the email, and counts as a thing to look at. It is never "fine". When Vercel's answers
  don't fit together, it does nothing and tells you.

## Its numbers

Each can be changed without code: a variable with that name in Cloudflare (step 6 shows where). The code is public, so the numbers in
`src/config.ts` are only presets: **set your own for the first two rows**. Why each is what it is, and which to set, stands in
`docs/guard-numbers.md`, which stays on the owner's laptop and never goes to GitHub.

| Name                                                             | Is                                                                                           |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `FLOOR_15MIN`, `TIMES_NORMAL`, `PANIC_HOUR`                      | When the site is busy enough to look who it is                                               |
| `PROGRAM_SHARE`, `PROGRAM_DAY`, `ADDRESS_DAY`, `STILL_BUSY_HOUR` | When one program or one address takes too much, and when it still does at the end of a block |
| `VERCEL_REQUESTS_MONTH`                                          | What Vercel Pro includes. A month above it costs $20 more from the next month on             |
| `SUPABASE_EGRESS_GB`, `SUPABASE_DB_MB`, `SUPABASE_USERS`         | Supabase Free. On Pro set 250, 8000 and 100000                                               |
| `R2_WRITES_DAY`                                                  | Our own rule for the daily run                                                               |
| `R2_WRITES_MONTH`, `R2_READS_MONTH`, `R2_GB`                     | What Cloudflare gives for free                                                               |
| `EMAILS_MONTH`, `EMAILS_DAY`                                     | Resend's free plan                                                                           |

What doesn't change: every block ends after 24 hours, and the guard then looks again. It makes at most one new block in 5 minutes, so
that a mistake stays small. It takes growth for normal only slowly, a quarter in a week. Emails of one kind come once in 6 hours at
most. In the morning email "getting full" is 70% of a limit, or a month like the last 7 days that would pass it; "LOOK AT THIS" is 90%.
A month is always the last 30 days, so a full month shows only after the guard has run for 30 days.

## Switch it on

You need: Vercel Pro on the new account, the firewall rules of [setup.md](setup.md) 1b, and the site deployed with this version (it
answers `/api/cron/guard`). It takes about half an hour.

On a new Pro account Vercel has **Observability Plus** switched on: $1.20 for each million events, of which Flat Rate CDN pays only those
of page requests. Switch it off (Settings → Billing → Observability Plus), as the guard should not need it. If the first email then
says that Vercel's traffic count refused the question or left a part of the time out, switch it on again.

**1. An alarm for the guard itself.** On [healthchecks.io](https://healthchecks.io) (free) make an account and a check:

- Name: `Guard needs a look`
- Period: 5 minutes. Grace time: 20 minutes.
- Copy its ping address. That is `HEARTBEAT_URL`.

Its email means one of two things, and the check's page shows which:

- **The last ping says "its emails don't go out":** the guard works and still stops scrapers. Leave the rules on, and look at Resend:
  most often its 100 emails of the day are used up.
- **No ping came at all:** the guard is dead or can't remember anything. Look at its logs (step 5). If you can't start it again the same
  day, switch off its `[guard]` rules in Vercel, because nobody ends them any more.

**2. The keys.** Make each one, and keep it in your password manager until step 4.

| Name                    | Where                                                                                                          | Choose exactly                                                                                                                                                         | Lasts                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `VERCEL_TOKEN`          | [vercel.com/account/tokens](https://vercel.com/account/tokens)                                                 | Scope: your team, then **only this project**. Vercel has no key that can only read or only change the firewall, so this one can change the whole project: keep it safe | 90 days. Then make a new one; an email tells you when it has run out |
| `VERCEL_TEAM_ID`        | Vercel → your team → Settings → General                                                                        | Starts with `team_`                                                                                                                                                    |                                                                      |
| `VERCEL_PROJECT_ID`     | Vercel → the project → Settings → General                                                                      | Starts with `prj_`                                                                                                                                                     |                                                                      |
| `SUPABASE_TOKEN`        | [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens)                         | Your organization, and two permissions: **Organization settings: Read only** and **Usage analytics: Read only**                                                        | 1 year (it offers 7 days first)                                      |
| `SUPABASE_ORG`          | The address of your organization's page: `supabase.com/dashboard/org/`**this part**                            |                                                                                                                                                                        |                                                                      |
| `CLOUDFLARE_TOKEN`      | [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens) → Create Custom Token | One permission: **Account**, **Account Analytics**, **Read**                                                                                                           | 1 year                                                               |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare → Workers & Pages, on the right side                                                                |                                                                                                                                                                        |                                                                      |
| `GUARD_SECRET`          | Make it yourself: `openssl rand -hex 32`                                                                       | The same value here and on Vercel: `vercel env add GUARD_SECRET production`, then deploy the site again. It opens one page of numbers and nothing else                 | No end                                                               |
| `RESEND_API_KEY`        | [resend.com/api-keys](https://resend.com/api-keys) → a new key                                                 | **Sending access**, only our domain                                                                                                                                    | No end                                                               |
| `EMAIL_FROM`            |                                                                                                                | The same as on Vercel, like `Otto Sensei <otto@…>`                                                                                                                     |                                                                      |
| `ALERT_TO`              |                                                                                                                | Your own email address                                                                                                                                                 |                                                                      |

On [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys) give the key that the site already uses a **credit limit** that
resets **daily**. That limit is the real stop for the AI bill. The guard needs no key of its own there: our site tells it the numbers.

**3. The guard's own firewall rules.** They are made once, switched off, and hold nothing yet. The guard may change only these ten.
Paste this in the project's folder:

```bash
for name in "[guard] address 4" "[guard] address 3" "[guard] address 2" "[guard] address" \
  "[guard] scraper 6" "[guard] scraper 5" "[guard] scraper 4" "[guard] scraper 3" "[guard] scraper 2" "[guard] scraper"; do
  vercel firewall rules add "$name" --action deny --no-enable --yes \
    --condition '{"type":"ip_address","op":"eq","value":"192.0.2.1"}'
  vercel firewall rules move "$name" --position 2
done
vercel firewall publish
```

**Vercel asks a question for each move and one for `publish`: type `y` each time.** Just pressing Enter means no, and the rule then stays
at the end. (`192.0.2.1` is an address that nobody in the world has.)

Then look at the Firewall page: the ten must stand right after rule 1 and before "Every visitor" and "Bypass". Behind "Bypass" they would
do nothing for `/api/`. You can also drag them there. The morning email says so when they stand wrong.

**4. Put it on Cloudflare.** Paste one line at a time:

```bash
cd workers/guard
npx wrangler login
npx wrangler kv namespace create GUARD
```

The last line prints an `id`. Put it into `wrangler.toml` in place of the zeros. Then paste this. It asks for each value of step 2 and
once whether it may create the Worker (yes):

```bash
for name in HEARTBEAT_URL VERCEL_TOKEN VERCEL_TEAM_ID VERCEL_PROJECT_ID SUPABASE_TOKEN SUPABASE_ORG \
  CLOUDFLARE_TOKEN CLOUDFLARE_ACCOUNT_ID GUARD_SECRET RESEND_API_KEY EMAIL_FROM ALERT_TO; do
  npx wrangler secret put "$name"
done
npx wrangler deploy
```

**5. Test it.**

- Within 20 minutes you get the first morning email (Cloudflare takes up to 15 minutes to start a new timer). Each line that says
  "couldn't check" names what is missing, like "VERCEL_TOKEN is not set": put that value again with `npx wrangler secret put NAME`.
- If the Vercel line says "answered 403", the key for one project is not enough: make `VERCEL_TOKEN` again with "All Projects" of the
  team.
- Every morning the guard also asks the questions that it needs only in an attack. If one of them doesn't work, the Vercel line says
  so. Don't go on to step 6 before that line is gone.
- If it says "its count comes late", up to 15 minutes are fine: the guard then acts that much later.
- healthchecks.io must show the check as green.
- The next day, compare "requests reached the site" with Vercel's Usage page. They should be close. If they are far apart, don't go
  on to step 6.
- To see what it does right now: `npx wrangler tail`. To get the first email again: `npx wrangler kv key delete state --binding GUARD --remote`
  (it then forgets what a normal day is, and learns it again in a day).

**6. From watching to blocking.** It starts by only watching: it writes "if blocking were on" and changes nothing. After a week, if
those emails were right:

- Cloudflare → Workers & Pages → `otto-guard` → Settings → Variables and Secrets → Add → type **Text**, name `GUARD_MODE`, value `act` → Deploy.
- Within 5 minutes you get "Otto: blocking is on, and it works". It has then written a whole rule into one of its own, still switched
  off, and read it back. If that email doesn't come, blocking does not work yet: most often its rules stand behind "Bypass" (step 3).
- In the same place set your own numbers (`docs/guard-numbers.md`), each as type **Text**. "5,000" and "5000" are the same.

## Undo a block

Open [Vercel's Firewall page](https://vercel.com/d?to=%2F%5Bteam%5D%2F%5Bproject%5D%2Ffirewall&title=Go+to+Firewall), switch off the rule
that the email names, and press Publish. The guard leaves it off until its end time, which stands in the rule's description. To end the
check for every visitor: the three dots at the top right, "Disable Attack Mode".

If you have changes of your own on that page that are not published yet, look at the `[guard]` rules before you press Publish: an old
draft can switch a block on or off again. The guard reads the rules every 5 minutes and ends what is over.

## Switch it off

- **No more blocking:** set `GUARD_MODE` to `watch`. It still ends its old blocks and sends the morning email.
- **Everything:** Cloudflare → `otto-guard` → Settings → Triggers → delete the cron trigger. Then switch off all
  `[guard]` rules in Vercel, because nobody ends them any more.

## What it can't do

- It can't be 100% sure. The daily limits inside the site ([architecture.md](architecture.md)) are what holds a scraper that it can't
  tell from people.
- Money limits are not its work. Switch on the services' own alarms by hand: Vercel's spending stop ([setup.md](setup.md) 1b), Cloudflare's
  budget alert, Sentry's spike protection, PostHog's billing limits.
- It doesn't read Vercel's data transfer or function time. The spending stop covers function time, but not data transfer: that is a part of
  the Flat Rate plan (1 TB a month with Pro), and more of it moves the plan up a step, like requests. Look at Vercel's Usage page once a week.
- Its emails share Resend's free 100 a day with the site's. On a day when they are used up its emails wait, and healthchecks.io writes to
  you instead.

## For whoever changes it

`src/decide.ts` and `src/rules.ts` hold every decision and ask no service; `watch.ts` is one run of 5 minutes, `morning.ts` and
`services.ts` the morning, `words.ts` every word the owner reads. The firewall is the only record of what is blocked: target, step and end
time are in the rule itself. `testing.ts` is a small copy of Vercel, and `watch.test.ts` replays December's attack, copies of Googlebot, a
viral day, an office and a dead Vercel against it. The site's part is `src/lib/cron/guard.ts`, which only reads.
