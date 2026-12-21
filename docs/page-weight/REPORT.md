# Otto Sensei: zero-waste page audit (final report)

> **Since 2026-12-19:** pricing, free tools, the companies hub and the home page are job board pages (`src/app/[lang]/(site)`), not lean pages. Lean pages now use Geist, Newsreader and Geist Mono (`src/lean/fonts`), not Inter. Files are in `public/_l/`. The text below is the original plan; `src/lean/paths.ts` lists what is lean today.

Date: 2026-12-13. Production: commit ca903be. All "now" sizes are measured on saved live pages; all "floor" sizes are measured on hand-trimmed sample files and then re-measured by a separate fact-check. Anything that is a guess is marked **(est.)**.

Files: samples `/private/tmp/claude-501/s/597971418949/scratchpad/page-audit/floor/*.html`, saved live pages `/private/tmp/claude-501/s/597971418949/scratchpad/page-audit/pages/`, full design `/private/tmp/claude-501/s/597971418949/scratchpad/page-audit/architecture.md`.

---

## 1. What is wrong today

- **Each page is sent twice.** About 66% of every HTML file is a hidden React copy of the page (the "flight"). Salary page: 68 KB of 103 KB. Company hub: 165 KB of 265 KB. Next 16.4.5 has no switch to turn it off (checked in the source).
- **Each page is stored about 4 times.** On every write Vercel stores the HTML, the `.rsc` file and the prefetch segment files. Pricing: 457 KB per write, and the HTML is only 38% of that.
- **Static pages are still billed as ISR.** The 1,350 salary pages never change, yet each read is billed: 13 units per read if Vercel bills raw bytes, 3 if it bills compressed bytes.
- **Framework weight on simple pages.** First visit loads 172 KB gzip of shared JS and 51 KB gzip of CSS (285 KB raw, 3 files), even on pages that only need a menu button. Inside the HTML there is more waste: long class strings (11-62 KB per page), inline SVG drawn twice (7.5-26 KB), JSON-LD with no rich result (FAQPage and ItemList, up to 11 KB), a hidden second copy of the menu, and a 17 KB 404 page inside every flight.
- **Deploys and crawlers multiply the cost.** Every deploy starts a fresh ISR cache, so with one deploy a day every crawled company URL (about 24,300 slugs x up to 5 languages) is rendered and written again. Company pages caused 4.6K of 5.3K write units in 6 hours. The proxy also runs on every salary, blog and resume request, which can count Fast Origin Transfer twice.

---

## 2. The zero-waste design, in plain words

**What changes**

- Public pages stop using the React page pipeline. A small "lean kit" prints plain HTML from string templates: no React, no flight copy, no hydration.
- One shared CSS file with short class names, icons drawn by CSS, drawings as image files, and one small deferred script (about 3-5 KB raw / 1.5-2 KB gzip **(est.)**) for the menu, language hint, sign-in swap, analytics, `?ref=` and `?code=`. Tools such as the salary calculator get their own small script.
- Two ways to deliver:
  - **Static (S):** pages whose content lives in code (salary, hubs, resume examples, blog, compare, ATS, legal, free tools, small calculators). A build script writes them to `public/_l/p/<locale>/...html` before `next build`, and rewrites keep the real URLs. Cost per visit: **0 ISR units, 0 functions, 0 proxy runs.**
  - **Data (D):** pages built from database rows (company pages, startup-jobs, company hub, report, hiring signals, later pricing and home). Served by a route handler that returns the same lean HTML as **one** cache entry (no `.rsc`, no segment files).
- Login, account, dashboard, studio and extension stay on the App Router. They get only the shell fixes already in progress.

**What stays the same**

- Every URL, the `/en/...` 308 redirect, hreflang and x-default, titles, descriptions, canonicals, og image, robots rules (for example noindex on 0-job companies).
- Every visible word and every link. JSON-LD that does something stays: BreadcrumbList, Organization, WebSite, WebApplication/SoftwareApplication, Article, Dataset.
- Sitemaps, robots.txt, llms.txt, RSS, analytics events, server Sentry.

**What it costs**

- Moving between pages becomes a normal page load (about 3-6 KB gzip of HTML; CSS and JS are already cached). No React instant switch.
- Two ways to render the header and footer until all public pages have moved. Both must read the same nav and message data.
- Work **(est.)**: kit and tests 2-3 days, salary 1 day, company pages 1-2 days, each further type 0.5-1 day, home and pricing 2-3 days.
- New tests: head parity, word parity, byte budgets, link check, 404 checks, one screenshot diff per page type.

**Critic's corrections (adopted)**

| Problem found                                                                         | Fix                                                                                                                                                                          |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/p/` already redirects to `/` (old portfolios, next.config.ts:45)                    | Use `/_l/p/` for pages and `/_l/a/` for hashed assets                                                                                                                        |
| `?code=` through the proxy would rewrite to `/en/...`, which no longer exists, so 404 | Take lean paths fully out of the proxy. The shared script sets `otto_promo` itself (the cookie is not httpOnly)                                                              |
| A first visit through an invite link would lose the referral                          | The shared script always runs the `?ref=` capture                                                                                                                            |
| Home: signed-in users are sent to /dashboard by the proxy                             | Keep the proxy on `/` and locale homes                                                                                                                                       |
| Route handlers get no layouts, so `[lang]` and `requirePublished` checks are skipped  | Each handler checks `isEnabledLocale`, `isPublished` and the slug before any DB read                                                                                         |
| `next/link` into a lean page wastes a request and can create `.rsc` cache keys        | One `isLeanPath()` check inside IntentLink, nav, footer and picker prints a plain `<a>`, plus a test                                                                         |
| ISR for 121K company URLs: with daily deploys, writes become the binding limit        | Long-tail D pages use a dynamic handler with `Vercel-CDN-Cache-Control` (0 ISR units). **The fact-check disputes this, see section 6.** Decide with a preview test at wave 3 |

**Fact-check corrections to the floors (adopted)**

- Keep the apple-touch-icon, `format-detection`, one Inter font preload, `body data-r` for analytics, and the script tag for each tool. Together about 150-250 B per page.
- Logo: use `otto-sensei-mark.svg` (1,384 B). The samples used a 24.6 KB PNG shown at 28 px, which would slow the first visit.
- Keep non-breaking spaces in Spanish and French text (titles, prices, French punctuation).
- The salary calculator needs its "enter your pay", "invalid hours" and note strings in the HTML (+150-250 B).
- Menu script must keep today's behaviour: Escape and outside click close it, focus returns, `aria-controls`, scrolled state, and the main nav hides when signed in.

---

## 3. All page types: today vs floor

Sizes in KB. "Fixed %" is the fact-checked saving vs today's raw size after the corrections above. "Verified" means both sizes were re-measured independently and a word and link diff against the live page found no content lost.

| Page                  | Now raw | Now gzip | Floor raw | Floor gzip | Saved raw | Saved gzip | Fixed % | Verified                                 |
| --------------------- | ------: | -------: | --------: | ---------: | --------: | ---------: | ------: | ---------------------------------------- |
| Salary amount (en)    |   102.9 |     16.6 |       7.4 |        2.4 |     92.8% |      85.5% |   92.5% | Yes                                      |
| Salary amount (es)    |   103.7 |     17.8 |       8.0 |        2.6 |     92.3% |      85.5% |   91.9% | Yes (keep NBSP)                          |
| Salary hub            |   254.3 |     25.8 |      27.0 |        4.5 |     89.4% |      82.7% |   89.3% | Yes                                      |
| Company page (en)     |   135.3 |     18.8 |      13.2 |        3.7 |     90.3% |      80.3% |   90.3% | Yes                                      |
| Company page (de)     |   137.0 |     19.0 |      14.0 |        3.9 |     89.8% |      79.6% |   89.8% | Yes                                      |
| Company hub           |   264.9 |     24.2 |      16.8 |        4.2 |     93.7% |      82.7% |   93.7% | Yes (100 links, not 104)                 |
| Startup-jobs hub      |   206.6 |     24.2 |      18.5 |        4.8 |     91.0% |      80.0% |   91.0% | Yes                                      |
| Startup-jobs facet    |   230.0 |     25.6 |      21.5 |        5.1 |     90.7% |      80.0% |   90.6% | Yes                                      |
| Resume example        |   161.6 |     26.9 |      13.1 |        4.7 |     91.9% |      82.6% |   91.8% | Yes                                      |
| Resume examples index |   162.2 |     22.6 |      14.1 |        4.8 |     91.3% |      78.6% |   91.2% | Yes                                      |
| Resume builder        |   151.5 |     25.3 |      14.5 |        5.1 |     90.4% |      79.7% |   90.3% | Yes (needs move, owner's call)           |
| Resume checker        |   133.6 |     25.6 |       8.3 |        2.9 |     93.8% |      88.7% |   93.7% | Bytes yes; tool port not designed        |
| Job match             |   110.1 |     20.4 |       8.6 |        3.0 |     92.2% |      85.1% |   91.7% | Bytes yes; needs tool restyle            |
| Blog article          |   127.3 |     24.1 |      17.5 |        5.9 |     86.3% |      75.4% |   86.1% | Yes                                      |
| Blog index            |   111.2 |     18.7 |      11.8 |        4.1 |     89.4% |      78.3% |   89.2% | Yes                                      |
| Compare page          |   127.4 |     19.5 |      12.9 |        3.8 |     89.9% |      80.4% |   89.7% | Yes                                      |
| ATS page              |   116.0 |     18.8 |      13.0 |        3.8 |     88.8% |      79.8% |   88.5% | Yes                                      |
| Free tools            |   111.0 |     18.5 |      10.5 |        3.7 |     90.5% |      79.9% |   90.3% | Yes                                      |
| Notice calculator     |    90.7 |     14.2 |       6.9 |        2.4 |     92.3% |      83.2% |   92.1% | Yes                                      |
| Hiring signals        |   105.1 |     17.5 |      12.1 |        3.8 |     88.5% |      78.0% |   88.3% | Yes                                      |
| Legal (terms)         |   101.1 |     19.9 |      16.9 |        5.7 |     83.3% |      71.3% |   83.2% | Yes                                      |
| Report                |   177.1 |     23.6 |      21.9 |        6.0 |     87.7% |      74.6% |   87.6% | Yes                                      |
| Pricing               |   178.4 |     28.8 |      17.7 |        5.1 |     90.1% |      82.2% |   89.8% | Bytes yes; signed-in strings missing     |
| Home (en)             |   234.7 |     42.0 |      18.5 |        5.2 |     92.1% |      87.6% |   92.0% | Partly: demo images not built or counted |
| Home (fr)             |   240.1 |     43.9 |      20.3 |        5.7 |     91.5% |      86.9% |   91.4% | Partly (keep NBSP)                       |

Leaving out the HTML end tags the spec allows (`</li>`, `</td>`, ...) saves 0.4-2.5 KB more on table pages (company hub 14.0 KB = 94.7%, report 19.3 KB, pricing 16.9 KB).

**Billing per page view (cache miss):**

|                                     | Today                                           | After                                                        |
| ----------------------------------- | ----------------------------------------------- | ------------------------------------------------------------ |
| S pages (salary, blog, resume, ...) | 12-32 ISR units raw (2-4 compressed)            | **0 units** (static file)                                    |
| D pages (company, facets)           | 17-29 units raw                                 | 2-3 units raw, 1 compressed, or 0 with the CDN-header option |
| Write per change (company page)     | HTML + .rsc + segments, about 375 KB **(est.)** | one entry, about 13 KB raw / 4 KB gzip                       |

---

## 4. The honest answer on "99%"

**On raw page size: no page can reach 99% without deleting real content.** 1% of today is only 0.9-2.6 KB. The SEO head alone (title, description, canonical, hreflang, og) is 1.2-2.3 KB, and the visible text alone is 2-10 KB. Even a page of pure text with zero tags would sit above 1%:

| Page               | 1% budget | Head + JSON-LD + text, zero tags | Best possible saving |
| ------------------ | --------: | -------------------------------: | -------------------: |
| Salary amount      |    1.0 KB |                           3.9 KB |                96.2% |
| Salary hub         |    2.5 KB |              21.7 KB (270 links) |                91.5% |
| Home               |    2.3 KB |                           9.7 KB |                95.9% |
| Pricing            |    1.8 KB |                          11.4 KB |                93.6% |
| Report             |    1.8 KB |                           9.8 KB |                94.5% |
| Legal (terms)      |    1.0 KB |                          11.8 KB |                88.3% |
| Free tools         |    1.1 KB |                           7.4 KB |                93.3% |
| Notice calculator  |    0.9 KB |                           4.7 KB |                94.8% |
| Startup-jobs facet |    2.3 KB |                          14.4 KB |                93.8% |

So the real result is **83-94% smaller raw and 71-89% smaller gzip**. Gzip saves less in percent because today's repeated copies already compress well.

**Where "99%+" IS reached:**

1. **Waste measure (the meaningful one).** After the move, more than 99% of every shipped byte is content, links, SEO tags or the minimum tags to show them. Non-content left in the floors: 80-530 B of short class names per page. The one exception is the report: 2.5 KB of inline bar-width styles. Fix: draw the bars from the visible number with CSS, or accept them as needed presentation. A byte-budget test per page type keeps it there: shipped page at most floor + 1%.
2. **Billing measure for static pages.** Salary, blog, resume, compare, ATS, legal and the small tools go from 12-32 ISR units per read to **0**: a 100% cut, and about 70% of today's ISR reads disappear in wave 1.
3. **Framework JS on content pages.** 172 KB gzip of shared JS becomes about 2 KB **(est.)** of cached script: about 99% less.

**What blocks more:** only real content. That means 20-40 job rows with long external ATS links, 270 salary links on the hub, terms text, French and German text (15-28% longer), and table markup that needs one tag per cell. Cutting any of these would hurt SEO or visitors, so it is not recommended.

---

## 5. Order of work

| Wave | Pages                                                                                            | Delivery                                    | Gain                                                                                                     |
| ---- | ------------------------------------------------------------------------------------------------ | ------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 0    | Quick wins on all App Router pages + lean kit                                                    | —                                           | FAQPage/ItemList JSON-LD, twitter duplicates and next/image logo gone: about 3-11 KB per page **(est.)** |
| 1    | **Salary amounts (1,350)**                                                                       | S                                           | their ISR reads to 0; 103 → about 7.7 KB                                                                 |
| 2    | Salary hub (5)                                                                                   | S                                           | 254 → 27 KB                                                                                              |
| 3    | Company pages (about 24.3K slugs x locales)                                                      | D, decision test (section 6)                | 135 → 13 KB; settles the write limit                                                                     |
| 4    | Resume examples (250) + index                                                                    | S                                           | 162 → 13-14 KB                                                                                           |
| 5    | Blog (20) + index                                                                                | S                                           | 127 → 17.5 KB                                                                                            |
| 6    | Compare (70), ATS (65) + hubs                                                                    | S                                           | about 90%                                                                                                |
| 7    | Startup-jobs hub and facets (265), company hub, report, hiring signals                           | D (shares the job-row template from wave 3) | about 88-94%                                                                                             |
| 8    | Legal, free tools, notice, letter tools; owner's call: resume builder, resume checker, job match | S + small scripts                           | about 83-94%                                                                                             |
| 9    | Pricing, then home                                                                               | D, ISR (few URLs), proxy stays on `/`       | about 90-92%; highest risk (conversion)                                                                  |

Each wave ships inside the normal one-push-a-day release.

### Wave 0 + 1, ready to build (salary amount pages)

**A. Quick wins (App Router, before the kit)**

1. Drop FAQPage JSON-LD in `src/app/[lang]/(marketing)/salary-to-hourly-calculator/[amount]/page.tsx`. The FAQ text stays visible.
2. In `src/components/site/page-metadata.ts`, drop `twitter:title/description/image/alt`, `og:locale:alternate` and the og:image size and alt fields. Keep `twitter:card`.
3. In `src/components/site/brand.tsx`, render the logo as `<img src="/brand/otto-sensei-mark.svg" width height alt>` instead of `getImageProps`.

**B. Lean kit**

1. **Pragma check first (one file).** Create `src/lean/jsx-runtime.ts` and `jsx-dev-runtime.ts`, plus one template with `/** @jsxImportSource @/lean */`. Run that one test under Vitest and the template under Bun. If either fails, use a typed `html`...` tagged-template helper instead.
2. **Head.** `src/lean/head.tsx` exports `headTags(merge(rootMetadata(locale), pageMetadata(...)), ROOT_VIEWPORT, jsonLd)`. It prints: title, description, canonical, every hreflang + x-default, og title/description/url/site_name/locale/image/type, twitter:card, robots, icon, **apple-touch-icon**, theme-color, **format-detection**, **one Inter preload**, the CSS link and the deferred scripts.
3. **Shell.** `src/lean/shell.tsx` holds the header, footer and a `<details>` picker with only this page's hreflang links. It reads the same nav, footer and message modules as the React shell. Body carries `data-r="/salary-to-hourly-calculator/[amount]"`. Do not copy any half-done state from the in-progress files.
4. **CSS.** `src/lean/site.css` uses `@reference` to the theme and `@apply` with short classes. `scripts/site-build/lean-build.ts` compiles it with `@tailwindcss/node` + lightningcss into `public/_l/a/s.<hash>.css`. Fonts are hashed copies of `src/app/fonts/inter-latin.woff2` (check the opsz axis), and the size-adjust fallback face is copied from next/font.
5. **Shared script `src/lean/client/a.ts`**, bundled with Bun.build into `public/_l/a/a.<hash>.js`:
   - menu: one nav, class toggle, Escape, outside click, focus return, aria-controls, scrolled state;
   - sign-in swap from the `otto_si` cookie, which also hides the main nav;
   - language hint from the head hreflang + `navigator.language`;
   - `src/lib/analytics/client.ts` as-is;
   - `?ref=` capture always, with the claim and toast loaded lazily;
   - `?code=`: `parsePromoCode` sets `otto_promo` (path=/, SameSite=Lax, Secure, 14 days), skipped on `/auth/`.
6. **Calculator `src/lean/client/calc.ts`** from `src/features/salaries/lib/convert.ts`. Labels come from the page's pay list. The empty, invalid and note strings go in `data-` attributes in the HTML. Result goes into an `<output>` with reserved height (CLS 0).
7. **Template `src/lean/pages/salary-amount.tsx`.** Keep every word, all 44 links, the FAQ as `<details>`, Otto as a lazy `<img>` with the same alt, and the NBSP characters.
8. **Build.** `scripts/site-build/lean-build.ts` loops over 270 slugs (`\d+-an-hour` and `\d+-a-year`) and the 5 locales, and writes `public/_l/p/<locale>/salary/<slug>.html` **only where `isPublished(locale, path)`** is true. Then it runs a minify pass. In `package.json`: `"build": "bun scripts/site-build/lean-build.ts && next build"`. Add `public/_l/` to `.gitignore`.
9. **`next.config.ts`:**
   - `beforeFiles` rewrites:
     - `/salary-to-hourly-calculator/:amount(\d+-an-hour|\d+-a-year)` → `/_l/p/en/salary/:amount.html`
     - `/:lang(es|pt-br|fr|de)/salary-to-hourly-calculator/:amount(\d+-an-hour|\d+-a-year)` → `/_l/p/:lang/salary/:amount.html`
   - A redirect `/en/salary-to-hourly-calculator/:amount` → unprefixed, 308. The proxy does this today and will no longer run here.
   - Headers: `/_l/a/:path*` immutable for 1 year. Direct `/_l/p/:path*` hits get noindex, or redirect them.
10. **`src/proxy.ts` matcher:** exclude `/_l/`, the salary paths in all locales, and their `has: code` entry.
11. **Links.** Add `isLeanPath()` in `src/components/site/intent-link.tsx`, the nav, the footer and the picker, so these links print a plain `<a>`. Add a test that no `next/link` points at a lean route.
12. **Delete** `[amount]/page.tsx`. The salary hub keeps its links, now plain `<a>`.
13. **Tests:**
    - head parity against `pages/salary-amount*.html`;
    - word parity (only the repeated result list may be missing);
    - byte budget: en at most 7.8 KB, es at most 8.5 KB;
    - link check over all 1,350 files;
    - 404 for an unknown amount and for an unpublished locale.

### How to measure after each step

Locally, with no network: `wc -c public/_l/p/en/salary/48000-a-year.html` and `gzip -9c public/_l/p/en/salary/48000-a-year.html | wc -c`.

On the preview or production URL: **one request per URL, at most 1 per second**, and save the result. Each request uses our quota.

```sh
U=https://www.ottosensei.com/salary-to-hourly-calculator/48000-a-year   # or the preview URL
D=/private/tmp/claude-501/s/597971418949/scratchpad/page-audit/pages
# One request: body saved decoded (raw), size_download = bytes on the wire (compressed)
curl -s --compressed -o $D/after-salary.html -D $D/after-salary.h \
  -w 'status=%{http_code} wire=%{size_download}\n' "$U"
wc -c < $D/after-salary.html                          # raw size (target ~7,700)
gzip -9c $D/after-salary.html | wc -c                 # gzip size (target ~2,500)
grep -c '__next_f' $D/after-salary.html               # must be 0 (no flight)
grep -o 'hreflang="[^"]*"' $D/after-salary.html | sort -u | wc -l   # must be 6
grep -iE '^(x-vercel-cache|content-type|x-robots-tag|strict-transport)' $D/after-salary.h
# x-vercel-cache HIT on a 2nd visit (next day), text/html, NO x-robots-tag on the real URL
```

Status checks (one each, 1 s apart):

```sh
curl -s -o /dev/null -w '%{http_code}\n' https://www.ottosensei.com/salary-to-hourly-calculator/48001-a-year   # 404
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://www.ottosensei.com/en/salary-to-hourly-calculator/48000-a-year   # 308 -> unprefixed
curl -s -o /dev/null -D - 'https://www.ottosensei.com/salary-to-hourly-calculator/48000-a-year?code=TEST' | grep -i set-cookie   # none (the script sets it)
```

Then, in the browser:

- `?ref=` and `?code=` set their cookies.
- PageSpeed mobile = 100.
- Google URL Inspection live test on one en and one es page.

**Billing check (the most important one):** 2-3 days after the deploy, open Vercel Usage → ISR Reads/Writes by route and confirm salary routes are at 0. In the same view, divide one D route's read units by its misses: this settles whether units count raw or compressed bytes.

---

## 6. Risks and what is not verified

| Item                                                                                                                            | Status                                                                                                                                                                                                                                                                                                                    | What to do                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ISR units billed on raw or compressed bytes                                                                                     | **Unverified.** The changelog says compressed; the docs don't say                                                                                                                                                                                                                                                         | Check in Usage after wave 1 (above). Changes D-page numbers only                                                                                                                                   |
| Company pages (wave 3): ISR handler vs dynamic handler + `Vercel-CDN-Cache-Control`                                             | **Open, disputed.** ISR: each daily deploy rewrites every crawled URL, and 200K writes could be the binding limit. Dynamic: every CDN miss is a function run plus a DB read (crawler runs are what paused the site before), CDN entries also reset per deploy, and a DB failure gives a 500 instead of the last good page | Try both on a preview for 2-3 days and compare Usage. Either way keep `companyPage()`'s live fallback for slugs without a row, so listed companies never get a cached 404. Fewer deploys help both |
| Rewrites to `public/_l/p/*.html` on Vercel                                                                                      | Unverified                                                                                                                                                                                                                                                                                                                | Preview: 200, text/html, security headers, HIT; a missing file must give 404, not 200                                                                                                              |
| noindex header on `/_l/p/*` could also hit the rewritten real URL                                                               | Unverified (header matching vs rewrites)                                                                                                                                                                                                                                                                                  | Preview: the real URL must have no `x-robots-tag`                                                                                                                                                  |
| `@jsxImportSource` under Turbopack/Vitest                                                                                       | Unverified                                                                                                                                                                                                                                                                                                                | One-file check; fallback is the `html``` helper                                                                                                                                                    |
| Font parity (opsz axis, size-adjust)                                                                                            | Unverified                                                                                                                                                                                                                                                                                                                | Screenshot diff, CLS 0, PageSpeed 100                                                                                                                                                              |
| Visual parity of the ported CSS                                                                                                 | Not done                                                                                                                                                                                                                                                                                                                  | One screenshot diff per page type before each switch                                                                                                                                               |
| Script sizes (a.js, calc.js, CSS)                                                                                               | **Estimates**, nothing built                                                                                                                                                                                                                                                                                              | Byte-budget test once built                                                                                                                                                                        |
| FAQPage retirement date (May 2026)                                                                                              | Not re-checked. Google already limited FAQ rich results to gov/health sites in 2023, so this site never got them                                                                                                                                                                                                          | Safe to drop either way; the FAQ text stays visible                                                                                                                                                |
| Home: demo images (AVIF/SVG) not built, so their bytes are not counted; file upload handoff needs IndexedDB; proxy stays on `/` | Open                                                                                                                                                                                                                                                                                                                      | Last wave; end-to-end test of the upload flow                                                                                                                                                      |
| Pricing: signed-in plan labels missing from the floor                                                                           | Open                                                                                                                                                                                                                                                                                                                      | Put the strings in the HTML (+0.3-0.5 KB **(est.)**)                                                                                                                                               |
| Resume checker, job match, resume builder moving off the App Router                                                             | Goes against the architecture's "stays" list                                                                                                                                                                                                                                                                              | **Owner's call.** Without the move: checker about 89 KB, builder about 107 KB, job match 35-55 KB **(est.)**                                                                                       |
| Resume checker "Fix in builder" and resume example "Start from this example"                                                    | The file handoff is in memory today and is lost on a full page load; `/studio?example=` does not exist yet                                                                                                                                                                                                                | Build the IndexedDB handoff and `?example=` in the studio. Add `rel=nofollow` on the 250 new links                                                                                                 |
| Analytics beacon                                                                                                                | One `/api/activity` function call per page view, unchanged                                                                                                                                                                                                                                                                | Becomes the main function cost at scale; consider sampling later                                                                                                                                   |
| Losing the React instant page switch                                                                                            | Could change engagement                                                                                                                                                                                                                                                                                                   | Watch bounce rate and pages per session after waves 1 and 3                                                                                                                                        |
| Scaling to 100K+ company pages                                                                                                  | Writes stay low only if output is deterministic (no relative times, stable order) and only changed slugs are refreshed                                                                                                                                                                                                    | Add a test that renders the same row twice and compares bytes                                                                                                                                      |
| In-progress work by the other agent (404 boundary, Otto client reference, language map)                                         | Still useful for the App Router pages                                                                                                                                                                                                                                                                                     | The resume example and resume builder render `<Otto>` directly, so the ClosingCta change does not reach them (about 6 KB less saving than planned); switch them to OttoClient too                  |

**Bottom line:** 99% smaller is not possible without cutting content. **83-94% smaller (raw) is**, with every word, link and SEO tag kept. More than 99% of what remains is content. Static pages go to **0 ISR units**: about 70% of today's reads disappear in wave 1 alone. Start with the salary pages.
