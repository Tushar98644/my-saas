# Job files (R2)

Every job the app shows can come from files in Cloudflare R2 instead of the job tables in Supabase (`job_packs`,
`job_words`, `job_posts` and the tables beside them), so the app's database keeps only user and app data. Code:
`src/lib/r2` (SigV4 signer, small S3 client), `src/features/jobs/lib/files` (layout, formats, export, reader, pages),
`scripts/jobs/jobs-export.ts`, `scripts/db/jobs-cutover.ts`. Tests: `src/features/jobs/lib/files/job-files.test.ts` (AWS's SigV4
example, a fake S3 that checks every signature, the 8 GB guard, and the same answers from the files as from
`job_packs` for matches, the map, rows, copies, counts, search, links, companies and history).

## Buckets and files

Each export first deletes the files of every run the site no longer reads (`prune.ts`: all but the live one and the one `answers.json` names), then writes its own run under
`v/<day>/<run>/`, so R2 holds two runs at most. The one before goes hours later, when nobody reads it any more
(`scripts/jobs/jobs-prune.ts`, in `company-details.yml`); both buckets also delete everything under `v/` after 3 days. The run's files
(immutable, a year's cache) go up first, then `latest.json` (60 s cache) in the public bucket, last, so a reader never sees half
a run.

| File                   | Bucket  | What                                                                                                                                                                                                                                                                                                                                 |
| ---------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `latest.json`          | public  | `{version, at, builtAt, jobs}`: which run to read                                                                                                                                                                                                                                                                                    |
| `meta.br`              | private | counts, skills (id, weight), boards (no link patterns), companies, visa facts of the companies with jobs, word file list, boards with posts                                                                                                                                                                                          |
| `scan.br`              | private | every job's hot fields as typed arrays in id order: id, board, posted, facts, occ, city, group, url hash, company/places/location dictionary indexes, skills, pay range (min, max, currency and period code; `src/features/jobs/lib/facts/pay.ts`). The match scan, the map, counts, the post checker and hiring signals run over it |
| `cards/b<0..15>.bin`   | private | 512 card shards after each other (lengths in meta's `bundles.cards`), read by byte range: each job's cold fields (packs.ts `coldOf`) by `id % 8192`, with its history (`hp`, `hf`); no link, no board job id, no post                                                                                                                |
| `words/b<n>.bin`       | private | word files after each other, about 4 MB a bundle (places in meta's `bundles.words`): the search postings (`job_words`) by a word's first two characters (hex), the remote list `_r`, id maps `_m<k>`                                                                                                                                 |
| `links/b0.bin`         | private | all 256 link shards after each other (lengths in meta's `bundles.links`): each job's board id (`ext`) and whole apply link                                                                                                                                                                                                           |
| `posts/b0.bin`         | private | the same for the post shards: feed posts (Brotli)                                                                                                                                                                                                                                                                                    |
| `templates.br`         | private | boards' link patterns (a pattern plus a board id is a link)                                                                                                                                                                                                                                                                          |
| `company-pages/b0.bin` | private | the same for the company page shards (their lists hold links); read by the deploy's build                                                                                                                                                                                                                                            |
| `pages.br`             | private | the startup hub, every facet, the hiring report and the company list, worked out by the export; a job posted in more places counts once, as on the board (`foldedIds`)                                                                                                                                                               |

Beside them, `board/` (below) holds what the public board reads.

`bundles.per` says how many shards a file holds: 512 since 2026-12-26 (16 card files, and one file each for links,
posts and company pages), 128 before. A run without it (before 2026-12-22) holds 32, and one without a kind's
lengths has one `<shard>.br` file a shard. The reader still reads both. Cards leave out the pack's own keys (`dedupes`,
`hashes`): nobody reads them here, and they were a tenth of the files.

No job file is public but the pointer (a test checks it): the scan and the cards together are the whole job list, and
until 2026-12-22 anyone could download them in one go. The browser reads only answers, pages and logos itself. A run
written before then says no `closed` in `latest.json`, and its scan, cards, words and meta are read from the public
bucket. The server reads the rest with the read-only
key and the paywall (`src/features/jobs/lib/match/paywall.ts`, the links route, `api/jobs/[id]`) strips them for guests and Free
exactly as before. Without the read key a server can read no jobs, and says so.

## The board's own files

A search used to open the whole scan and work out every row's country, region, place words and company first: about 4
seconds of a cold function's time, and 700 MB. The export does that work now and writes the result (`board-export.ts`
writes, `src/features/board/lib/board-file.ts` reads; all private, 5 more writes and about 87 MB a run):

| File                          | What                                                                                                                                                                               |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `board/head.br`               | how many rows, skills, and where each part lies                                                                                                                                    |
| `board/parts.bin`             | the rows a public page may show, newest first, in columns packed one by one (Zstandard). A search reads the parts it looks at (`PARTS`): the list, then words or places when asked |
| `board/rows.bin`              | what a page prints of a job (title, place, company, skills, usual pay, its post's first lines), 64 rows a block                                                                    |
| `board/pages.bin`, `pages.br` | members' pages, below; with `COMPANY_JOBS_PACKED` also each company's first page of jobs, after them ("Ready answers")                                                             |

- A server keeps the last 40 searches whole (`listingOf` in `board.ts`), so a next page is a slice of a known order.
- A run without these files, or a Node before 22.15 (no Zstandard), is read from the whole scan as before. A test asks
  both the same questions (`board-job.test.ts`).
- Each post's first two lines (`openingLines`, at most about 170 letters) lie in its row's block, so a list brings them
  with no read, query or request more, and a signed-out visitor who opens a job asks for nothing (owner, 2026-12-22).
  The members' pages, made from those rows, have them too. The ready answers don't: anyone may download those files
  whole. A job from one of them, one without lines and one from an older run ask `/api/board/[id]/post` as before. The
  cards have none.
- Members' pages (`member-pages.ts`): pages 2 to 10 of the whole list and of each single choice (about 540 searches,
  4,900 pages, 10 MB), written with the ready answers. `/api/board` gives them once it knows who asks, and loads none of
  the search code then. Anything else is worked out when asked.
- The browser asks for the page after the one on screen ahead of the click (`near` in `use-board.ts`): from page 2 on,
  and on the way to Next. Only a page the person may see, and it counts as one page of their day.

## Flags and environment

| Variable                                                              | Where                      | Meaning                                                                             |
| --------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------- |
| `JOBS_FROM_FILES=1`                                                   | Vercel, local              | the app reads jobs from the files, not `job_packs`                                  |
| `JOB_FILES_DIR`                                                       | local                      | read a folder (`.jobs-data`) instead of R2                                          |
| `JOBS_DATA_URL`                                                       | Vercel                     | public files (default `https://data.ottosensei.com`)                                |
| `R2_ACCOUNT_ID`, `R2_READ_ACCESS_KEY_ID`, `R2_READ_SECRET_ACCESS_KEY` | Vercel (also at build)     | private reads                                                                       |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`                            | GitHub secrets             | the export's writer key                                                             |
| `JOB_FILES_EXPORT=1`                                                  | GitHub repository variable | turns on the daily workflow's Job files step                                        |
| `JOB_DB_IN_CI=1`                                                      | GitHub repository variable | the daily workflow keeps the jobs in its own database (below)                       |
| `COMPANY_JOBS_PACKED=1`, `READY_PACKED=1`                             | GitHub repository variable | fewer, bigger files for the ready answers ("Switching to the packed layouts" below) |
| `JOB_DB_DIR`, `JOB_DB_RUNS`, `APP_DATABASE_URL`                       | set by the workflow        | the job database folder, its run count, Supabase                                    |

Reads use `node:http(s)` with kept-alive sockets, not `fetch`, so Next never keeps a file in its data cache (ISR
writes) or turns a static page dynamic. A warm instance keeps the run's meta and scan (the board: only the parts asked for), 600 card shards, all link
shards and 200 post shards; `latest.json` is asked again after a minute. A scan is opened while it still downloads.
A ranking reads its pool of up to 300 jobs from the cards alone, then the links of the page it shows and of the next one
it keeps (`linksOf` in `read/records.ts`), on every plan; the routes empty them for Free. A saved job's link is the copy
saved with it, and its link file is read only when that copy has none, or for the account export.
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

Run order with it on: **Job database** (restore, or bootstrap) → Jobs (beside the collectors: each one's reads are saved
once it is done, "Collectors" below; visa registers refresh inside it when due; titles are embedded beside it) → Title
vectors (what still waits, in one go, then the `--app` titles) → Match index →
Company pages → **Files**. Files runs its parts side by side (`.github/scripts/part.sh`: each with its own limit, its
name on its log lines and its result in the summary): the company page files (`--from-cache`, no database) beside the
job files; then, once those are written, the job database's save beside the job list pages. When the page build
fails, the company and list pages stay as they were, the rest goes on and the step ends red. Only one
process may open the database, so the save waits for the export; the lists read the new job files. If Files
ends before its save, a step of its own saves the database. Last, with every page live and the site's page cache
dropped, **Ready answers and IndexNow** side by side: the answers (two processes while both fit the runner's memory, to
1.6 million jobs, then one) and the slow trickle of changed addresses, which nothing waits for.
The job steps get an empty `DATABASE_URL`, so they can reach only `JOB_DB_DIR`; when the restore failed they stop
with an error rather than write to Supabase.

**Row check.** The merge adds up its own numbers (jobs before + added - closed - tidied) and counts what it left
(`collect.ts checkRows`); the match index build must leave as many as it found. When they differ the step fails with
both numbers and empties `JOB_DB_DIR` (`refuseJobDb`), so nothing after it runs on that database: it is neither saved
nor exported, the site keeps yesterday's files and the next run starts from yesterday's archive. Until 2026-12-22 a
cache smaller than some reads (`packs.ts partJobs`) dropped about 10,000 jobs a run without a word.
`company-pages.yml` refuses to run (use Daily with `full`).

**New label rules and old jobs.** A stored job keeps no post, so a new rule reaches it in one of two ways, neither with an
extra request:

1. **`RULES_VERSION`** (`match-index.ts`, kept in `job_counts.rules`): when it differs from the last whole build's, the
   next daily run builds the whole index once and settles every stored job: level, type, field, remote, hybrid, on-site
   and visa, from its title, place and stored facts. Bump it when those rules change; `level.test.ts` fails when the
   level or type rules change without it.
2. **`NORMALIZE_VERSION`** (`read/normalize.ts`): lists that carry the post (all but Workday) are read into labels again
   the next time their board is due. A Workday job keeps its old hash (`olderHash`) and is read again only when the file
   has its post (docs/job-sources.md, "Workday posts from a file").

Level and type (`labelsNow` in `store/labels.ts`) are stored: a save sets a new or changed job's, a whole build every
job's. Until 2026-12-23 each export read them again from every title. It still does when that day's whole build failed.

The packed `facts` number of a job: flags (bits 0 to 12, the type in 6 to 8, where 6 is "full or part time"), hybrid 13,
field from 14, level from 19, least years from 22, said on-site 27, visa mark from 28. A board block has `onsite` for the
rows that say so; a file without it shows no workplace for them.

Time on the laptop, 2026-12-22, for each job (a million jobs take as many seconds as it says microseconds):

| Step                                         | Microseconds | When                              |
| -------------------------------------------- | ------------ | --------------------------------- |
| Workplace, visa and field marks with a build | about 6      | every job a build settles         |
| Level and type                               | 25-38        | every job a whole build settles   |
| Whole index build, all of it                 | 214          | once when `RULES_VERSION` changes |
| `normalizeJob` with a whole post             | 3,600-4,200  | new and changed jobs, as before   |

So version 8 costs about 35 minutes of CPU once, spread over the collectors (about 550,000 jobs), and the merge
rewrites those jobs: watch its time on that first run.

State in the private bucket, under `state/jobs-db/` (outside `v/`, so the 3-day rule never deletes it):

| Key                                  | What                                                                                                    |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `state/jobs-db/<time>-<run>.tar.zst` | the PGlite folder after a vacuum and a clean shutdown (tar, then zstd -3), never overwritten            |
| `state/jobs-db/current.json`         | the pointer: newest archive's key, sha256, size, `runs` (runs restored since the bootstrap), 2 previous |

A save writes the archive, then the pointer, then deletes archives the pointer no longer names (it keeps 2). A
restore takes the newest archive whose checksum matches, else the one before (with a warning). A save refuses,
writing nothing, when both buckets would pass the 8 GB guard. Every save runs `vacuum full` (PGlite has no autovacuum,
and a plain one never shrinks the files: 1,771 MB on disk held 300 MB of jobs, 2026-12-21). R2 use: about 3 reads and 3 writes a day, and
2 archives of storage. Supabase then sees only: people's chosen titles (`title-vectors-ci.ts waiting|save|prune
--app`), and from the export the `job_files_state` marker and the common job titles (`APP_DATABASE_URL`).

With `JOB_DB_DIR` set the caps are sized for 2.5 million jobs (`STORE_LIMITS` in `store.ts`: 20,000 a board, 600,000 a
register, 3M jobs, 1,500 MB job database; `HISTORY_MAX_ROWS` 3M keys); a board over its cap is logged (`jobs.over_cap`); without it they stay at Supabase's (1,000, 550K, 175 MB,
150K). R2 is then the limit: 2 archives plus two runs of job files under 8 GB (5 GB until 2026-12-25, when a normal day came within 40 MB of it).

Bootstrap: one manual Daily run with `bootstrap_job_db` copies the 12 job tables (`JOB_TABLES` in
`src/features/jobs/lib/db/bootstrap.ts`) from Supabase with `COPY ... (format binary)`: one read of about the job tables' size
(150 to 175 MB today), the last job egress. It refuses unless production has served the job files
(`job_files_state.served_at`). It keeps any older archives as a way back.

Locally (no R2, no Supabase): `bun scripts/db/job-db.ts bootstrap --dir /tmp/jobdb --from-pglite .pglite` (dev server
stopped), then `JOB_DB_DIR=/tmp/jobdb bun scripts/matching/title-vectors-ci.ts rebuild`, `JOB_DB_DIR=/tmp/jobdb bun
scripts/jobs/jobs-export.ts --dir /tmp/files`, and `bun scripts/db/job-db.ts save|restore --dir /tmp/jobdb --store /tmp/state`.

### What stays in Supabase after the drop

| Table                                                                                                     | Why                                                                                   |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `titles` (people's chosen titles, plus the codes of those 3 or more open jobs carry)                      | `semantic.ts` reads a person's role and résumé titles; about 62,000 rows, 13 to 25 MB |
| `job_files_state`                                                                                         | one row: the export marker and `served_at`                                            |
| `saved_jobs`, `applications`, `match_cache`, `match_events`, `company_alerts`, `user_settings.job_alerts` | people's data: job ids, keys and snapshots, no reference to a job table               |

The export counts the titles and writes the common ones (`title-vectors.ts` `shareTitles`): 61,940 of 1,159,179 on
2,003,745 jobs (2026-12-23), 86% having one job. Copying every title had made 663,074 rows and 136 MB of a 175 MB
database (`20261223120000_common_titles_only.sql` emptied it). Only new titles and stamps 3 days old are written; one no
longer common goes within 6 days, a chosen one 14 days after it was last chosen.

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

## Work scans (2026-12-24)

"Anywhere" still read the whole scan: 162 MB once decoded, 3.2 seconds on a Vercel server that had just started (measured
2026-12-24, 2.17 million jobs). A person's role lets in only its own kinds of work (`match/role-gate.ts`), so each run also
writes the openings by kind of work (`files/work-scans.ts`), all in one file, `v/<run>/scan/work.bin`, with each part's place
in `meta.work`. A job is in one part: its kind of role, with the kind its occupation is listed under where that is another
(`data~engineering`), or its occupation's major group where no kind has it (`o29`). Only openings are in it, each with its
copies; a job with neither a kind nor an occupation passes no gate and is in none.

Matches, their copies and the Matches map ask `matchingFiles({ places, gate })`: with a gate the parts it needs, by byte
range; without one the regions above. An instance that holds the whole scan uses that. `work-scans.test.ts` checks every
occupation and kind of role gets each of its openings once, with all copies; `job-files.test.ts` that the ranking is the
same as the database's.

## Board ids (2026-12-19)

A job's id is its board times 2^38 plus 38 bits of hash (`src/features/jobs/lib/store/codes.ts`). Boards 1 to 32,767 keep the positive ids they always had; boards 32,768 to 65,534 (`MAX_BOARD_ID`) take negative ids (`-1 - ((board - 32,768) * 2^38 + hash)`), so every id stays a safe JS integer and no old id, public id or file changes. `boardOfId` and `BOARD_OF_ID_SQL` read the board back either way. The public id is 72 bits of hex, negative ids as two's complement (they start with `f`). In the files the scan's `board` column is a Uint16Array (fits 65,535), `id` a Float64Array, word `#m` rows signed BigInt64, and card, link and post shards are taken as a non-negative remainder (`layout.ts`), so files written before keep reading. The database columns went from smallint to integer in `20261219020000_wide_board_ids.sql`; 26,005 boards were in use when it was written.

## Collectors (the job read as a matrix, `JOB_DB_IN_CI` only)

At 1.5 to 2 million jobs one Jobs step can't read every board inside GitHub's 6 hours at each host's pace, so with
`JOB_DB_IN_CI=1` the Daily workflow splits the read (`src/features/jobs/lib/read/collect.ts`, `scripts/jobs/jobs-ingest-ci.ts
--collect N` and `--merge DIR`). Without it the workflow is one job, as before.

1. **Collect 1–7** (side by side, the read stops itself at `collect_minutes`, 85, at most 200): each restores a read-only copy of
   the job database, reads its own due boards (`collectorOf`), and appends one JSON line a read to `collector-N.jsonl`,
   sent to the private bucket as `v/collect/<run>-<attempt>/collector-N.jsonl.gz` (`read/collect-files.ts`,
   `scripts/jobs/collect-files.ts`). Never an Actions artifact, as until 2026-12-22: anyone signed in to GitHub can
   download a public repository's, and these files hold the apply links and packed posts. A post the copy already holds with the same hash is a line of the list;
   a new or changed one goes as what saving needs of it (`normalizeJob`'s facts, words and title key, a feed's post
   packed) and the post's first lines, never its text: working that out was two thirds of the merge's time, and the text most of the file.
   Nothing else is written to R2, and nothing to Supabase: a collector has no write counter and writes no usage note.
   A small job before them (Room in R2) reads once what the buckets hold
   for the 8 GB guard of all seven; past it a collector's file is refused, as if that collector had failed.

   | Collector | Boards                                                                                                                                                             | Pace                                       | Workers |
   | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ | ------- |
   | 1         | Workable, every board: three in four from Stapply's file, about 640 asked one by one                                                                               | 3 s, one host                              | 2       |
   | 2         | Greenhouse, Ashby, Lever (and its EU instance), Gem, Pinpoint, Jobvite                                                                                             | each service its own                       | 8       |
   | 3         | Recruitee, Teamtailor (nine in ten from Stapply's file), Homerun, Zoho, JobScore, Manatal, HireHive, softgarden, EasyCruit, PageUp                                 | 1 s a service (PageUp 1.5 s)               | 15      |
   | 4         | Workday `wd1` and the small shards                                                                                                                                 | 1.5 s a shard, one request at a time       | 16      |
   | 5         | Workday `wd5`, `wd3`, `wd12`, `wd103`, `wd108`                                                                                                                     | 1.5 s a shard                              | 16      |
   | 6         | The feeds and registers (Himalayas, Remote OK, Jobicy, USAJOBS, JobTech, MPSV, Работа в России and others), SAP SuccessFactors, Phenom and Talentsoft sites, HRMOS | each its own (a career site and HRMOS 1 s) | 10      |
   | 7         | JazzHR (nine in ten from Stapply's file, the others a robots.txt and a page each) and Personio                                                                     | JazzHR 0.5 s, Personio 1 s                 | 6       |

2. **Daily** (starts beside them): restores the job database, and its Jobs step (`--merge DIR --wait N`) waits for the
   collectors in their order (`collect-files.ts arriving`). As soon as GitHub says a collector's job is over (its newest
   attempt; when GitHub doesn't answer, once its file is there) it takes that collector's newest file of this run, of any
   attempt (asked for by its name, never a listing), and saves each line through `saveJobs`, `boardFailed` and `dueAgain` (`applyCollected`). The order is fixed,
   so which of two employers' copies of one new job is kept never depends on who was fast; the longest read (5) is
   last, so little is left to save after it. Then it tidies and refreshes the skill weights; the steps after it run
   as before. A collector that failed or ran
   out of time loses only the boards it hadn't read (still due tomorrow); a file cut mid-line keeps every whole line
   before it. One whose job failed, or still reads 15 minutes past `collect_minutes`, is not waited for: the rest of the
   day goes live, the run ends red, and **Re-run failed jobs** saves what was missed. Each file is deleted once it was merged and the job database is saved, with any an earlier run left;
   `prune.ts` never touches them, and the bucket's 3-day rule on `v/` takes the rest. The bootstrap run has no collectors (no database to copy yet) and reads as one job.
3. **Titles meanwhile.** Saving takes one core and mostly waits, so `title-vectors.py follow` embeds on the others: the
   merge lists the titles still waiting (the newest first, so also what earlier runs left) and saves the blocks that are done, between its files and at
   every look (`tradeTitles`).

Workday with the CI job database (`workday.ts`): 5,000 jobs a site (100 on Supabase); a day read lists only the newest
jobs (pages until one holds nothing new, at most 10) and a full read falls on each site's own weekday
(`fullReadDay`), or on the next read after it: a site is read every other day, half of them each day (`onItsDay`; all
on the same day took `wd3` 115 minutes on 2026-12-21), and one missed on its day used to wait another week. A job closes after two full reads without it, so within about two weeks; a site not read yet is read in full. A list entry adds a job
(title, place, date, link) without its post (`STORE_LIMITS.listOnlyRows`, stored with `listedOnlyHash` so a later
read fetches the post); each shard may read 750 posts a run (`postsPerShard`) and the rest wait, or are read live
when someone opens the job. One request at a time per shard (`pacer(…, shardPace)`), robots.txt once a run per
host (an employer's own site gets 15 s for it, so one that is down holds no worker for long), and a shard that answers with a Cloudflare challenge or a 429 stops for the run (`isShardStop`), its sites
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
| **R2, as the 8 GB guard counts it**    |                         | **about 3.8 GB**                      |

A save uploads the new archive before it deletes the oldest, so for some seconds R2 holds 0.8 GB more. A large register
whose posts were kept (about 1.3 KB each) would add 600 MB to the database, each archive and each run: past both guards.
Collector files (gzipped) were 66 MB a run on 2026-12-21, and are in R2 only until the run has saved its jobs.
A post's first lines (since 2026-12-22) add about 100 bytes to a run's `board/rows.bin` for each job that has them, and
about 70 to each archive: about 1 GB in all, during a save, if every one of 2.5 million jobs had them.

## Company details

The company pages' About and Founders blocks (`src/features/companies/lib/facts`, `scripts/jobs/company-facts.ts`). Only the script
fetches anything; a page visit reads files. Sources, the most trusted first: the company's own website (home page and at
most 3 founders, team, leadership or about pages), Wikidata (CC0) and People Data Labs' free company file (CC BY 4.0,
credited on the terms page).

| Key (outside `v/`, so kept)          | Bucket  | What                                                                                                   |
| ------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------ |
| `company-facts/<0..63>.br`           | public  | slug to description, website, founding year, headquarters, industry, size                              |
| `company-founders/<0..63>.br`        | private | slug to founders: name, role, public profile link (Pro only)                                           |
| `state/company-facts/part-<0..3>.br` | private | the same with each field's source and the date read; never served                                      |
| `company-logos/<slug>.webp`          | public  | its logo, 112 px square (see Logo below)                                                               |
| `company-logos/index.br`             | public  | slug to the picture's version, for companies that have one; browsers read the pictures from the bucket |
| `company-facts/removals.json`        | private | who asked to be left out, edited by hand; never in this repository                                     |

- **First pass** (`bulk.ts`, Mondays or by hand with `first_pass`): fills every company at once, before the websites are
  read. It downloads the company file (2.4 GB, 24 million companies, read as a stream) and asks Wikidata about 1,000
  websites or names a question. A more trusted source is never overwritten (`fill`), each field keeps its source in the
  private state, and a website read later keeps what the first pass gave. The file's head office counts only in the
  country of most of the company's jobs.
  - Website known: a row or item counts only with that website and the company's name together.
  - Website not known: only with a name of 8 letters or more that nobody else in the source has, in the country of the
    company's jobs, and with a website that reads like the name. Any other website is a `hint`: nothing is taken or shown.
  - The refresh reads a website or hint found by name only once it links to the company's hiring page, so founders never
    come from a name alone.
  - Tried blind on 4,124 companies whose website we know (2026-12-22), the file's name rule gave the same website for
    95%; most of the others were another address of the same company. Of 60 new websites per source looked at by hand, 1 was
    another company's.
- **Founders pass** (`bulk-founders.ts`, before the refresh, at most half the run): reads the websites an older reader
  read once more for their founders, startups first, and those the first pass found by name. It has nothing to do once
  all were read.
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
  to bots, so the script asks QLever (University of Freiburg), which serves the public dump. It gives one client 30
  seconds of work a minute and drops connections at times (that had stopped Wikidata for whole runs until 2026-12-22): the
  script rests as long as each answer took and asks up to 6 times, each time after a longer wait. Without an answer the run goes on, and those companies are due again.
- **Founders**: a card on the company's page that holds one name and only a founder's role, its structured data, or
  Wikidata. Unsure means nobody. Never an email, phone, photo or home address; LinkedIn is never read.
- **Manners**: `CompanyFactsBot/1.0`, robots.txt for every host and redirect (unreadable means no), one request a second
  a host, 10 s and 2 MB a page, public addresses only (`fetch.ts`).
- **Gate**: `/api/board/companies/<slug>` (cached for all) has the facts and only how many founders;
  `/api/board/companies/<slug>/founders` (`no-store`) has the people for Pro and the number for anyone else. The
  finished pages (`/companies/<slug>`) are the same for everyone: the number and a link to the board's view, never a
  name (`founderCounts` in `store.ts`, read by `company-html.ts`). A company whose founders we don't know shows nothing.
- **Not used**: Y Combinator's company pages name founders, but its terms forbid robots and data mining (read
  2026-12-23).

A removal: put `{"companies":["slug"],"people":[{"name":"Full Name","slug":"company-slug"}]}` in
`company-facts/removals.json` in the private bucket (no `slug`: that name everywhere). The site obeys it within about a
minute (the cached number of founders can take up to 75 minutes), and the next run deletes the person from the private
files. A list that can't be read hides every company's details and stops the script.

A company with no open job for 60 days is forgotten at the next run, founders included. Off until the repository
variable `COMPANY_FACTS` is `1` (needs `JOB_FILES_EXPORT=1`): its own workflow, `company-details.yml`, every day at 15:20
UTC or by hand, up to 12,000 companies or 3 hours a run (most of it waiting: one request a second a host; 6,000 took 51
minutes on 2026-12-21). The state is saved every 15,000 companies (4 files and the logo list) and at the end (133 files:
the state's 4, 64 public, 64 private and the logo list).

- Logos: at most 500 first ones and 100 in place of a stored one a run (`LOGOS_A_RUN` in `refresh.ts`). A stored logo
  is replaced only once it is 30 days old.
- Of the companies a cap left out, as many as the next run can write are read again on that run, the longest kept
  logo first. The others come at their own turn.
- Until 2026-12-26 the state was 64 files, `state/company-facts/<0..63>.br`. They are read until a run has written
  the 4, and nothing writes them any more. Code older than that release reads only the 64: after a revert, delete
  the 4 before releasing again, or the older state is used.

Locally: `JOB_FILES_DIR=.jobs-data bun scripts/jobs/company-facts.ts --dir .jobs-data --limit 40`, and
`--first-pass companies.json.gz` for the first pass.

## Finished company pages

A company page worth having is a finished HTML file in the public bucket, so a visit runs no function. Code:
`src/features/jobs/lib/files/company-html.ts`, `scripts/jobs/company-html.ts` (the daily workflow's `company_html` part of Files, on when
the repository variable `COMPANY_HTML` is 1), the rewrites in `next.config.ts` (on when `COMPANY_PAGES_URL` is set on
Vercel, e.g. `https://data.ottosensei.com/pages`; read at build time, so it takes a deploy).

- `pages/company/<language>/<slug>.html`, kept 3 days by the CDN as the route handler's pages are. They sit outside
  `v/`, so the 3-day delete rule never touches them.
- What a page says of the company itself (its sentence, website, year, head office, industry, size) is read from
  `company-facts/` (Company details above), so it changes only with those facts. A job's level and pay come with the
  company page data; a company read before 2026-12-24 shows them from its next read.
- Only the home screen icon loads from the site itself: `STATIC_FILES_URL` in the workflow gives scripts, fonts and drawings the
  CDN's address (`filesOnCdn()`, `picturesOnCdn()`), on the job list and visa sponsor pages too.
- `pages/assets/<file>`: the fonts and drawings the pages link to (until 2026-12-26 the styles and scripts too; those
  files stay). A new one is written twice: here and under the CDN's name. A page can be older than the
  deployment, so `/_l/a/<file>` falls back to this folder when the deployment no longer has the file.
- `company-html/manifest.br` (private bucket): each page's fingerprint, the day it was written and the look (`LOOK`)
  it was written with. The fingerprint leaves out the styles, the built files' names, the pictures folder and the
  Updated day, so a push alone changes no page. A new look goes out only when `LOOK` in `company-html.ts` is raised,
  first to the pages Google has shown. A page written before 2026-12-26 keeps its older fingerprint, of the whole
  file, until its next write.
- Only new and changed pages are written, at most 750 a day (`PAGES_A_DAY`; a second run the same day writes what the
  first left): new ones first, then those of companies that went or came back, then the changed ones that have waited
  longest: of the room left, two thirds go first to pages Google has shown. A changed page rests 7 days between writes, 3
  with 50 jobs or more. A company that left keeps its "no jobs" file, unwritten, until its kind changes. Until
  2026-12-21 it was 6,000 a run, half of all writes, mostly for one job more or less; until 2026-12-26, 1,500 a run.
- Which pages exist (`src/content/kept.ts`): an English page for a company with 10 open jobs or more (8 to keep it), for
  a startup with 5 (3 to keep it), and for every company in `kept-companies.json`, all that Google has ever shown, while
  it has a job. None for a name that is only a number, nor for an employer known from a country's register alone (Sweden,
  the Czech Republic, Russia, Taiwan). The others have the board's view, `/company/<slug>`, and an old address sends
  there; when a rule takes many pages at once these use a third of a day's writes. `moved-companies.json` holds
  addresses that Google asks for in vain: each gets a file, a translated one sending to the English page. Another language only
  where that list says so. `isPublished`, the sitemaps, hreflang and every lean page's links ask the same file, and the
  salary amounts follow `src/features/salaries/lib/kept-amounts.ts` in the same way; any other amount goes to the
  calculator (`next.config.ts`).
- `company-html/live.br` (private bucket): the slugs whose page is up, written after the pages. The company sitemap, the A
  to Z directory and the hiring-system lists hold only those, and the startup pages link any other company to the
  board's own view (`/company/<slug>`, noindex).
- An address that lost its page sends on at once (canonical and a zero-second refresh): a translation to the English
  page, a company with too few jobs to the board's view. One with no jobs keeps the site's "not found" page (noindex).
  An address that never was a company gets Cloudflare's plain 404.
- A run that reads under half of the companies it had last time writes nothing.
- Every file loads the shared script from `/_l/a/a.js`, the live deployment's copy under a fixed name: the files are
  written on GitHub, whose build has none of the site's public keys (PostHog), and a file outlives a deploy. It is one
  file: nothing it starts with may split off into a chunk.
- Every file carries its own styles (`src/lean/sheet.ts`): the part of the lean pages' sheet it uses, about 10 KB sent.
- Switch on: set `COMPANY_HTML` to 1; run Actions > Company pages with `pages` set to 100000, which writes every page at once from the newest job
  files (the default and Daily take 750 a day); check that its line says 0 wait and open a few files on
  `data.ottosensei.com`; then set `COMPANY_PAGES_URL` on Vercel and deploy. Off again: unset it and deploy.

## Old jobs

A job its employer still lists is shown whatever its age, with its real date (owner, 2026-12-22; it was 90 days before).
Lists put the newest first, and so do matches that fit equally well.

- A closed job goes at the next read of its board. Feeds that can't say a job closed (Himalayas, Jobicy and others) keep their own limits of 30 to 90 days, and so do the Taiwan and Russia registers.
- `SHOWN_FOR_MS` (ten years) only keeps out wrong dates: `saveJobs` doesn't add such a job, `tidyJobs` deletes it and the export leaves it out.
- Workday's jobs and jobs with no date stay in the job database even then: deleted, they would come back as new on the next read.
- Company alert emails leave out a post that was already old when we first read it.
- The job post checker compares with the last 90 days only (`POST_CHECK_LIMITS.days`).

## Job list pages

`/jobs/<role>`, `/jobs/<role>/<country or city>`, the same for `remote-<role>`, lists by kind (`/jobs/in/germany`,
`/jobs/remote/canada`, `/jobs/visa-sponsorship`, `/jobs/internships`, `/jobs/entry-level`, `/jobs/part-time`,
`/jobs/startups/germany`), and roles under two of those kinds (`/jobs/visa-sponsorship/<role>-united-kingdom`,
`/jobs/visa-sponsorship/startups-united-states`, `/jobs/startups/<role>-germany`), all linked from `/jobs`. A role under a
kind is one more word after the kind, so the pattern in `next.config.ts` stays as short as it was. Finished HTML files in the public bucket like the company pages, in English only. Code: `src/features/jobs/lib/lists/`
(what they are about and which ones exist), `src/lean/pages/job-list.tsx` (the page), `src/features/jobs/lib/files/job-lists.ts` and
`scripts/jobs/job-lists.ts` (the writer: the daily workflow's `job_lists` part of Files, on with `COMPANY_HTML`, or Actions >
Company pages), the rewrites in `next.config.ts` (on with `COMPANY_PAGES_URL`).

- Each list is one search of the board: the same filters, the same jobs and counts. Nothing is worked out twice.
- A list has a page with 20 open jobs or more (one that has a page keeps it down to 8), in the countries of
  `src/features/jobs/lib/lists/countries.ts`, unless one company has over 60% of the jobs. At most 2,500 pages, the best first. "Best" is jobs, times the country's
  weight, times what the kind of list is worth (visa sponsorship 3, startups and remote 1.5), and 1.5 for a page that exists.
- Two lists with mostly the same jobs are one page: the wider one stays and the other leads to it. "Mostly" is 70% of the
  jobs the two hold together (`SAME_JOBS_AT_MOST`), 60% for a list that has no page yet, so none comes and goes.
- Visa sponsorship by role: the United States, the United Kingdom, Germany, Canada and Australia. Only the first two have
  a register of sponsors here; in the others a job counts when its post offers a visa. The page says which it is.
- The page shows what these jobs say themselves: the middle half of the pay, usual pay by level, the skills posts name (roles
  only, and only when enough posts name any), companies hiring most, new this week, remote, entry level and visas.
- Links between lists are in `links.ts`: the same role elsewhere (near cities first), other roles in the place, the kinds of
  list there. Aim: every list linked from five others or more (a test checks it on a small set).
- `pages/jobs/<list>.html`, `pages/jobs/index.html` and `pages/jobs/sitemap.xml` (served as `/sitemaps/jobs.xml`).
  `job-lists/manifest.br` (private bucket) holds each page's hash and the day it was written: a changed list of 1,000
  jobs or more is written once a day, the others when their file is 7 days old. A second run the same day writes no
  list again.
- A list that went sends people on to the list that holds its jobs, else to the same role anywhere, or to `/jobs`. Other old `/jobs/...` addresses go to the
  startup jobs, as before.
- They hold no `JobPosting` data: Google wants the whole description and a free way to apply on such a page.
- A run that finds under half of the lists it had last time writes nothing.
- Order for the first time: run Actions > Company pages (it writes the files), then deploy. For a new kind of list
  (`KIND_SUBJECTS`) it is the other way round: deploy, then run. A deploy that doesn't know the kind sends its addresses to
  the startup jobs for good.

## Visa sponsor pages

`/visa-sponsors/<company>` answers "Does <company> sponsor visas?" and `/visa-sponsors` lists those companies by country
(United States, United Kingdom), in English only. Finished HTML files made and served like the job list pages, right after
them. Code: `src/features/jobs/lib/files/visa-sponsors.ts` (which companies, and the writer), `src/lean/pages/visa-sponsors.tsx`
(the pages), `scripts/jobs/visa-sponsors.ts` (the daily workflow's `visa_sponsors` part of Files, on with `COMPANY_HTML`,
or Actions > Company pages), the rewrites in `next.config.ts` (on with `COMPANY_PAGES_URL`).

- A company has a page when its name was checked by hand (`src/data/employers/visa-registers.json`), a register has it today
  (`sponsorRegions` in `facts/visa.ts`), and it has 5 open jobs or more in that register's country.
- Only jobs from the company's own career site count, never a feed's: another employer may go by the same name. When two
  sites share a name, the run's log names the company and it has no page until `sites` in that file says which are its own.
- The facts come from the run's `meta.br`: `visa` (on the UK register, the newest H-1B year) and `registers` (the approved
  petitions of that year, and when the registers were read). A run without `registers` writes no pages.
- What the posts say is the scan's visa mark (`visaMark`): offers, rules it out, or nothing. "Could be sponsored" is the
  board's own rule (`sponsorsJob`), so the list matches the "Visa sponsor" filter.
- `pages/visa-sponsors/<slug>.html`, `index.html` and `sitemap.xml` (served as `/sitemaps/visa-sponsors.xml`).
  `visa-sponsors/manifest.br` (private bucket) holds each page's hash, its day and its one-sentence answer, which
  `sponsorLines` gives the company's own page. A changed page is written when its file is 7 days old.
- A company that went sends people on to the list. A run that finds under half of last time's companies writes nothing.
- The pages say a past petition or a licence is no promise, give each number its year, source and date, and carry the UK
  register's Open Government Licence line (docs/job-sources.md "Visa registers").

## Ready answers

What the site's common questions answer, worked out on GitHub after each run, so the browser reads a file and no
function runs. Code: `src/features/board/lib/ready.ts` (names and rules both sides share), `src/features/jobs/lib/files/ready-answers.ts`
and `scripts/jobs/ready-answers.ts` (the writer: the daily workflow's `ready_answers` part, on when the repository variable
`READY_ANSWERS` is 1, or Actions > Company pages), `src/features/board/components/data/ask.ts` (the reader).

- In the run's own folder, `v/<run>/answers/`. The browser reads `answers.json` first (once, then every five minutes),
  which names the newest run whose answers are all written. Between a run's job files and its answers, or when the
  answers step fails, it keeps the run before's, so those minutes never fall on the server. The next daily run makes the
  missing ones even when its own job files fail (`--missing`). When the named run's files are gone, the browser asks for one
  of them, then the API until it reads `answers.json` anew.
- `<board|salaries>/<n>.json` (512 and 64 files, about ten answers each) and `<companies|places>/<hash>.json`: the same
  answer the API gives, under the question itself. Every single filter, the pairs people pick most, the most common job
  titles and places, and every job list page's own filters (role, remote, place), so its links open without a search.
- First pages only (`READY_PAGES`): from page 2 a search needs an account (`page-door.ts`) and comes from the API ("Members' pages" above). The list of companies has its first three.
- `company/<n>.json`: each company's summary, which `/company/<slug>` opens with, 512 files. Its first page of jobs is not
  among them: anyone may download these files, and all companies' together were the whole list (2026-12-24). They lie in
  the private bucket: with `COMPANY_JOBS_PACKED=1` at the end of `board/pages.bin`, 512 groups whose places are
  `companies` in `board/pages.br` (2 files written, not 514); without it in `v/<run>/board/company/<n>.br`, 512 files
  by the same names. The reader goes by the run's own list (`member-pages.ts`). `/api/board?company=<slug>` gives
  one company's at a time, counted per visitor. So a company's page costs two requests to Vercel, not one.
- `city/<n>.json`: what `/map/<city>` opens with, the city's first page of jobs and the cities around it, up to 300 files, about one a city.
- `answers.json` says how many files of each kind a run has (`sizes`), so a reader finds the right file in a run written
  before or after a change (`OLD_SIZES`).
- The files are Brotli'd (`content-encoding: br`): about a sixth of the space.
- Packed layout (repository variable `READY_PACKED` = 1; empty: the files above): the same files, each gzip'd by
  itself, lie end to end in five files, `packed/<time>.<board|company|city|salaries|more>.bin`. They carry no
  `content-encoding`: with one, the CDN gives the whole file to a reader who asks for a part. `packed/<time>.json`
  lists each file's name with the file that holds it, its first byte and its end, and `answers.json` names that list
  (`packed`). The browser reads the list once, asks for its part with a `Range` header and unpacks it. It asks
  the API when it has no `DecompressionStream` (Safari before 16.4, Firefox before 113), on any answer but 206, and
  past the wait. The helper processes hand their parts to the first one, which writes them: 7 public files a run, not
  about 1,469.
- `suggest.json`: the names with the most jobs for the search boxes, with their counts, matched in the browser.
- The browser asks the API when a file is missing, over 72 hours old (26 for "last 24 hours") or slower than 1.5
  seconds (4 for a company's page), so switching the writer off only makes the site slower.
- The writer keeps the cards' titles and places in memory, reads each card file once, and can share the work between
  processes (`--processes`, at most two in Daily, fewer when their memory would not fit); the first writes `answers.json` when the others are done.
- Companies with a logo lead: within a day in job lists (`logosFirst` in `search.ts`, so a newer day still comes first),
  and on the companies page by jobs or by newest. A new logo moves its company up with the next run's answers.

## R2's free plan

1M writes (class A: a file written, or one listing call of up to 1,000 names) and 10M reads (class B) a month.
`src/lib/r2/budget.ts` counts the files the workflows write over the last 31 days (notes in the private bucket,
`usage/<day>/`) and refuses a run that would pass 800,000; the job database's own save is never refused.

- One note a writer: a writer says how many files it plans, and its first note books that plan whole (50 at least).
  Only a writer past its plan books more: 250, then 1,000 at a time.
- The collectors have no counter and write no notes.
- Listings, deploys and the site's day pages are not counted either: Cloudflare's own number is the true one.

Small files are packed together for this (cards, words, links, posts, company page shards, short answers). A normal
day (one Daily, one Company details, no hand run) after the release of 2026-12-26, against our own aim of under 5,000
(no code holds a day to it). The two switches are in "Switching to the packed layouts" below:

| What                                                                                                       | After the release | `COMPANY_JOBS_PACKED=1` | `READY_PACKED=1` too |
| ---------------------------------------------------------------------------------------------------------- | ----------------- | ----------------------- | -------------------- |
| Job files, with the board's own and `latest.json`                                                          | about 51          | about 51                | about 51             |
| Ready answers: about 1,469 public files and 514 private ones; packed, 7 and 2                              | about 1,983       | about 1,471             | 9                    |
| Company pages: at most 750 a day (`PAGES_A_DAY`), `live.br`, the manifest; a font or drawing only when new | up to 752         | up to 752               | up to 752            |
| Job list pages (1,000 jobs or more daily, the others when 7 days old), `/jobs`, sitemap, manifest          | about 650         | about 650               | about 650            |
| Visa sponsor pages (each when 7 days old), their list, sitemap and manifest                                | about 66          | about 66                | about 66             |
| Job database (2 files) and the usage notes, one a writer                                                   | about 10          | about 10                | about 9              |
| Listings: what the buckets hold (below), each writer's look at the usage notes, the clean-ups              | about 45          | about 45                | about 40             |
| Collectors' files: 7, no usage notes                                                                       | 7                 | 7                       | 7                    |
| Company details (its own workflow): state 4, founders 64, details 64, the logo list, at most 600 logos     | up to 733         | up to 733               | up to 733            |
| **In all**                                                                                                 | **about 4,300**   | **about 3,800**         | **about 2,300**      |

- Not in the table and not in the counter: a deploy adds 150 to 300 each time (its fixed files, every renamed file,
  some listing calls), and the site writes its day pages once a run (about 25, docs/light-pages.md).
- Job lists and visa pages are averages. The age rule does not spread them: pages written on one day come due
  together. By the log of 2026-12-25, job lists are about 355 to 875 a day, and most visa pages fall on one day of the
  week (about 380).
- A second Daily the same day writes no page twice: company pages share the day's 750, lists and visa pages go by
  age. It adds the job files, the answers, the notes and the listings.

One file a card shard, a word file and an answer was 16,000 writes a run.
Reads are kept down by the CDN in front of the public bucket (Cache-Control on every file).

Storage: 10 GB. The storage guard (`R2_MAX_BYTES` in `files/sink.ts`) is our own limit for both buckets together:
8 GiB since 2026-12-26, 5 before. Each writer adds its planned bytes to what the buckets hold, and is refused before
it writes anything when that passes the limit.

| Bucket  | How its size is read                                                                                    | Listing calls |
| ------- | ------------------------------------------------------------------------------------------------------- | ------------- |
| private | listed each time: by the Room job, by the first writer of Files, by Company details                     | about 2 each  |
| public  | from a small private file, `state/public-held.json` (bytes, and when listed); listed again every 7 days | about 100     |

So the guard can miss up to 7 days of the public bucket's growth.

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

## Switching to the packed layouts (owner)

Two repository variables, both empty at the release of 2026-12-26: the writers keep the old layout, and every reader
knows both. Daily and Actions > Company pages pass them to their ready answers step.

| Order | Variable                | When                                            | A run then writes               |
| ----- | ----------------------- | ----------------------------------------------- | ------------------------------- |
| 1     | `COMPANY_JOBS_PACKED=1` | no sooner than 2 days after the release is live | 2 private files, not 514        |
| 2     | `READY_PACKED=1`        | after the three steps below                     | 7 public files, not about 1,469 |

For 1: a server that still runs the code from before the release finds no file for a company's group, and the API works
that company's jobs out itself (slower, nothing breaks).

Before `READY_PACKED=1`, in this order:

1. The release has been live for 2 days. A browser that still runs the script from before it finds no file in a packed
   run and asks the API.
2. The guard worker (`workers/guard`) is deployed with the check that knows a packed run (`readyAnswers` in
   `services.ts` asks for the run's list). The check before it says every morning that the answers are gone.
3. Set the variable and watch the first packed run: a search on the public board must answer from the CDN. Ask for the
   same part twice: the answer is 206, and the second one says `cf-cache-status: HIT`. If not, unset the variable; the
   next run writes the old layout.

Measured on the live CDN on 2026-12-25:

| Asked                                                                                       | Answer                                                                      |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| A `Range` request for part of a file                                                        | 206 with `content-range`; the second ask comes from the CDN's cache (`HIT`) |
| The browser's permission question (`OPTIONS`) for the `range` header                        | allowed for our origin                                                      |
| `Range` for a file stored with `content-encoding`, by an asker who does not accept that one | ignored: the whole file comes. So the packed files carry none               |

Rollback of each switch: unset the variable. The next run writes the old layout, and readers follow each run's own
pointer and list.

## Later clean-ups

| What                                                                                                                                                | When                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Delete the 64 old state files, `state/company-facts/<0..63>.br`, and remove `factKeys.oldState` and the fall back in `readState` (`facts/store.ts`) | about a week after the release, and only when no branch older than it can still run Company details |
| A shared day limit, as a last stop for the page writers                                                                                             | planned, not built                                                                                  |
| The guard's alarm at 3,500 writes in 24 hours (today: a tenth of the month's limit)                                                                 | planned, not built                                                                                  |
