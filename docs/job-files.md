# Job files (R2)

Every job the app shows can come from files in Cloudflare R2 instead of the job tables in Supabase (`job_packs`,
`job_words`, `job_posts` and the tables beside them), so the app's database keeps only user and app data. Code:
`src/lib/r2` (SigV4 signer, small S3 client), `src/features/jobs/lib/files` (layout, formats, export, reader, pages),
`scripts/jobs/jobs-export.ts`, `scripts/db/jobs-cutover.ts`. Tests: `src/features/jobs/lib/files/job-files.test.ts` (AWS's SigV4
example, a fake S3 that checks every signature, the 5 GB guard, and the same answers from the files as from
`job_packs` for matches, the map, rows, copies, counts, search, links, companies and history).

## Buckets and files

Each export first deletes every run's files but the live one's (`prune.ts`), then writes its own run under
`v/<day>/<run>/`, so R2 holds two runs at most. The one before goes hours later, when nobody reads it any more
(`scripts/jobs/jobs-prune.ts`, in `company-details.yml`); both buckets also delete everything under `v/` after 3 days. The run's files
(immutable, a year's cache) go up first, then `latest.json` (60 s cache) in the public bucket, last, so a reader never sees half
a run.

| File                        | Bucket  | What                                                                                                                                                                                                                                                                                                                                 |
| --------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `latest.json`               | public  | `{version, at, builtAt, jobs}`: which run to read                                                                                                                                                                                                                                                                                    |
| `meta.br`                   | private | counts, skills (id, weight), boards (no link patterns), companies, visa facts of the companies with jobs, word file list, boards with posts                                                                                                                                                                                          |
| `scan.br`                   | private | every job's hot fields as typed arrays in id order: id, board, posted, facts, occ, city, group, url hash, company/places/location dictionary indexes, skills, pay range (min, max, currency and period code; `src/features/jobs/lib/facts/pay.ts`). The match scan, the map, counts, the post checker and hiring signals run over it |
| `cards/b<0..63>.bin`        | private | 128 card shards after each other (lengths in meta's `bundles.cards`), read by byte range: each job's cold fields (packs.ts `coldOf`) by `id % 8192`, with its history (`hp`, `hf`); no link, no board job id, no post                                                                                                                |
| `words/b<n>.bin`            | private | word files after each other, about 1 MB a bundle (places in meta's `bundles.words`): the search postings (`job_words`) by a word's first two characters (hex), the remote list `_r`, id maps `_m<k>`                                                                                                                                 |
| `links/b<0..1>.bin`         | private | 128 link shards after each other (lengths in meta's `bundles.links`): each job's board id (`ext`) and whole apply link                                                                                                                                                                                                               |
| `posts/b<0..1>.bin`         | private | the same for the post shards: feed posts (Brotli)                                                                                                                                                                                                                                                                                    |
| `templates.br`              | private | boards' link patterns (a pattern plus a board id is a link)                                                                                                                                                                                                                                                                          |
| `company-pages/b<0..1>.bin` | private | the same for the company page shards (their lists hold links); read by the deploy's build                                                                                                                                                                                                                                            |
| `pages.br`                  | private | the startup hub, every facet, the hiring report and the company list, worked out by the export; a job posted in more places counts once, as on the board (`foldedIds`)                                                                                                                                                               |

`bundles.per` says how many shards a file holds; a run without it (before 2026-12-22) holds 32, and one without a kind's
lengths has one `<shard>.br` file a shard. The reader still reads both. Cards leave out the pack's own keys (`dedupes`,
`hashes`): nobody reads them here, and they were a tenth of the files.

No job file is public but the pointer (a test checks it): the scan and the cards together are the whole job list, and
until 2026-12-22 anyone could download them in one go. The browser reads only answers, pages and logos itself. A run
written before then says no `closed` in `latest.json`, and its scan, cards, words and meta are read from the public
bucket. The server reads the rest with the read-only
key and the paywall (`src/features/jobs/lib/match/paywall.ts`, the links route, `api/jobs/[id]`) strips them for guests and Free
exactly as before. Without the read key a server can read no jobs, and says so.

## Flags and environment

| Variable                                                              | Where                      | Meaning                                                       |
| --------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------- |
| `JOBS_FROM_FILES=1`                                                   | Vercel, local              | the app reads jobs from the files, not `job_packs`            |
| `JOB_FILES_DIR`                                                       | local                      | read a folder (`.jobs-data`) instead of R2                    |
| `JOBS_DATA_URL`                                                       | Vercel                     | public files (default `https://data.ottosensei.com`)          |
| `R2_ACCOUNT_ID`, `R2_READ_ACCESS_KEY_ID`, `R2_READ_SECRET_ACCESS_KEY` | Vercel (also at build)     | private reads                                                 |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`                            | GitHub secrets             | the export's writer key                                       |
| `JOB_FILES_EXPORT=1`                                                  | GitHub repository variable | turns on the daily workflow's Job files step                  |
| `JOB_DB_IN_CI=1`                                                      | GitHub repository variable | the daily workflow keeps the jobs in its own database (below) |
| `JOB_DB_DIR`, `JOB_DB_RUNS`, `APP_DATABASE_URL`                       | set by the workflow        | the job database folder, its run count, Supabase              |

Reads use `node:http(s)` with kept-alive sockets, not `fetch`, so Next never keeps a file in its data cache (ISR
writes) or turns a static page dynamic. A warm instance keeps the run's meta and scan, 600 card shards, all link
shards and 200 post shards; `latest.json` is asked again after a minute. A scan is opened while it still downloads.
The daily run's Page cache step (`/api/cron/jobs-cache`) makes production read the new run and stamp
`job_files_state.served_at`, once a run.

The board's API answers are kept by the CDN until the next run is due (`untilNextRun` in
`src/features/board/lib/http.ts`; "last 24 hours" for an hour), then asked again every 15 minutes. The first lines of
a post (`/api/board/[id]/post`) read the job's own card, link and post, never the scan.

## Local dev

1. Stop the dev server (PGlite lets one process own `.pglite`).
2. `bun scripts/jobs/jobs-export.ts --local` writes `.jobs-data/` from the local database (seed jobs first if empty).
3. Start the dev server with `JOBS_FROM_FILES=1 JOB_FILES_DIR=.jobs-data`.

## Job database in the workflow (Phase 2, `JOB_DB_IN_CI`)

Until this is on, ingest, title vectors, the match index, company pages, visa registers and the export run against
`DATABASE_URL` (Supabase), and each export reads the whole job store out of it (about the database's size a day,
near the 5 GB monthly egress). With the repository variable `JOB_DB_IN_CI=1` the Daily workflow keeps its own job
database instead: a PGlite folder (`$RUNNER_TEMP/job-db`) that every job step opens through `JOB_DB_DIR`
(`src/db/job-db.ts`; `src/db/local.ts` applies any new migration to it on open, as a deploy does). Code:
`scripts/db/job-db.ts`, `src/features/jobs/lib/db` (state, archive, bootstrap). Tests: `src/features/jobs/lib/db/job-db.test.ts`.

Run order with it on: **Job database** (restore, or bootstrap) → Jobs (visa registers refresh inside it when due; the
new titles are embedded beside it) → Title vectors (what still waits, in one go, then the `--app` titles) → Match index →
Company pages → **Files**. Files runs its parts side by side (`.github/scripts/part.sh`: each with its own limit, its
name on its log lines and its result in the summary): the company page files (`--from-cache`, no database) beside the
job files; then, once those are written, the job database's save beside the job list pages, and after the lists the
ready answers (two processes while both fit the runner's memory, to 1.6 million jobs, then one). When the page build
fails, the company and list pages stay as they were, the rest goes on and the step ends red. Only one
process may open the database, so the save waits for the export; the answers and lists read the new job files. If Files
ends before its save, a step of its own saves the database.
The job steps get an empty `DATABASE_URL`, so they can reach only `JOB_DB_DIR`; when the restore failed they stop
with an error rather than write to Supabase.

**Row check.** The merge adds up its own numbers (jobs before + added - closed - tidied) and counts what it left
(`collect.ts checkRows`); the match index build must leave as many as it found. When they differ the step fails with
both numbers and empties `JOB_DB_DIR` (`refuseJobDb`), so nothing after it runs on that database: it is neither saved
nor exported, the site keeps yesterday's files and the next run starts from yesterday's archive. Until 2026-12-22 a
cache smaller than some reads (`packs.ts partJobs`) dropped about 10,000 jobs a run without a word.
`company-pages.yml` refuses to run (use Daily with `full`).

State in the private bucket, under `state/jobs-db/` (outside `v/`, so the 3-day rule never deletes it):

| Key                                  | What                                                                                                    |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `state/jobs-db/<time>-<run>.tar.zst` | the PGlite folder after a vacuum and a clean shutdown (tar, then zstd -3), never overwritten            |
| `state/jobs-db/current.json`         | the pointer: newest archive's key, sha256, size, `runs` (runs restored since the bootstrap), 2 previous |

A save writes the archive, then the pointer, then deletes archives the pointer no longer names (it keeps 2). A
restore takes the newest archive whose checksum matches, else the one before (with a warning). A save refuses,
writing nothing, when both buckets would pass the 5 GB guard. Every save runs `vacuum full` (PGlite has no autovacuum,
and a plain one never shrinks the files: 1,771 MB on disk held 300 MB of jobs, 2026-12-21). R2 use: about 3 reads and 3 writes a day, and
2 archives of storage. Supabase then sees only: people's chosen titles (`title-vectors-ci.ts share|waiting|save|prune
--app`) and the `job_files_state` marker (`APP_DATABASE_URL`).

With `JOB_DB_DIR` set the caps are sized for 2.5 million jobs (`STORE_LIMITS` in `store.ts`: 20,000 a board, 600,000 a
register, 3M jobs, 1,500 MB job database; `HISTORY_MAX_ROWS` 3M keys); a board over its cap is logged (`jobs.over_cap`); without it they stay at Supabase's (1,000, 550K, 175 MB,
150K). R2 is then the limit: 2 archives plus two runs of job files under 5 GB.

Bootstrap: one manual Daily run with `bootstrap_job_db` copies the 12 job tables (`JOB_TABLES` in
`src/features/jobs/lib/db/bootstrap.ts`) from Supabase with `COPY ... (format binary)`: one read of about the job tables' size
(150 to 175 MB today), the last job egress. It refuses unless production has served the job files
(`job_files_state.served_at`). It keeps any older archives as a way back.

Locally (no R2, no Supabase): `bun scripts/db/job-db.ts bootstrap --dir /tmp/jobdb --from-pglite .pglite` (dev server
stopped), then `JOB_DB_DIR=/tmp/jobdb bun scripts/matching/title-vectors-ci.ts rebuild`, `JOB_DB_DIR=/tmp/jobdb bun
scripts/jobs/jobs-export.ts --dir /tmp/files`, and `bun scripts/db/job-db.ts save|restore --dir /tmp/jobdb --store /tmp/state`.

### What stays in Supabase after the drop

| Table                                                                                                     | Why                                                                                |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `titles` (people's chosen titles plus about 3 days of shared job-title codes)                             | `semantic.ts` reads a person's role and résumé titles; a few MB, pruned at 14 days |
| `job_files_state`                                                                                         | one row: the export marker and `served_at`                                         |
| `saved_jobs`, `applications`, `match_cache`, `match_events`, `company_alerts`, `user_settings.job_alerts` | people's data: job ids, keys and snapshots, no reference to a job table            |

Content stats (`scripts/jobs/content-stats.ts`) read `JOB_DB_DIR` when it is set (`content-stats.yml` restores a
read-only copy when `JOB_DB_IN_CI` is 1). For a copy on a laptop:
`R2_ACCOUNT_ID=… R2_READ_ACCESS_KEY_ID=… R2_READ_SECRET_ACCESS_KEY=… bun scripts/db/job-db.ts restore --dir /tmp/jobdb`,
then run a script with `JOB_DB_DIR=/tmp/jobdb`. The searched Matches path still reads every match's card.

## Region scans

At 2 million jobs the whole scan is about 65 MB to fetch and 0.6 s to decode, so each run also writes the scan split
by region (`src/features/jobs/lib/files/regions.ts`): `v/<run>/scan/<file>.br` for `north_america` (with Mexico), `latam`,
`europe`, `middle_east`, `africa`, `south_asia`, `east_asia`, `southeast_asia_oceania`, `russia`, `other` and `shared`, with
each file's job count in `meta.regions`. A job is in a region when every place token it has points at that region
alone. Anything else goes to `shared`, which every reader loads: no place, worldwide (`*`), several regions, or an
opening whose copies are in different files (an opening and its copies always share a file). Matches and the
Matches map (`match-index.ts`, through `regionFiles(query.places)`) and their copies read only `shared` plus the
regions the person's one-region place tokens reach. "Anywhere", a run without region files, or an instance that
holds the whole scan already, read the whole scan. Rows by id, search, the job map's search path, counts, hiring
signals and the post check still read the whole scan (`jobFiles()`); meta-only readers use `jobRun()`.

Measured on synthetic data (2M jobs, a guessed worldwide mix, 15% copies), decode times on this laptop:

| Read                                | Jobs     | MB       | Decode (and merge) |
| ----------------------------------- | -------- | -------- | ------------------ |
| whole scan ("anywhere")             | 2.0M     | 65.0     | 0.58 s             |
| US (shared + north_america)         | 944K     | 34.7     | 0.28 s             |
| Germany or Europe (shared + europe) | 673K     | 26.0     | about 0.2 s        |
| India (shared + south_asia)         | 424K     | 17.2     | about 0.15 s       |
| one region file alone               | 19K–708K | 0.9–25.3 | 10–270 ms          |

Parity: `regions.test.ts` checks every country and group gets every job, and every copy, that the places filter can
keep, row for row. `job-files.test.ts` checks that Matches on region files rank the same as the database for 7
place lists.

## Board ids (2026-12-19)

A job's id is its board times 2^38 plus 38 bits of hash (`src/features/jobs/lib/store/codes.ts`). Boards 1 to 32,767 keep the positive ids they always had; boards 32,768 to 65,534 (`MAX_BOARD_ID`) take negative ids (`-1 - ((board - 32,768) * 2^38 + hash)`), so every id stays a safe JS integer and no old id, public id or file changes. `boardOfId` and `BOARD_OF_ID_SQL` read the board back either way. The public id is 72 bits of hex, negative ids as two's complement (they start with `f`). In the files the scan's `board` column is a Uint16Array (fits 65,535), `id` a Float64Array, word `#m` rows signed BigInt64, and card, link and post shards are taken as a non-negative remainder (`layout.ts`), so files written before keep reading. The database columns went from smallint to integer in `20261219020000_wide_board_ids.sql`; 26,005 boards were in use when it was written.

## Collectors (the job read as a matrix, `JOB_DB_IN_CI` only)

At 1.5 to 2 million jobs one Jobs step can't read every board inside GitHub's 6 hours at each host's pace, so with
`JOB_DB_IN_CI=1` the Daily workflow splits the read (`src/features/jobs/lib/read/collect.ts`, `scripts/jobs/jobs-ingest-ci.ts
--collect N` and `--merge DIR`). Without it the workflow is one job, as before.

1. **Collect 1–6** (side by side, the read stops itself at `collect_minutes`, 100): each restores a read-only copy of
   the job database, reads its own due boards (`collectorOf`), and appends one JSON line a read to `collector-N.jsonl`,
   sent to the private bucket as `v/collect/<run>-<attempt>/collector-N.jsonl.gz` (`read/collect-files.ts`,
   `scripts/jobs/collect-files.ts`). Never an Actions artifact, as until 2026-12-22: anyone signed in to GitHub can
   download a public repository's, and these files hold the apply links and packed posts. A post the copy already holds with the same hash is a line of the list;
   a new or changed one goes as what saving needs of it (`normalizeJob`'s facts, words and title key, a feed's post
   packed), never its text: working that out was two thirds of the merge's time, and the text most of the file.
   Nothing else is written to R2, and nothing to Supabase. A small job before them (Room in R2) lists the buckets once
   for the 5 GB guard of all six; past it a collector's file is refused, as if that collector had failed.

   | Collector | Boards                                                                                                                                                             | Pace                                       | Workers |
   | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ | ------- |
   | 1         | Workable, half its boards a day (`onItsDay`: alternating by the token's hash)                                                                                      | 3 s, one host                              | 2       |
   | 2         | Greenhouse, Ashby, Lever (and its EU instance), Gem, Pinpoint, Jobvite                                                                                             | each service its own                       | 8       |
   | 3         | Recruitee, Personio, Teamtailor, Homerun, JazzHR (every other day), Zoho, JobScore, Manatal, HireHive, softgarden, EasyCruit, PageUp                               | 1 s a service (JazzHR 0.5 s, PageUp 1.5 s) | 15      |
   | 4         | Workday `wd1` and the small shards                                                                                                                                 | 1.5 s a shard, one request at a time       | 16      |
   | 5         | Workday `wd5`, `wd3`, `wd12`, `wd103`, `wd108`                                                                                                                     | 1.5 s a shard                              | 16      |
   | 6         | The feeds and registers (Himalayas, Remote OK, Jobicy, USAJOBS, JobTech, MPSV, Работа в России and others), SAP SuccessFactors, Phenom and Talentsoft sites, HRMOS | each its own (a career site and HRMOS 1 s) | 10      |

2. **Daily** (after all of them, whatever they did): restores the job database, fetches each collector's newest
   file of this run (of any attempt, so running only the failed jobs again works), and the Jobs step saves each line through `saveJobs`, `boardFailed` and `dueAgain` (`applyCollected`),
   then tidies and refreshes the skill weights; the steps after it run as before. A collector that failed or ran
   out of time loses only the boards it hadn't read (still due tomorrow); a file cut mid-line keeps every whole line
   before it. The files are deleted once all were merged and the job database is saved, with any an earlier run left;
   `prune.ts` never touches them, and the bucket's 3-day rule on `v/` takes the rest. The bootstrap run has no collectors (no database to copy yet) and reads as one job.

Workday with the CI job database (`workday.ts`): 5,000 jobs a site (100 on Supabase); a day read lists only the newest
jobs (pages until one holds nothing new, at most 10) and a full read falls on each site's own weekday
(`fullReadDay`), or on the next read after it: a site is read every other day, half of them each day (`onItsDay`; all
on the same day took `wd3` 115 minutes on 2026-12-21), and one missed on its day used to wait another week. A job closes after two full reads without it, so within about two weeks; a site not read yet is read in full. A list entry adds a job
(title, place, date, link) without its post (`STORE_LIMITS.listOnlyRows`, stored with `listedOnlyHash` so a later
read fetches the post); each shard may read 750 posts a run (`postsPerShard`) and the rest wait, or are read live
when someone opens the job. One request at a time per shard (`pacer(…, shardPace)`), robots.txt once a run per
host, and a shard that answers with a Cloudflare challenge or a 429 stops for the run (`isShardStop`), its sites
left due; a tenant's own 403 fails only that site.

A site of any other system whose newest job is over 45 days old, or that lists none, is read every third day
(`quietBoards`): its closings are still found within a week, and the host's time goes to the sites that change.

### Size at 2.5 million jobs (from the run of 2026-12-21)

| What                                   | Measured at 1.3 million | At 2.5 million                        |
| -------------------------------------- | ----------------------- | ------------------------------------- |
| Job database after `vacuum full`       | 599 MB                  | 1,150 MB, under the 1,500 MB guard    |
| Archive (`tar.zst -3`)                 | 405 MB                  | 780 MB each, 1.6 GB for the 2 kept    |
| Job files a run                        | 333 MB                  | 640 MB, 1.3 GB for the 2 runs at most |
| Ready answers, pages, logos (estimate) | under 0.9 GB            | the same (they follow companies)      |
| **R2, as the 5 GB guard counts it**    |                         | **about 3.8 GB**                      |

A save uploads the new archive before it deletes the oldest, so for some seconds R2 holds 0.8 GB more. A large register
whose posts were kept (about 1.3 KB each) would add 600 MB to the database, each archive and each run: past both guards.
Collector files (gzipped) were 66 MB a run on 2026-12-21, and are in R2 only until the run has saved its jobs.

## Company details

The company pages' About and Founders blocks (`src/features/companies/lib/facts`, `scripts/jobs/company-facts.ts`). Only the script
fetches anything; a page visit reads files. Sources: the company's own website (home page and at most 3 founders,
team, leadership or about pages) and Wikidata (CC0).

| Key (outside `v/`, so kept)      | Bucket  | What                                                                                                   |
| -------------------------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `company-facts/<0..63>.br`       | public  | slug to description, website, founding year, headquarters, industry                                    |
| `company-founders/<0..63>.br`    | private | slug to founders: name, role, public profile link (Pro only)                                           |
| `state/company-facts/<0..63>.br` | private | the same with each field's source and the date read; never served                                      |
| `company-logos/<slug>.webp`      | public  | its logo, 112 px square (see Logo below)                                                               |
| `company-logos/index.br`         | public  | slug to the picture's version, for companies that have one; browsers read the pictures from the bucket |
| `company-facts/removals.json`    | private | who asked to be left out, edited by hand; never in this repository                                     |

- **Domain**: from a company's own posts or its page on its hiring system, only when it reads like the company's name
  and (unless it is exactly the name) its home page gives the name too. No domain, no details.
  Also the website the company gave its hiring system (Ashby, Greenhouse) or the careers site that system sends people
  to; and, with nothing else, its name with .com, only when that site links back to the same hiring page.
- **Logo** (`logo.ts`, `hiring-page.ts`): a square one from the company's own page on its hiring system (Ashby,
  Greenhouse, Lever, Workday, Teamtailor, Recruitee, Personio; only when the board is that company's), else its
  website's icon, else a long one from the hiring page, else the one its job page names. Never a guess: none of them,
  and the first letter stands in. On 120 live companies, without their posts, 84 had one (2026-12-20).
  Also from JazzHR, Workable and Pinpoint pages and Sweden's JobTech ads (2026-12-20). An S3 host that answers 403 for
  robots.txt has none: that answer had kept out the logos Lever, JazzHR and Workable keep there. Last, for a company
  whose website is known and that has no logo yet, the site's own icon as DuckDuckGo keeps it (`readKnownIcon`; Google's
  icon service closes its robots.txt to us).
- **Wikidata**: an item counts only when its official website is on that domain, its name is the company's, it is an
  organization that still exists, and no second item fits. Wikidata's robots.txt closes its own query service and API
  to bots, so the script asks QLever (University of Freiburg), which serves the public dump. If QLever is down, the run
  stops and goes on the next day.
- **Founders**: a card on the company's page that holds one name and only a founder's role, its structured data, or
  Wikidata. Unsure means nobody. Never an email, phone, photo or home address; LinkedIn is never read.
- **Manners**: `CompanyFactsBot/1.0`, robots.txt for every host and redirect (unreadable means no), one request a second
  a host, 10 s and 2 MB a page, public addresses only (`fetch.ts`).
- **Gate**: `/api/board/companies/<slug>` (cached for all) has the facts and only how many founders;
  `/api/board/companies/<slug>/founders` (`no-store`) has the people for Pro and the number for anyone else.

A removal: put `{"companies":["slug"],"people":[{"name":"Full Name","slug":"company-slug"}]}` in
`company-facts/removals.json` in the private bucket (no `slug`: that name everywhere). The site obeys it within about a
minute (the cached number of founders can take up to 75 minutes), and the next run deletes the person from the private
files. A list that can't be read hides every company's details and stops the script.

A company with no open job for 60 days is forgotten at the next run, founders included. Off until the repository
variable `COMPANY_FACTS` is `1` (needs `JOB_FILES_EXPORT=1`): its own workflow, `company-details.yml`, every day at 15:20
UTC or by hand, up to 6,000 companies or 3 hours a run (most of it waiting: one request a second a host).
Locally: `JOB_FILES_DIR=.jobs-data bun scripts/jobs/company-facts.ts --dir .jobs-data --limit 40`.

## Finished company pages

A company page worth having is a finished HTML file in the public bucket, so a visit runs no function. Code:
`src/features/jobs/lib/files/company-html.ts`, `scripts/jobs/company-html.ts` (the daily workflow's `company_html` part of Files, on when
the repository variable `COMPANY_HTML` is 1), the rewrites in `next.config.ts` (on when `COMPANY_PAGES_URL` is set on
Vercel, e.g. `https://data.ottosensei.com/pages`; read at build time, so it takes a deploy).

- `pages/company/<language>/<slug>.html`, kept 3 days by the CDN as the route handler's pages are. They sit outside
  `v/`, so the 3-day delete rule never touches them.
- `pages/assets/<file>`: the styles, scripts, font and drawings the pages link to. A page can be older than the
  deployment, so `/_l/a/<file>` falls back to this folder when the deployment no longer has the file.
- `company-html/manifest.br` (private bucket): each page's hash and the day it was written. Only new and changed pages
  are written, at most 1,500 a run: new ones first, then those of companies that went or came back, then the changed
  ones that have waited longest. A changed page rests 7 days between writes, 3 with 50 jobs or more. Until 2026-12-21
  it was 6,000 a run, half of all writes, mostly for one job more or less.
- Which pages exist (`src/content/kept.ts`): an English page for a company with 5 open jobs or more (one that has
  a page keeps it down to 3), and for every company in `kept-companies.json` while it has a job; another language only
  where that list says so. `isPublished`, the sitemaps, hreflang and every lean page's links ask the same file, and the
  salary amounts follow `src/features/salaries/lib/kept-amounts.ts` in the same way.
- `company-html/live.br` (private bucket): the slugs whose page is up, written after the pages. The company sitemap, the A
  to Z directory and the hiring-system lists hold only those, and the startup pages link any other company to the
  board's own view (`/company/<slug>`, noindex).
- An address that lost its page sends on at once (canonical and a zero-second refresh): a translation to the English
  page, a company with too few jobs to the board's view. One with no jobs keeps the site's "not found" page (noindex).
  An address that never was a company gets Cloudflare's plain 404.
- A run that reads under half of the companies it had last time writes nothing.
- Every file loads the shared script from `/_l/a/a.js`, the live deployment's copy under a fixed name: the files are
  written on GitHub, whose build has none of the site's public keys (PostHog), and a file outlives a deploy.
- Switch on: set `COMPANY_HTML` to 1; run Actions > Company pages, which writes every page at once from the newest job
  files (Daily alone takes 1,500 a run); check that its line says 0 wait and open a few files on
  `data.ottosensei.com`; then set `COMPANY_PAGES_URL` on Vercel and deploy. Off again: unset it and deploy.

## Old jobs

Nobody is shown a job posted more than 90 days ago (`FRESH_FOR_MS`), so from 91 days (`OLD_AFTER_MS`) it isn't kept either:

- The export leaves it out of every file.
- `saveJobs` doesn't add a job posted more than 90 days ago, and `tidyJobs` deletes the ones that get there.
- Two kinds stay in the job database as a row without its post: Workday's, whose list says only "30+ days ago", and jobs with no date. Deleted, they would come back as new on the next read.

## Job list pages

`/jobs/<role>`, `/jobs/<role>/<country or city>`, the same for `remote-<role>`, and lists by kind (`/jobs/in/germany`,
`/jobs/remote/canada`, `/jobs/visa-sponsorship`, `/jobs/internships`, `/jobs/entry-level`, `/jobs/part-time`), all linked
from `/jobs`. Finished HTML files in the public bucket like the company pages, in English only. Code: `src/features/jobs/lib/lists/`
(what they are about and which ones exist), `src/lean/pages/job-list.tsx` (the page), `src/features/jobs/lib/files/job-lists.ts` and
`scripts/jobs/job-lists.ts` (the writer: the daily workflow's `job_lists` part of Files, on with `COMPANY_HTML`, or Actions >
Company pages), the rewrites in `next.config.ts` (on with `COMPANY_PAGES_URL`).

- Each list is one search of the board: the same filters, the same jobs and counts. Nothing is worked out twice.
- A list has a page with 20 open jobs or more (one that has a page keeps it down to 8), in the countries of
  `src/features/jobs/lib/lists/countries.ts`, unless one company has over 60% of the jobs. At most 2,500 pages, the best first.
- `pages/jobs/<list>.html`, `pages/jobs/index.html` and `pages/jobs/sitemap.xml` (served as `/sitemaps/jobs.xml`).
  `job-lists/manifest.br` (private bucket) holds each page's hash, so only changed pages are written.
- A list that went sends people on to the same role anywhere, or to `/jobs`. Other old `/jobs/...` addresses go to the
  startup jobs, as before.
- They hold no `JobPosting` data: Google wants the whole description and a free way to apply on such a page.
- A run that finds under half of the lists it had last time writes nothing.
- Order for the first time: run Actions > Company pages (it writes the files), then deploy.

## Ready answers

What the site's common questions answer, worked out on GitHub after each run, so the browser reads a file and no
function runs. Code: `src/features/board/lib/ready.ts` (names and rules both sides share), `src/features/jobs/lib/files/ready-answers.ts`
and `scripts/jobs/ready-answers.ts` (the writer: the daily workflow's `ready_answers` part of Files, on when the repository variable
`READY_ANSWERS` is 1, or Actions > Company pages), `src/features/board/components/data/ask.ts` (the reader).

- In the run's own folder, `v/<run>/answers/`. The browser reads `answers.json` first (once, then every five minutes),
  which names the newest run whose answers are all written. Between a run's job files and its answers, or when the
  answers step fails, it keeps the run before's, so those minutes never fall on the server.
- `<board|salaries>/<n>.json` (512 and 64 files, about ten answers each) and `<companies|places>/<hash>.json`: the same
  answer the API gives, under the question itself. Every single filter, the pairs people pick most, the most common job
  titles and places, and every job list page's own filters (role, remote, place), so its links open without a search.
- First pages only (`READY_PAGES`): from page 2 a search needs an account (`page-door.ts`) and comes from the API. The list of companies has its first three.
- `company/<n>.json`: what `/company/<slug>` opens with, each company's summary and its first page of jobs, 1,024 files.
- `city/<n>.json`: what `/map/<city>` opens with, the city's first page of jobs and the cities around it, up to 300 files, about one a city.
- `answers.json` says how many files of each kind a run has (`sizes`), so a reader finds the right file in a run written
  before or after a change (`OLD_SIZES`: a company's jobs had files of their own).
- The files are Brotli'd (`content-encoding: br`): about a sixth of the space.
- `suggest.json`: the names with the most jobs for the search boxes, with their counts, matched in the browser.
- The browser asks the API when a file is missing, over 36 hours old (26 for "last 24 hours") or slower than 1.5
  seconds (4 for a company's page), so switching the writer off only makes the site slower.
- The writer keeps the cards' titles and places in memory, reads each card file once, and can share the work between
  processes (`--processes`, at most two in Daily, fewer when their memory would not fit); the first writes `answers.json` when the others are done.
- Companies with a logo lead: within a day in job lists (`logosFirst` in `search.ts`, so a newer day still comes first),
  and on the companies page by jobs or by newest. A new logo moves its company up with the next run's answers.

## R2's free plan

1M writes (class A) and 10M reads (class B) a month. `src/lib/r2/budget.ts` counts every write of every workflow over
the last 31 days (notes in the private bucket, `usage/<day>/`) and refuses a run that would pass 800,000; the job
database's own save is never refused. Small files are packed together for this (cards, words, links, posts, company
page shards, short answers). A normal day, against a limit of 5,000:

| What                                                                   | Writes          |
| ---------------------------------------------------------------------- | --------------- |
| Job files                                                              | about 100       |
| Ready answers                                                          | about 2,000     |
| Company pages (`PAGES_A_DAY`), the files they link to and the manifest | up to 1,510     |
| Job list pages (1,000 jobs or more daily, the others every fourth day) | about 850       |
| Job database, usage notes, lists of what the buckets hold              | about 120       |
| Collectors' files: 6, their usage notes, one list of the buckets       | about 70        |
| Company details (its own workflow): its 192 files, and each new logo   | about 200       |
| **In all**                                                             | **about 4,850** |

One file a card shard, a word file and an answer was 16,000 writes a run.
Reads are kept down by the CDN in front of the public bucket (Cache-Control on every file).

## Switch-on order (owner)

1. Cloudflare Cache Rule on `data.ottosensei.com`: cache everything, respect origin Cache-Control (`.br` and `.json`
   are not cached by default, and every miss is an R2 read).
2. Vercel env above (`JOBS_FROM_FILES` off for now); GitHub secrets `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
   `R2_SECRET_ACCESS_KEY`; repository variable `JOB_FILES_EXPORT=1`.
3. Run Daily once; check `latest.json` and the Job files step's size line.
4. `JOBS_FROM_FILES=1` on Vercel, deploy; check Matches, the map, a job, search, MCP, startup jobs, company pages; run
   Daily's Page cache step so `job_files_state.served_at` is stamped. Rollback: unset it.
5. Repository variable `JOB_DB_IN_CI=1`, then Actions > Daily > Run workflow with **bootstrap_job_db** ticked. Check
   the Job database step (rows and MB read) and Save job database (archive size, times). Rollback: unset
   `JOB_DB_IN_CI` (Supabase's job tables are still there, one day behind; run Daily with `full`).
6. Let the next scheduled Daily run: its Job database step must say "run 1 since the bootstrap" and its export's
   `latest.json` carry `"jobDb":{"kind":"ci","runs":1}`.
7. `DATABASE_URL=<app db> bun scripts/db/jobs-cutover.ts --ingest-moved`: it refuses unless the marker is fresh and
   served, `latest.json` matches it and came from the CI job database with `runs >= 1`; then it writes the migration
   that drops the job tables (the migration checks the served marker again, and every PGlite skips it because
   `otto.keep_job_tables` is set). Read it, commit it with the release.
