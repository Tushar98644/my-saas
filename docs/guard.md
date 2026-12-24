# The guard

A small program at Cloudflare (`workers/guard/`) that looks after Otto when nobody is watching. It runs outside Vercel and outside
the database, so it stays awake when the site is paused.

- **Every 5 minutes** it counts the site's visits. If somebody takes far too much, it finds who. Only if they had an "are you human"
  check and go on, it refuses them for 24 hours.
- **Every hour** it looks at the limits of a month. When a tenth of one goes in 24 hours, or 90% is used, that is news for the day's email.
- **Every evening at 22:03 India time** it sends the one email of the day (owner, 2026-12-24: never one for each block). It tells
  what happened, with the time, who, what it did and how to undo it, and it compares Vercel, Supabase, R2, the AI service, the emails and our own daily limits with what
  is allowed, looks whether our files at Cloudflare are there and new, under a subject like "Otto: all fine, and 1 event today", or "Otto: 2 things to look at".

## On Vercel's free plan

Everything below was tried with real questions on 2026-12-23.

| Vercel's free plan                                                 | So the guard                                                                                                                      |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Counts requests by address, program and page for the last 24 hours | Watches them, as on Pro                                                                                                           |
| Tells the server's work for the last 30 minutes only               | Adds it up itself, every 5 minutes                                                                                                |
| Doesn't tell ISR reads, ISR writes or data sent to a program       | Can't watch them: the daily email links to Vercel's Usage page                                                                    |
| Has 3 firewall rules, and all are ours                             | Adds one group to our own rule that refuses scrapers (address, or browser name and JA4 together), and takes it out after 24 hours |
| Has no free rule for a check of one scraper alone                  | Looks whether it had Vercel's own bot check. If not, everybody gets the check for one hour, and who then goes on is refused alone |

With the ten `[guard]` rules of step 5 (they need Pro) it checks one scraper alone. It uses them as soon as it sees one.

| What                                         | Limit                | Looks           | Alarm at                                                                                               | What is blocked                                                                                                        |
| -------------------------------------------- | -------------------- | --------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Visits                                       | `FLOOR_15MIN`        | every 5 minutes | that many in 15 minutes                                                                                | the program that makes most of them, after a check                                                                     |
| All visitors together                        | `PANIC_HOUR`         | every 5 minutes | that many in 1 hour                                                                                    | nobody: everybody gets the check for 1 hour                                                                            |
| One address                                  | `ADDRESS_DAY`        | every hour      | that many in 24 hours                                                                                  | that address, if it had a check and names no phone, Windows or Mac                                                     |
| One program, whatever addresses              | `PROGRAM_MINUTE`     | every 5 minutes | 25 a minute for 1 hour, nearly each for another page                                                   | that program where the guard has rules of its own or the owner's rule checks, else everybody gets the check for 1 hour |
| A Chrome of ten versions ago                 | `OLD_BROWSER_MINUTE` | every 5 minutes | 10 a minute for 1 hour                                                                                 | that version with that fingerprint, refused at once on the free plan                                                   |
| One program, slowly                          | `SLOW_DAY`           | every hour      | that many in 24 hours, nearly each for another page                                                    | as for one program                                                                                                     |
| All programs with new names and fingerprints | `ALL_MINUTE`         | every 5 minutes | that many a minute for 1 hour, past the 20 most read pages                                             | nobody alone: everybody gets the check for 1 hour                                                                      |
| The same, slowly                             | `OLD_BROWSER_DAY`    | every hour      | 3,000 in 24 hours                                                                                      | the same                                                                                                               |
| Everybody together, in a day                 | `ALL_DAY`            | every hour      | that many in 24 hours with page after page, or a tenth of what is left of the month whatever they read | nobody alone: everybody gets the check for 1 hour                                                                      |
| Files sent to us                             | `UPLOADS_DAY`        | every 5 minutes | that many in 24 hours                                                                                  | the same, for as long as they go on                                                                                    |
| Vercel requests                              | 1,000,000 a month    | every hour      | 100,000 in 24 hours                                                                                    | the program that makes most of them, from `PROGRAM_DAY` on, after a check                                              |
| Vercel server work                           | 4 hours a month      | every hour      | 24 minutes in 24 hours, or 90%                                                                         | nobody by itself                                                                                                       |
| Supabase data sent                           | 5 GB a month         | every hour      | 0.5 GB in 24 hours, or 90%                                                                             | nobody by itself                                                                                                       |
| R2 writes and reads                          | 1 and 10 million     | every hour      | a tenth in 24 hours, or 90%                                                                            | nobody by itself                                                                                                       |
| Database, emails, AI, our own limits         | each its own         | once a day      | 70% and 90%                                                                                            | our own limits shut by themselves, and Sentry writes at a third                                                        |
| Ready answers to common searches             | 30 hours old         | once a day      | older, or their files are gone                                                                         | nobody. Without them every search costs a request to Vercel                                                            |
| Job files the site reads                     | 48 hours old         | once a day      | older, or missing                                                                                      | nobody. Cloudflare deletes them after 72 hours: then the site has no jobs                                              |

## What it never does

- **Otto's own free tools, pages and sign-in are never closed for everybody.** The strongest thing it can do to all visitors is the
  "are you human" check for one hour, which a person passes in a few seconds.
- It never refuses a kind of browser or an address that did not get a check in the last 24 hours. Real visitors with exactly the same browser on
  Linux are refused together with a scraper.
- It never refuses a kind of phone or computer that most people use (Windows, Mac, iPhone, iPad, Android, Chromebook), and no address
  that many different people seem to share. Those can only get the check.
- It never touches Google, Bing or another bot that Vercel has verified. A name can be copied, so every rule leaves out the networks of
  Google and Microsoft, and the network of each verified bot that had the same kind of connection in the last 24 hours.
- It never touches the visits that can't answer a check: AI apps, our daily run, the payment service, the Chrome extension and the links
  in our emails. If they or the bots ask very often, it only tells you. (The check for everybody can't leave them out, only the bots. The
  payment service sends its messages again for a day.)
- It never closes an account, never pauses the site, never raises a budget, and never changes your own part of a firewall rule.
- What it can't read is "couldn't check" in the email, and counts as a thing to look at. It is never "fine". When Vercel's answers
  don't fit together, it does nothing and tells you.

## Its numbers

Each can be changed without code: a variable with that name in Cloudflare (Workers & Pages → `otto-guard` → Settings → Variables and Secrets, type **Text**). The code is public, so the numbers in
`src/config.ts` are only presets: **set your own for the first two rows**. Why each is what it is, and which to set, stands in
`docs/guard-numbers.md`, which stays on the owner's laptop and never goes to GitHub.

| Name                                                             | Is                                                                                           |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `FLOOR_15MIN`, `TIMES_NORMAL`, `PANIC_HOUR`                      | When the site is busy enough to look who it is                                               |
| `PROGRAM_MINUTE`                                                 | Visits a minute of one program that reads page after page                                    |
| `SLOW_DAY`                                                       | Visits a day of one program that reads page after page                                       |
| `ALL_MINUTE`                                                     | Visits a minute of all of them together, past the 20 most read pages                         |
| `ALL_DAY`, `UPLOADS_DAY`                                         | Visits of everybody in a day, and files sent to us                                           |
| `OLD_BROWSER_MINUTE`, `OLD_BROWSER_DAY`                          | Visits of one Chrome too old for people. `CHROME` in `decide.ts` says which are              |
| `PROGRAM_SHARE`, `PROGRAM_DAY`, `ADDRESS_DAY`, `STILL_BUSY_HOUR` | When one program or one address takes too much, and when it still does at the end of a block |
| `VERCEL_REQUESTS_MONTH`, `VERCEL_CPU_HOURS`                      | What Vercel includes. On Pro set the second one to what you want to pay for                  |
| `SUPABASE_EGRESS_GB`, `SUPABASE_DB_MB`, `SUPABASE_USERS`         | Supabase Free. On Pro set 250, 8000 and 100000                                               |
| `R2_WRITES_DAY`                                                  | Our own rule for the daily run                                                               |
| `R2_WRITES_MONTH`, `R2_READS_MONTH`, `R2_GB`                     | What Cloudflare gives for free                                                               |
| `EMAILS_MONTH`, `EMAILS_DAY`                                     | Resend's free plan                                                                           |

What doesn't change: every block ends after 24 hours, and stays a day longer only while it still knocks. It makes at most one new block in 5 minutes, so
that a mistake stays small. It takes growth for normal only slowly, a quarter in a week. Emails of one kind come once in 6 hours at
most. In the daily email "getting full" is 70% of a limit, or a month like the last 7 days that would pass it; "LOOK AT THIS" is 90%.
A month is always the last 30 days, so a full month shows only after the guard has run for 30 days.

## Switch it on

You need the site online with this version (it answers `/api/cron/guard`), and one active rule in Vercel's firewall that refuses
scrapers, before the "Bypass" rule.

**1. Put it on Cloudflare.** The owner's helper of step 2 does this too, when the guard isn't there yet. Without its keys it does
nothing yet.

```bash
cd workers/guard
npx wrangler@4 login
npx wrangler@4 kv namespace create GUARD
```

The last line prints an `id`. Put it into `wrangler.toml` in place of the zeros. Then `npx wrangler@4 deploy --var GUARD_MODE:act`.
(Without `--var GUARD_MODE:act` it only watches, and writes "if blocking were on".)

**2. The keys.** The owner's helper `guard-keys.command` (on the laptop, not in GitHub) asks for them one by one, opens each page and
puts each key where it belongs:

| Name                                                                           | Where                                                                                                          | Choose exactly                                                                                                                   | Lasts                                           |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `VERCEL_TOKEN`                                                                 | [vercel.com/account/tokens](https://vercel.com/account/tokens)                                                 | Scope: the team, then **All Projects**: a key for one project may not count the traffic. It can change every project of the team | 90 days. An email tells you when it has run out |
| `SUPABASE_TOKEN`                                                               | [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens)                         | Your organization, **Read only** for **Organization settings**, **Organization Billing And Invoices** and **Usage analytics**    | 90 days                                         |
| `CLOUDFLARE_TOKEN`                                                             | [dash.cloudflare.com/profile/api-tokens](https://dash.cloudflare.com/profile/api-tokens) → Create Custom Token | **Account**, **Account Analytics**, **Read**                                                                                     | No end                                          |
| `RESEND_API_KEY`                                                               | [resend.com/api-keys](https://resend.com/api-keys) → a new key                                                 | **Sending access**, only our domain                                                                                              | No end                                          |
| `SUPABASE_ORG`, `EMAIL_FROM`, `ALERT_TO`                                       | Typed in: the organization's page address, the sender, and your own email address                              |                                                                                                                                  |                                                 |
| `GUARD_SECRET`, `VERCEL_TEAM_ID`, `VERCEL_PROJECT_ID`, `CLOUDFLARE_ACCOUNT_ID` | The helper fills these in itself                                                                               | `GUARD_SECRET` also goes to Vercel: deploy the site once after it                                                                |                                                 |

On [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys) give the site's key a **credit limit** that resets **daily**.
That limit is the real stop for the AI bill.

**3. Test it.** Within 20 minutes come two emails:

- The daily email. Each line that says "couldn't check" names what is missing. If a line says "answered 403",
  that key may read too little: make it again exactly as in the table.
- Supabase answers its usage numbers to nobody yet ("This endpoint is not available yet", 2026-12-24): until it does, the
  email gives the page where to look, and the hourly check of its 5 GB sees nothing.
- "Otto: blocking is on, and it works". The guard has written a block that can stop nobody into the rule, read it back and taken it
  out. If this one doesn't come, it can't block yet: most often the rule stands behind "Bypass", and the daily email says so.

To see what it does right now: `npx wrangler@4 tail otto-guard`.

**4. If you want: an alarm for the guard itself.** On [healthchecks.io](https://healthchecks.io) (free) make a check with a period of 5
minutes and a grace time of 20 minutes, and put its ping address into `HEARTBEAT_URL` (`npx wrangler@4 secret put HEARTBEAT_URL`). It
writes to you when the guard is dead, or when its emails don't go out (most often Resend's 100 of the day are used up). When the guard is
dead and you can't start it again the same day, take its groups out of the rule (see below): nobody ends them any more.

**5. Only on Vercel Pro: rules of its own.** They are made once, switched off, and hold nothing yet:

```bash
for name in "[guard] address 4" "[guard] address 3" "[guard] address 2" "[guard] address" \
  "[guard] scraper 6" "[guard] scraper 5" "[guard] scraper 4" "[guard] scraper 3" "[guard] scraper 2" "[guard] scraper"; do
  vercel firewall rules add "$name" --action deny --no-enable --yes \
    --condition '{"type":"ip_address","op":"eq","value":"192.0.2.1"}'
  vercel firewall rules move "$name" --position 2
done
vercel firewall publish
```

Type `y` at each question: just pressing Enter means no. (`192.0.2.1` is an address that nobody in the world has.) The ten must stand
right after rule 1 and before "Every visitor" and "Bypass". Switch **Observability Plus** off (Settings → Billing): the guard doesn't
need it, and it costs $1.20 for each million events.

## Undo a block

Open [Vercel's Firewall page](https://vercel.com/d?to=%2F%5Bteam%5D%2F%5Bproject%5D%2Ffirewall&title=Go+to+Firewall) and the rule that
the email names. Delete only the group with the path `/guard-until-…` that the email names, and press Publish. (A `[guard]` rule of its
own you just switch off.) The guard doesn't put it back before its end time. To end the check for every visitor: the three dots at the
top right, "Disable Attack Mode".

If you have changes of your own on that page that are not published yet, look at the guard's groups and rules before you press Publish: an old
draft can switch a block on or off again. The guard reads the rules every 5 minutes and ends what is over.

## Switch it off

- **No more blocking:** set `GUARD_MODE` to `watch`. It still ends its old blocks and sends the daily email.
- **Everything:** Cloudflare → `otto-guard` → Settings → Triggers → delete the cron trigger. Then take its
  groups and rules out in Vercel, because nobody ends them any more.

## What it can't do

- It can't be 100% sure. The daily limits inside the site ([architecture.md](architecture.md)) are what holds a scraper that it can't
  tell from people.
- Money limits are not its work. Switch on the services' own alarms by hand: Vercel's spending stop on Pro ([setup.md](setup.md) 1b), Cloudflare's
  budget alert, Sentry's spike protection, PostHog's billing limits.
- It can't read Vercel's ISR reads, ISR writes and data sent: Vercel answers that question only with Observability Plus. Look at Vercel's
  [Usage page](https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fusage&title=Go+to+Usage), which the daily email links to.
- The server's work is what the guard has added up since it was switched on. When it misses a run, those 5 minutes are missing.
- A rule holds 25 groups. When ours is full it can block nobody more, and says so.
- Its emails share Resend's free 100 a day with the site's. On a day when they are used up its emails wait, and healthchecks.io writes to
  you instead.

## For whoever changes it

`src/decide.ts` and `src/rules.ts` hold every decision and ask no service; `watch.ts` is one run of 5 minutes, `daily.ts` and
`services.ts` the daily email, `words.ts` every word the owner reads. The names of the ready answers' files come from the site's own
`src/features/board/lib/ready.ts`, so after a change there deploy the guard again. The firewall is the only record of what is blocked: target, step and end
time are in the rule itself, or in the group's path that nobody asks for (`/guard-until-…`). `testing.ts` is a small copy of Vercel, and `watch.test.ts` replays December's attack, copies of Googlebot, a
viral day, an office and a dead Vercel against it. The site's part is `src/lib/cron/guard.ts`, which only reads.
