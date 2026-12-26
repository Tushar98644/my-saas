# Otto Jobs MCP server

Otto Jobs is a public, read-only [MCP](https://modelcontextprotocol.io) server. It lets people search Otto's open jobs from Claude, ChatGPT or any other MCP client, and see which companies are hiring for a role or skill (`companies_hiring`, shown on `/hiring-signals`). Each result links to Otto Sensei.

- **URL:** `https://www.ottosensei.com/api/mcp`. Always use `www`: the bare domain redirects, and MCP clients may not follow redirects.
- **Sign-in:** none. It reads public job data only.
- **Transport:** Streamable HTTP, stateless. It serves both 2026-07-28 clients (no handshake) and 2025-era clients (`initialize`), using `createMcpHandler` from `@modelcontextprotocol/server` 2.4.0 with `legacy: "stateless"`.

## Tools

| Tool               | Input                                                                                              | Returns                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `search`           | `query`: 1–100 characters of free text, e.g. `react developer remote berlin`                       | `{ results: [{ id, title, url }] }`: up to 10 of the newest matching openings. `title` reads "Job title at Company (place), via Source" and `url` is the job on Otto's board. The word `remote` anywhere in the query keeps remote jobs only. A second text block gives the total, or tips when nothing matched.                                                                                                                         |
| `fetch`            | `id`: an id from `search`                                                                          | `{ id, title, text, url, metadata }`: a short plain summary with the location, job type, level, posting date, skills, its source credit, the job's link and the Otto link.                                                                                                                                                                                                                                                               |
| `companies_hiring` | `query`: 1–100 characters of role or skill words, e.g. `data engineer`; `remote`: optional boolean | `{ companies: [{ company, openRoles, exampleTitles, ottoUrl, source }] }`: up to 15 companies with the most matching openings first posted in the last 30 days, most first. `exampleTitles` holds up to 3 job titles, newest first; `ottoUrl` is the company's page on Otto, never its own job board (owner, 2026-12-23); `source` reads "via Greenhouse". A second text block gives how many companies matched. Counts and titles only. |

- `search` and `fetch` are the names and shapes ChatGPT deep research and company knowledge expect.
- All three tools carry `title`, `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true` and `openWorldHint: false`. Claude's directory and OpenAI's review both check for these.
- How `search` reads the query:
  - Every word must start a word of the job's title, company, place or skills, as in the app's search box.
  - Common accents don't matter, so `zurich` finds Zürich.
  - A leading or trailing `remote` keeps remote jobs only.
  - Filler words (`jobs`, `in`, `at`, `role` and similar) are dropped.
- Errors come back as `isError` results that say what to do next, for example "Run search again for current openings."

## What it never returns

- **Job descriptions.** The feeds' terms allow their text inside the app only. See `src/app/api/jobs/[id]/route.ts`.
- **Himalayas jobs.** Their terms forbid passing jobs to other job search engines. See [job-sources.md](job-sources.md).
- **Feed jobs in `companies_hiring`.** It counts employers' own boards only: Greenhouse, Lever, Ashby, Workable, Recruitee, Personio, Workday, Gem and Pinpoint (`HIRING_SIGNAL_SOURCES` in `src/features/jobs/lib/companies/hiring-signals.ts`). Himalayas, Remote OK, Jobicy and USAJOBS are feeds, not company boards, so they never count; Jobvite is left out because its board id names no careers page to link.
- **Copies and general applications.** A copy is the same opening in another city; it is shown once, and any copy's place still matches.
- **Internal fields:** board tokens, external ids, work-rights facts and place codes.

## Links in results

- `url` / `applyUrl`: the job on Otto's board (`/?job=<id>`), credited "via <Source>"; Pro opens the posting there. Apply links are what Pro sells, and a connector without sign-in was a way to copy them all (2026-12-22). Remote OK's jobs keep the posting's own link, unchanged, as its terms ask (`linkRequired` in `src/features/jobs/lib/match/paywall.ts`).
- `ottoUrl`: `/login?next=/dashboard/jobs?tailor=<id>` with top-level `utm_source=mcp&utm_medium=connector&utm_campaign=otto_jobs`.
  - After sign-in, it opens "tailor resume" for that job.
  - PostHog page views pick up the UTM tags.

## Privacy and limits

- **Nothing to sign in with.** No cookies, and no conversation data is stored.
- **Logs keep counts only:** the number of query words, the result (or company) count, the total and the time taken. They never keep the query text or the IP address.
- **Unknown origins.** A browser client from an origin outside the known list (Otto, Claude, ChatGPT, localhost) is logged by origin only, and still served. Strict Origin checks break real hosts.
- **Rate limits:**
  - 20 tool calls a minute, 60 an hour, 200 a day and 60 requests a minute per network (an IPv4 address, or an IPv6 /64), counted in each server's memory; 100 a minute and an hour, 500 a day and 300 requests a minute for Claude's own fixed addresses (published at platform.claude.com/docs/en/api/ip-addresses), which many people share. The user agent is never believed.
  - Everybody together: 300 tool calls an hour and 1,500 a day, and as many again for Claude's addresses (`CEILINGS.mcp` and `.claude`, `src/lib/limits/ceiling.ts`). Raise it when real use comes near; `ceiling.reached` in Sentry says so.
  - One JSON-RPC message per request: batches (dropped from MCP in 2025-06-18) get a -32600 error, and a body that isn't valid JSON gets -32700, so neither can carry tool calls past the limit.
  - Over a limit, the answer is a JSON-RPC 429 with `Retry-After`.
- **Search limits:**
  - One SQL query per search or `companies_hiring` call, with an 8-second `statement_timeout`; search answers are cached per query until the next job ingest.
  - Both read each job's stored search words (`listings.search`) through a GIN word index, `listings_words_idx` (each query word a word start, `'word':*`; a trigram index before 2026-12-16), so a query costs about its matches, not all 150,000 jobs: 3 to 70 ms per query on a synthetic copy of that size, against 0.5 to 2.3 s for the old scan.
  - `companies_hiring` returns at most 15 companies and 3 titles each, counting openings first posted in the last 30 days (`HIRING_SIGNALS_LIMITS`). An opening listed in several cities counts once.
  - At most 10 results; the code also caps paging at 100 skipped.
  - Request bodies over 64 KB are refused.
- **HTTP behaviour:**
  - `GET` and `DELETE` answer 405, since there are no streams or sessions.
  - CORS allows any origin (`*`), which is safe with no credentials.
  - Every answer is `Cache-Control: no-store`.

## Add it to a client

- **Claude (web, desktop):**
  1. Open Settings → Connectors (claude.ai/customize/connectors) → Add custom connector.
  2. Paste the URL and leave auth empty.
  3. In a chat, turn it on under + → Connectors.
  - On Team or Enterprise, an Owner adds it.
- **Claude Code:** `claude mcp add --transport http otto-jobs https://www.ottosensei.com/api/mcp`
- **ChatGPT:**
  1. Open chatgpt.com/plugins → + → Add custom MCP server.
  2. Paste the URL and choose no authentication.
  3. Choose Create as a plugin.
  - Which plans allow custom servers isn't documented.
- **MCP Inspector:**
  - `npx @modelcontextprotocol/inspector@2.17.0 --cli https://www.ottosensei.com/api/mcp --method tools/list --strict`
  - `npx @modelcontextprotocol/inspector@2.17.0 --cli https://www.ottosensei.com/api/mcp --method tools/call --tool-name search --tool-arg query="data analyst remote"`
  - `npx @modelcontextprotocol/inspector@2.17.0 --cli https://www.ottosensei.com/api/mcp --method tools/call --tool-name companies_hiring --tool-arg query="data engineer"`

## On the site

- `/free-tools#mcp` shows the URL and these steps for Claude, Claude Code and ChatGPT, in every language.
- `llms.txt` and `llms-full.txt` have an "Otto Jobs MCP" section with the same URL and steps.
- The words live in `src/data/texts/*/`; the URL comes from `OTTO_JOBS_MCP_PATH` in `src/content/paths.ts`. Change them with this page.
- **Server Card:** `/api/mcp/server-card` serves the [SEP-2127](https://modelcontextprotocol.io/seps/2127-mcp-server-cards) card (`application/mcp-server-card+json`, the place the extension reserves beside a streamable HTTP endpoint).
  - Built from [mcp/server.json](mcp/server.json) by `src/lib/mcp/server-card.ts`: name, title, description, version, website, icon, and the `/api/mcp` remote with the protocol versions the SDK accepts. Change `server.json` and the card follows.
  - No tools: the extension leaves them to `tools/list` on a live connection.
  - CORS `*`; the CDN keeps it a day (`s-maxage=86400`), browsers an hour. No database read.

## Listing

Checked 2026-12-16 against the registry docs (mcp-publisher v1.8.33, schema 2025-12-11), Claude's [submission](https://claude.com/docs/connectors/building/submission) and [review criteria](https://claude.com/docs/connectors/building/review-criteria) pages, and OpenAI's [plugin submission](https://developers.openai.com/apps-sdk/deploy/submission) page. Nothing is submitted yet.

### Official MCP Registry

- **Published 2026-12-16** as `com.ottosensei/jobs@1.1.0`, and **2026-12-26 as `@1.1.1`** (new description, after the deploy that serves 1.1.1) (DNS proof: one TXT record at `@` in Cloudflare; key in `~/Desktop/Development/Backups/server/mcp-registry-key.pem` on the owner's Mac, outside the repo). The steps below are kept for the next version.

- [mcp/server.json](mcp/server.json) passes the 2025-12-11 schema: name `com.ottosensei/jobs`, version `1.1.1` (same as `OTTO_JOBS_SERVER.version`), one `streamable-http` remote, the public GitHub repo and the 512 px icon.
- **DNS proves the domain, not HTTP.** HTTP auth reads `https://ottosensei.com/.well-known/mcp-registry-auth` and fails on any redirect, and the bare domain 308s to www in Vercel's domain settings, before the app runs. One TXT record in Cloudflare changes nothing else.
- Steps, in a terminal at the repo root (`openssl version` must say OpenSSL 3 or later, not LibreSSL):
  1. `brew install mcp-publisher`
  2. Make a key outside the repo: `openssl genpkey -algorithm Ed25519 -out ~/Desktop/Development/Backups/server/mcp-registry-key.pem`
  3. Print the record: `echo "v=MCPv1; k=ed25519; p=$(openssl pkey -in ~/Desktop/Development/Backups/server/mcp-registry-key.pem -pubout -outform DER | tail -c 32 | base64)"`
  4. Cloudflare → ottosensei.com → DNS → Add record: Type `TXT`, Name `@`, Content = the line from step 3, TTL Auto. Keep the other TXT records.
  5. Wait until `dig +short TXT ottosensei.com` shows it.
  6. Log in: `MCP_PRIVATE_KEY="$(openssl pkey -in ~/Desktop/Development/Backups/server/mcp-registry-key.pem -noout -text | sed -n '/priv:/,/pub:/p' | sed '1d;$d' | tr -d ' :\n')" mcp-publisher login dns --domain ottosensei.com`
  7. `mcp-publisher validate docs/mcp/server.json`, then `mcp-publisher publish docs/mcp/server.json`
  8. Check: `curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=com.ottosensei/jobs"` shows `"name":"com.ottosensei/jobs"`.
- Keep the key file private and backed up; never commit it. Each later publish needs a new `version`, in `server.json` and `server-info.ts` together.
- PulseMCP and Glama import from the registry.

### Claude Connectors Directory

- **Ready:** every tool has a `title`, `readOnlyHint: true` and `destructiveHint: false`; names are short; Streamable HTTP; no sign-in; a bad input gets an error naming what to send; our own data on our own domain.
- **Needs** a paid Claude plan. Steps:
  1. Test first: add the URL as a custom connector (see "Add it to a client") and run the three prompts below.
  2. Open claude.ai/directory/manage → Submit new → MCP connector.
  3. Connection: `https://www.ottosensei.com/api/mcp`, one URL for everyone.
  4. Tools: they sync; expect 3 read-only tools and no flags.
  5. Listing:
     - Name: `Otto Jobs`
     - One-liner: `Search open jobs from employer career sites and see which companies are hiring for a role or skill.`
     - Description: the paragraph below.
     - Categories: job search or career, if offered.
     - Documentation URL: `https://www.ottosensei.com/free-tools#mcp`
     - Privacy policy URL: `https://www.ottosensei.com/privacy`
     - Support contact: `hello@ottosensei.com`
     - Icon: `public/brand/otto-sensei-icon-512.png`
     - Slug: `otto-jobs` (permanent).
  6. Use cases: the three prompts below; users need no account; reads data only.
  7. Company: Otto Sensei, `https://www.ottosensei.com`, your email.
  8. Authentication: none.
  9. Data handling: our own API; no health data; no sponsored content.
  10. Test & launch: confirm you ran every tool. Compliance: tick the 7 acknowledgments. Then submit.
- After the automatic scan it is listed as a Community connector; status shows in the same portal. Escalations: `mcp-review@anthropic.com`.
- **Prompts:**
  - "Find remote data analyst jobs, then show me details for the newest one." (`search`, `fetch`)
  - "Which companies are hiring Rust engineers right now?" (`companies_hiring`)
  - "Show me nurse jobs in London." (`search`)
- **Description:** Otto Jobs searches open jobs that Otto Sensei collects from company career sites and public job feeds. Ask for a role, skill, company or place, add "remote" for remote jobs only, and get up to 10 of the newest matching openings, each with a link to the job on Otto Sensei. Ask for one job's details to see its location, job type, level, posting date and skills. Or ask which companies are hiring for a role or skill: it counts openings first posted in the last 30 days and returns up to 15 companies with example titles and a link to their open jobs on Otto Sensei. Read-only, no account needed, and no conversation data is stored. Full job descriptions are not included; the link opens the job's page on Otto Sensei, where the apply link is part of Pro. (Sent to Claude's directory in this form on 25 December 2026.)
- **Watch after listing:** Claude's calls come from a few shared addresses. If 429s show up for real use, raise `CEILINGS.mcp` (`src/lib/limits/ceiling.ts`), `MCP_LIMITS.platformCalls` in `src/app/api/mcp/route.ts` to a third of it, and the firewall's rule for `/api/mcp` (setup.md 1b), in that order.
- **Optional:** the privacy page has no MCP line (its abuse-counter line covers the per-network counter). A short "Otto Jobs MCP" line would help if it goes to Verified review.

### ChatGPT plugins (note only)

- A server with no sign-in is accepted (`auth.type: "none"`); public servers may not use API keys or fixed headers.
- Submit at platform.openai.com/plugins → Upload new or existing plugin, as an organization owner (or with Apps Management Write), after individual or business verification in the organization settings.
- Needs a plugin ZIP with one MCP server, `websiteURL`, `supportURL`, `privacyPolicyURL`, `termsOfServiceURL` (`https://www.ottosensei.com/terms`), a square logo of at least 48 px, 5 positive and 3 negative test prompts, and a demo video link.
- Domain verification: OpenAI gives a token, served alone as plain text at `https://www.ottosensei.com/.well-known/openai-apps-challenge`. Not built yet; a small route returning an env var would do.

## Hiring signals page

- `/hiring-signals` shows `companies_hiring` for three sample searches (`EXAMPLE_QUERIES`: data engineer, rust, product designer), the top 5 companies each, read once a day (`cachedForDay`, dropped when the ingest finishes) and rendered on the server.
- **Waitlist:** there is no waitlist table, so the form posts to `/api/feedback` as an `idea` whose message starts with `[hiring-signals-waitlist]`, then the email, the parts picked (filters, alerts, CSV) and the note. Find sign-ups with `select created_at, message from feedback where message like '[hiring-signals-waitlist]%'`. The feedback limits apply (10 a day per network, 20 per account, 100 for everybody signed out together).
- The route isn't in the SEO registries, the sitemap or `PAGE_NAMESPACES` yet; it renders in every language, since all five translate `hiringSignals`.

## Code

| File                                                                                     | What                                                                                               |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `src/app/api/mcp/route.ts`                                                               | The route: CORS, origin logging, rate limits and the SDK handler                                   |
| `src/lib/mcp/otto-jobs.ts`                                                               | The server: instructions, the three tools, query parsing and result text                           |
| `src/features/jobs/lib/companies/public-search.ts`                                       | `searchPublicJobs` and `publicJobById`: the bounded query and the public field whitelist           |
| `src/app/api/mcp/route.test.ts`, `src/features/jobs/lib/companies/public-search.test.ts` | Both eras end to end, errors, limits, CORS, and what is left out                                   |
| `src/lib/mcp/server-info.ts`                                                             | The server name, version, path and the `companies_hiring` name, for pages that link to it          |
| `src/features/jobs/lib/companies/hiring-signals.ts`, `hiring-signals.test.ts`            | `companiesHiring`: the bounded per-company count, the source allow-list and its tests              |
| `src/app/[lang]/(marketing)/hiring-signals/`                                             | The public `/hiring-signals` page: live examples cached a day, how to use the tool, and a waitlist |
