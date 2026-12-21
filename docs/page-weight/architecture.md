# Zero-waste public pages: architecture (Next 16.4.5 on Vercel Hobby), 2026-12-13

> **Since 2026-12-19:** pricing, free tools, the companies hub and the home page are job board pages (`src/app/[lang]/(site)`), not lean pages. Lean pages now use Geist, Newsreader and Geist Mono (`src/lean/fonts`), not Inter. Files are in `public/_l/`. The text below is the original plan; `src/lean/paths.ts` lists what is lean today.

Read-only design. No repo edits, no builds, no live requests (all numbers come from saved pages in pages/).
Floor simulator: arch/floor.py (+ arch/tree.py); floor pages written to arch/floor/*.html.

## 1. Decision in one paragraph

Public pages leave the App Router page pipeline. A small "lean kit" renders each page to plain HTML with a
string JSX runtime (no React, no flight, no hydration), one shared stylesheet with short classes, CSS-mask icons,
image files for drawings, and one tiny deferred script. Two delivery paths, same templates:

- **S (static)**: pages whose content lives in code (salary amounts, salary hub, resume examples, blog, compare, ATS,
  legal, free-tools index, pure-math tools). A build step writes them as files under `public/p/...`;
  `next.config` beforeFiles rewrites map the real URLs onto them. Zero ISR, zero functions, zero proxy runs:
  Fast Data Transfer only.
- **D (data)**: pages built from database rows (companies/[slug], companies hub, startup-jobs hub and facets, report,
  hiring-signals; later pricing and home). An ISR **route handler** (`route.ts`, `dynamic = "force-static"`,
  `revalidate`) returns the same lean HTML. One ISR entry per URL (no .rsc, no segment files), ~3-6 KB gzip.
- **A (stays App Router)**: login, account, dashboard, studio, extension pages and the heavy upload/AI tools
  (resume checker, job match, resume builder, job-post checker, bullet checker). They keep the in-progress shell fixes.

## 2. Facts checked (source, not memory)

| claim                                                                                                  | evidence                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App Router always inlines the flight into the HTML; no switch turns it off                             | next/dist/server/app-render/app-render.js:2314-2480 and 2574/2635 call createNodeInlinedDataStream / createWebInlinedDataStream unconditionally (use-flight-response.js:127)                                                                            |
| react-dom/server cannot run in a route handler or server component                                     | node_modules/react-dom/package.json maps ./server*, ./static* under "react-server" to server.react-server.js; next/dist/compiled/react-dom/server.react-server.js is `throw new Error('react-dom/server is not supported in React Server Components.')` |
| Existing server components cannot be reused as-is in route handlers                                    | src/i18n/server.tsx uses `next/root-params`; next/dist/server/request/root-params.js:31-32 throws "...inside a Route Handler"; docs next-root-params.md:49 says the same                                                                                |
| React.cache works outside RSC render (just no memo)                                                    | compiled/react/cjs/react.react-server.production.js:309-312 (no dispatcher -> calls fn)                                                                                                                                                                 |
| Route handlers can be ISR-cached, with tags                                                            | docs 01-getting-started/15-route-handlers.md:51 (force-static / revalidate); route.md:268-285; app-route module.js:277 collects tags into the cache entry; build/templates/app-route.js:263-270 stores body + status + headers as ONE APP_ROUTE entry   |
| Route handler output has no data route                                                                 | research.md (local .next: dataRoute null for route handlers)                                                                                                                                                                                            |
| A Next <Link> into a non-RSC URL costs a wasted request, then a hard load                              | client/components/router-reducer/fetch-server-response.js:136-140 (`!isFlightResponse` -> doMpaNavigation); build/adapter/build-complete.js:566-571 adds a `<path>.rsc` output for every app route that points at the same function                     |
| Pages Router `unstable_runtimeJS:false` still works                                                    | server/render.js:943, pages/_document.js:436/622; undocumented (no hit in dist/docs) -> fallback only                                                                                                                                                   |
| Static files: no ISR, cached globally for the deployment's life                                        | vercel.com/docs/caching/cdn-cache "Static files are automatically cached on Vercel's global network for the lifetime of the deployment after the first request"                                                                                         |
| ISR billing: 8 KB units, CDN hits free, durable-cache reads billed, unchanged content = no write units | vercel.com/docs/incremental-static-regeneration/limits-and-pricing                                                                                                                                                                                      |
| ISR writes/reads compressed                                                                            | Vercel changelog (research.md A). Docs never say "units = compressed bytes": confirm in Usage                                                                                                                                                           |
| FAQ rich results gone                                                                                  | Google Search Central changelog: "no longer appear in Google Search starting May 7, 2026"; docs removed June 15, 2026                                                                                                                                   |
| Public pages load no browser Sentry today                                                              | src/instrumentation-client.ts:6 (only `isAppPage`)                                                                                                                                                                                                      |
| Analytics needs no React                                                                               | src/lib/analytics/client.ts (9.8 KB src) posts to /api/activity; analytics.tsx only wires usePathname                                                                                                                                                   |
| Head data is a pure function                                                                           | src/components/site/page-metadata.ts:52 `pageMetadata({...}): Metadata`                                                                                                                                                                                 |

## 3. Floor per page (measured on saved live pages)

Floor = content + minimal markup: same text, same links, same head SEO tags (title, description, canonical,
all hreflang, og:*), needed JSON-LD (FAQPage and ItemList dropped), one short class on block elements that have one
today, svg icons -> `<i class=iN>`, decorative aria-hidden blocks over 400 B -> one `<img>`, mobile-menu copy dropped,
one CSS link + one deferred script. Gzip is `gzip -9` (Vercel serves brotli, a bit smaller).
A hand-written template that also removes wrapper divs should land 5-15% under these floors (estimate).

| page                  | today raw | today gz | floor raw | floor gz | saved raw | saved gz | 1% of today raw | visible text | head (SEO tags) | 99% reachable?                      |
| --------------------- | --------: | -------: | --------: | -------: | --------: | -------: | --------------: | -----------: | --------------: | ----------------------------------- |
| company-hub           |   264,876 |   24,184 |    20,695 |    4,506 |     92.2% |    81.4% |           2,648 |        4,298 |           1,639 | no: text alone is 2x the 1% budget  |
| salary-hub            |   254,285 |   25,846 |    33,736 |    4,798 |     86.7% |    81.4% |           2,542 |        5,769 |           1,767 | no: text alone is 2x the 1% budget  |
| home-fr               |   240,055 |   43,920 |    24,287 |    5,944 |     89.9% |    86.5% |           2,400 |        7,229 |           1,611 | no: text alone is 3x the 1% budget  |
| home                  |   234,683 |   42,025 |    22,422 |    5,431 |     90.4% |    87.1% |           2,346 |        5,615 |           1,575 | no: text alone is 2x the 1% budget  |
| startup-jobs-facet    |   230,034 |   25,616 |    32,764 |    5,599 |     85.8% |    78.1% |           2,300 |        8,457 |           1,779 | no: text alone is 4x the 1% budget  |
| startup-jobs-hub      |   206,570 |   24,210 |    28,487 |    5,312 |     86.2% |    78.1% |           2,065 |        7,169 |           1,719 | no: text alone is 3x the 1% budget  |
| pricing               |   178,387 |   28,797 |    21,321 |    5,293 |     88.0% |    81.6% |           1,783 |        8,057 |           1,611 | no: text alone is 5x the 1% budget  |
| report                |   177,121 |   23,613 |    27,258 |    6,251 |     84.6% |    73.5% |           1,771 |        6,698 |           1,194 | no: text alone is 4x the 1% budget  |
| resume-examples-index |   162,180 |   22,554 |    18,795 |    5,216 |     88.4% |    76.9% |           1,621 |        6,773 |           1,677 | no: text alone is 4x the 1% budget  |
| resume-example        |   161,569 |   26,919 |    18,000 |    5,218 |     88.9% |    80.6% |           1,615 |        7,018 |           1,833 | no: text alone is 4x the 1% budget  |
| resume-builder        |   151,543 |   25,274 |    18,838 |    5,534 |     87.6% |    78.1% |           1,515 |        8,550 |           1,685 | no: text alone is 6x the 1% budget  |
| company-page-de       |   137,042 |   19,022 |    20,655 |    4,276 |     84.9% |    77.5% |           1,370 |        5,527 |           1,687 | no: text alone is 4x the 1% budget  |
| company-page          |   135,296 |   18,766 |    19,517 |    4,038 |     85.6% |    78.5% |           1,352 |        4,649 |           1,577 | no: text alone is 3x the 1% budget  |
| resume-checker        |   133,594 |   25,631 |    11,217 |    3,216 |     91.6% |    87.5% |           1,335 |        3,479 |           1,663 | no: text alone is 3x the 1% budget  |
| compare-page          |   127,440 |   19,480 |    16,079 |    4,186 |     87.4% |    78.5% |           1,274 |        5,014 |           1,673 | no: text alone is 4x the 1% budget  |
| blog-article          |   127,271 |   24,139 |    20,798 |    6,337 |     83.7% |    73.7% |           1,272 |        9,218 |           1,517 | no: text alone is 7x the 1% budget  |
| ats-page              |   116,017 |   18,820 |    16,658 |    4,200 |     85.6% |    77.7% |           1,160 |        4,449 |           1,663 | no: text alone is 4x the 1% budget  |
| blog-index            |   111,212 |   18,703 |    13,222 |    4,225 |     88.1% |    77.4% |           1,112 |        5,677 |           1,246 | no: text alone is 5x the 1% budget  |
| free-tools            |   111,024 |   18,507 |    14,267 |    4,134 |     87.1% |    77.7% |           1,110 |        4,594 |           1,643 | no: text alone is 4x the 1% budget  |
| job-match             |   110,055 |   20,416 |    11,342 |    3,309 |     89.7% |    83.8% |           1,100 |        3,225 |           1,647 | no: text alone is 3x the 1% budget  |
| hiring-signals        |   105,076 |   17,478 |    15,340 |    4,172 |     85.4% |    76.1% |           1,050 |        5,359 |           1,719 | no: text alone is 5x the 1% budget  |
| salary-amount-es      |   103,679 |   17,812 |    11,644 |    2,956 |     88.8% |    83.4% |           1,036 |        2,472 |           1,913 | no: text alone is 2x the 1% budget  |
| salary-amount         |   102,935 |   16,637 |    11,115 |    2,782 |     89.2% |    83.3% |           1,029 |        2,044 |           1,867 | no: text alone is 2x the 1% budget  |
| legal                 |   101,081 |   19,852 |    18,515 |    5,863 |     81.7% |    70.5% |           1,010 |       10,418 |           1,619 | no: text alone is 10x the 1% budget |
| notice-tool           |    90,682 |   14,238 |     9,470 |    2,742 |     89.6% |    80.7% |             906 |        2,141 |           1,757 | no: text alone is 2x the 1% budget  |

**99% of today's raw size is not reachable on any page without cutting real content.** 1% of today is 0.9-2.6 KB;
the SEO head alone (title, description, canonical, 6 hreflang, og) is 1.2-1.9 KB and visible text alone is
2-10x the 1% budget. Floors save **82-92% raw** and **70-88% gzip**. What is left is content.

Meaningful "99%+ optimized" target instead: **waste under 1% of the shipped page** (shipped bytes within 1% of the
floor) on every lean page, enforced by a byte-budget test per page type.

Units per HTML read (8 KB): today 12-33 raw / 3-6 gzip. After: S pages 0 (static files). D pages: company 3 raw / 1 gzip,
startup-jobs facet 5 raw / 1 gzip, hubs 3-5 raw / 1 gzip. Writes per regeneration: today HTML + .rsc + segments
(~4x the flight, est. ~375 KB for a company page = ~46 units raw); after: one entry, 3 units raw / 1 gzip.

## 4. The pieces

### 4.1 Renderer: string JSX runtime (works in route handlers AND in the build script)

- New `src/lean/jsx-runtime.ts` (+ `jsx-dev-runtime.ts`): `jsx/jsxs/Fragment` return an escaped string wrapper;
  `raw()` for trusted HTML (JSON-LD, sprite). Void tags, boolean attrs, `class` (not className), no hooks,
  async components allowed (the page function awaits data first, templates stay sync).
- Each lean template file starts with `/** @jsxImportSource @/lean */` (TS + SWC honor the pragma; verify once in a
  branch build). Fallback with no compiler dependence: a tagged template `html\`...\`` helper.
- Templates take `locale` and data as arguments. They call `loadMessages(locale, ns)` and the pure helpers
  (`amountMeta`, `payIn`, `pageMetadata`, `localizedPath`, `publishedLocales`) directly, never `getLocale()`,
  `next/root-params`, `next/link`, `next/image` or client components.
- Rejected: custom walker over React elements (client refs cannot render, root-params throws); importing
  react-dom/server through serverExternalPackages (hack, two React copies); Pages Router `unstable_runtimeJS:false`
  (undocumented, writes an extra .json data entry per ISR page, sync components only).

### 4.2 Head

- `src/lean/head.tsx`: `headTags(meta: Metadata, jsonLd)` prints title, description, canonical, every
  `alternates.languages` hreflang incl. x-default, og:title/description/url/site_name/locale/image/type,
  twitter:card, robots (noindex for 0-job companies stays), article:* for blog, icon, theme-color.
  Input is the SAME `pageMetadata()` object the App Router uses, so tags cannot drift.
- Dropped (no search value): twitter:title/description/image/image:alt (X reads og:*), og:locale:alternate,
  og:image:width/height/alt, application-name, color-scheme, data-dpl-id, preload hints, Next script tags.
- JSON-LD kept: BreadcrumbList, Organization, WebSite, SoftwareApplication/WebApplication (+offers), Article/BlogPosting.
  Dropped: FAQPage (retired), ItemList of jobs (no rich result; 5 KB per company page).

### 4.3 CSS: one small shared stylesheet

- Source `src/lean/site.css`: `@reference` the existing theme tokens (globals.css / site-v2.css), then short
  semantic classes built with `@apply` from the same utilities used today (so the look matches), element selectors
  under a page class for prose and tables (`.pg h2`, `.pg td`), one class per block, none on inline elements.
- Built by `scripts/site-build/lean-build.ts` with @tailwindcss/node `compile()` + lightningcss minify (both already in
  node_modules) -> `public/l/s.<contenthash>.css`. Est. 6-12 KB raw / 2-3.5 KB gzip for all lean pages together.
- Fonts: @font-face in the same file pointing to `public/l/inter.<hash>.woff2` (copy of src/app/fonts/inter-latin.woff2;
  check it carries the opsz axis next/font uses) and a Geist Mono latin woff2; copy next/font's size-adjust fallback
  faces ("Inter Fallback") so there is no layout shift. One `<link rel=preload as=font>` for Inter only.
- `next.config.ts` headers: `/l/:file*` -> `Cache-Control: public, max-age=31536000, immutable` (hashed names).
- External file, not inline: inline CSS would add its bytes to every ISR read; one cached file costs one request
  per visitor.

### 4.4 Drawings and icons

- UI icons (lucide strokes, chevrons, check): CSS mask classes in site.css (`.i-check{-webkit-mask:url(data:...)}`),
  markup `<i class="i i-check"></i>` (~25 B instead of ~126-400 B of inline svg, twice).
- Multi-colour glyphs (brand logos on home, MCP glyphs): one sprite `public/l/b.<hash>.svg`, `<svg><use href=...#x>`.
- Otto mascot poses and big decorative demos: static files `public/l/otto-<pose>.<hash>.svg` / AVIF, `<img alt=""
width height loading=lazy>` (site is light-only: `color-scheme: only light`; colours come from palette.ts, so a
  static file looks the same; any pose animation moves into the SVG's own <style>).
- Logo: `/brand/otto-sensei-mark.svg` (1,384 B, exists) or a 56 px PNG, plain `<img width=28 height=28>`;
  no /_next/image srcset with dpl ids.

### 4.5 Interactive bits: one deferred script, plus per-tool scripts

Built by `scripts/site-build/lean-build.ts` with Bun.build (minify) -> `public/l/a.<hash>.js` (est. 3-5 KB raw, 1.5-2 KB gzip).

| bit                                                                   | lean version                                                                                                                               | JS          |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| mobile menu                                                           | one nav (no hidden copy); button toggles a class on the header                                                                             | ~150 B      |
| language picker                                                       | `<details><summary>` with this page's own hreflang links only                                                                              | 0           |
| language hint banner                                                  | reads `<link rel=alternate hreflang>` already in the head + navigator.language; 4 hint sentences in the script                             | ~500 B      |
| Sign in vs Dashboard                                                  | both labels server-rendered; script checks the `otto_si` hint cookie (session-hint.ts) and swaps                                           | ~150 B      |
| analytics                                                             | bundle src/lib/analytics/client.ts as is; route template from `<body data-r=...>`; web-vitals lazy chunk as today                          | ~2-3 KB     |
| promo `?code=`                                                        | proxy `has: code` matcher entry kept for lean paths (as companies today)                                                                   | 0           |
| referral tracker / toast                                              | load words only when a referral cookie exists (dynamic import)                                                                             | lazy        |
| SmoothScroll                                                          | CSS `scroll-behavior:smooth`                                                                                                               | 0           |
| salary calculator                                                     | `public/l/calc.<hash>.js` from src/features/salaries/lib/convert.ts; result block empty until JS (the SSR table already shows the numbers) | ~1.5-2.5 KB |
| company hub table filter, startup-jobs filters                        | filter rows already in the DOM                                                                                                             | ~0.5 KB     |
| CTAs to /studio, /login, Chrome store                                 | plain links                                                                                                                                | 0           |
| copy buttons, waitlist form, pricing checkout, home upload, hero tabs | per-page small modules, loaded only on the pages that have them (wave 9)                                                                   | per page    |

Browser Sentry: not loaded on public pages today (instrumentation-client.ts), so nothing changes.

### 4.6 Routing and serving

- S pages: build step renders every published (locale x item) to `public/p/<locale>/<route>/<slug>.html`
  (gitignored, generated before `next build`: package.json `"build": "bun scripts/site-build/lean-build.ts && next build"`).
  next.config beforeFiles rewrites, e.g. `/salary-to-hourly-calculator/:amount(\\d+-a-year)` ->
  `/p/en/salary/:amount.html` and `/:lang(es|pt-br|fr|de)/salary-to-hourly-calculator/:amount(...)` ->
  `/p/:lang/salary/:amount.html`; `/en/...` -> unprefixed 308 with `missing: code` (as PROXY_FREE_PATHS does).
  A missing file falls through to the global not-found (404). Direct hits on `/p/*` get `X-Robots-Tag: noindex`
  via headers() (matched on the incoming path) and the canonical points at the real URL anyway.
- proxy.ts matcher: exclude the lean static paths (same pattern as companies|startup-jobs) AND the `l/` and `p/`
  asset prefixes (today's matcher skips svg/png/woff2 but not .css/.js/.html, so the proxy would run on them).
- D pages: `src/app/[lang]/(marketing)/companies/[slug]/route.ts` replaces page.tsx (route.ts and page.tsx cannot
  share a segment): `export const dynamic = "force-static"; export const revalidate = 259200;`
  `generateStaticParams()` returns [] (render on first visit); GET reads the public_company_pages row,
  returns `new Response(html, {headers: {"content-type": "text/html; charset=utf-8"}})`, 404 HTML with status 404 for
  unknown slugs. Data loads keep their `unstable_cache` tags, so `dropJobsCache()` / revalidateTag keep working.
- Links INTO lean pages from App Router pages and shared nav/footer: plain `<a>` (a `PlainLink` / IntentLink
  `lean` flag with no prefetch), never next/link: an RSC fetch of a static file wastes a download, and of a route
  handler hits the `.rsc` alias of the function.

## 5. Caching and billing after the move

|                             | S pages (static)                  | D pages (ISR route handler)                                               |
| --------------------------- | --------------------------------- | ------------------------------------------------------------------------- |
| storage                     | deployment static files           | one APP_ROUTE ISR entry per URL (HTML only)                               |
| CDN                         | global, for the deployment's life | regional, best-effort; HIT is free                                        |
| ISR read units per CDN miss | 0                                 | 1 if compressed (all floors < 8 KB gzip), 2-5 if raw                      |
| ISR write units per change  | 0 (a deploy)                      | 1 compressed / 3-5 raw; unchanged output = 0                              |
| functions / CPU             | 0                                 | one string render per regeneration (ms, est.), no RSC + SSR double render |
| proxy                       | 0                                 | 0 (companies, startup-jobs already proxy-free)                            |
| Fast Origin Transfer        | 0 (Fast Data Transfer only)       | only on CDN miss, ~4-6 KB                                                 |

S removes the salary pages' ISR reads entirely; D cuts the
rest by ~85-95% per read (estimate from the floors). To keep writes low at 100K+ company pages: deterministic output
(no "updated N hours ago", no random order), revalidatePath only for slugs whose row changed (the runner knows),
revalidate of 3-7 days.

## 6. What stays the same

- URLs, i18n paths, `/en/...` redirects, x-default, hreflang sets (from publishedLocales).
- Titles, descriptions, canonical, og image, robots noindex rules, needed JSON-LD (same pageMetadata input).
- sitemap.ts and sitemaps/*.xml (built from route lists, not page files), robots.ts, llms.txt, rss.xml.
- Analytics events (same client.ts and /api/activity), web vitals sampling, Sentry server (onRequestError covers
  route handlers; app-route template calls routeModule.onRequestError), no browser Sentry on public pages (as today).
- proxy for the app; next.config redirects/rewrites (lean entries added); security headers (headers() /:path* also
  apply to static files).
- The logged-in app, studio, extension, APIs: untouched.

## 7. Costs

- Client navigation: into and out of lean pages is a full page load (~3-6 KB gzip HTML + cached CSS/JS). No React
  prefetch. Links into lean pages must be plain <a>.
- Second rendering path: header, footer, language picker exist as React (app) and lean templates until all public
  pages move. Both must read the same data modules (nav links, footer columns, messages) to avoid drift.
- Dev effort (estimate): lean kit + build script + tests 2-3 days; salary 1 day; companies 1-2 days; each further
  page type 0.5-1 day; home and pricing 2-3 days.
- Tests to add: head parity (lean head vs the tags in a saved App Router page), golden HTML per page type, byte budget
  per page type, JSON-LD validity, internal link check over generated files, 404 status for unknown slugs and
  unpublished locales, a11y basics (skip link, landmarks, labels). Existing page.test.tsx files for moved routes are
  rewritten against templates.
- Dev loop: `next dev` serves public/p only after `bun scripts/site-build/lean-build.ts`; add a `lean:watch` script.
- Build: +1 step (seconds, estimate), minus 1,350+ App Router prerenders for salary alone (faster next build).

## 8. Migration order (one page type at a time; measure after each on a preview deploy)

0. Lean kit: jsx-runtime, head, shell (header/footer/picker), site.css, icons, a.js, lean-build.ts, rewrites,
   proxy matcher, PlainLink, tests. Quick wins that also help App Router pages now: drop FAQPage + ItemList JSON-LD,
   drop twitter dupes, static logo img.
1. Salary amount pages (1,350, S): delete [amount]/page.tsx; salary hub links become <a>.
2. Salary hub (5, S).
3. Company pages /companies/[slug] (~24,300, D route handler).
4. Resume examples (250) + index (S).
5. Blog articles (20) + index (S; rss.xml unchanged).
6. Compare (70) + ATS (65) + their hubs (S).
7. Startup-jobs hub + facets (266), companies hub, startup-hiring-report, hiring-signals (D, shared job-row template).
8. Legal pages, free-tools index, pure-math tools (notice period, two-weeks-notice letter, resignation letter) (S + small scripts).
9. Pricing, then home (D, revalidate 1 day; conversion islands as small modules). Optional: keep home on App Router
   with plan-home.md steps A-F if the rewrite risk is not wanted.
   Stays App Router: login, account, dashboard, studio, extension, resume checker, job match, resume builder,
   job-post checker, bullet checker, AI-sounding checker (apply shell fixes only).

## 9. Open risks (verify on a preview deploy before step 1 ships)

- ISR units billed on compressed or raw bytes: check Usage > ISR per route after step 3.
- `@jsxImportSource` pragma under Turbopack (one-file test); fallback tagged templates.
- beforeFiles rewrite to `public/p/*.html` on Vercel: status 200, content-type text/html, security headers,
  x-vercel-cache HIT, missing file -> 404 not 200.
- Route handler with `force-static` + empty generateStaticParams: first visit renders and caches (x-vercel-cache),
  revalidateTag/revalidatePath reach it, 404 for unknown slug is cached for the revalidate window (as today).
- Promo `?code=` path through proxy then rewrite to a static file.
- Font parity: inter-latin.woff2 must match next/font's Inter (opsz axis) or headings shift.
- Visual parity: screenshot diff per page type (one browser, 0.5 scale) before each switch.
- Analytics sends one /api/activity function call per page view: unchanged, but it becomes the main function cost
  on lean pages at scale.
- Two code paths for header/footer until wave 9.

## 10. How the floor was measured

arch/floor.py on pages/*.html: strip every script except JSON-LD (drop FAQPage, ItemList), styles, templates,
`hidden` subtrees (the mobile-menu copy); keep head SEO tags listed in 4.2; keep attributes needed for links, forms,
images, a11y and referenced ids; replace class lists with one 2-letter class on non-inline elements; svg -> `<i>`;
aria-hidden blocks > 400 B -> one `<img>`; decode /_next/image to the source file; collapse whitespace; unquote safe
attribute values; add one CSS link and one deferred script. Text, links and order are unchanged.
