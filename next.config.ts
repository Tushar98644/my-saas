import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { DAY_PAGES, dayFolder, DEPLOY_FILES } from "./src/lean/app/day-pages";
import { keptHeaders, PRINTED_LIST, type PrintedPage } from "./src/lean/app/kept";
import { LEAN_ASSET_MANIFEST } from "./src/lean/assets";
import {
  KIND_SUBJECTS,
  REMOTE_PREFIX,
  ROLE_SUBJECTS,
} from "./src/features/jobs/lib/lists/subjects";
import {
  GUIDE_ROUTES,
  GUIDE_SLUG,
  LEAN_ASSET_DIR,
  LIVE_SCRIPT,
  LEAN_LANGS,
  LEAN_PAGE_DIR,
  LIST_ROUTES,
  SALARY_AMOUNT_ROUTE,
  SALARY_AMOUNT_SLUG,
  TOOL_PAGES,
} from "./src/lean/paths";
import { picturesUrl } from "./src/lib/assets/pictures-version";
import { staticFilesUrl } from "./src/lib/assets/static-files-url";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // Voice typing needs the microphone and the Jobs map the location, on our own pages only; embeds get neither.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=(self), payment=()",
  },
];

const REMOVED_APP_PAGES = [
  "/dashboard/career-log",
  "/dashboard/interview",
  "/dashboard/letters",
  "/dashboard/portfolio",
  "/dashboard/formats",
  "/dashboard/applications/:id/prep",
];
const REMOVED_PUBLIC_PAGES = [
  "/interview-prep",
  "/github-portfolio",
  "/portfolio-website-builder",
  "/cover-letter-generator",
];
const LANGS = "es|pt-br|fr|de";

// Old links to removed features land on the dashboard or the home page instead of a 404.
function removedPageRedirects() {
  const app = REMOVED_APP_PAGES.flatMap((path) =>
    [path, `${path}/:rest*`].flatMap((source) => [
      { source, destination: "/dashboard", permanent: false },
      { source: `/:lang(en|${LANGS})${source}`, destination: "/dashboard", permanent: false },
    ]),
  );
  const marketing = REMOVED_PUBLIC_PAGES.flatMap((source) => [
    { source, destination: "/", permanent: false },
    { source: `/en${source}`, destination: "/", permanent: false },
    { source: `/:lang(${LANGS})${source}`, destination: "/:lang", permanent: false },
  ]);
  const portfolios = [{ source: "/p/:slug*", destination: "/", permanent: false }];
  return [...app, ...marketing, ...portfolios];
}

// Mostly read by crawlers, so src/proxy.ts skips them (each run there is billed CPU) and the rules below
// do its work on the CDN: English is served at the unprefixed address from /en, and /en/* moves there for good (308).
// A promo link (?code=) still goes through the proxy, which keeps the code in a cookie, so these rules skip it.
// The bare page gets its own rule: Vercel turns an empty :path* into a trailing slash (/en/companies -> /companies/),
// a second redirect, and a rewrite to /en/companies/ can miss the prebuilt page.
const PROXY_FREE_PATHS = [
  "/companies",
  "/startup-jobs",
  // The job board's pages (src/app/[lang]/(site)), the same file for everyone: the browser asks who is signed in.
  "/map",
  "/salaries",
  "/chrome-extension",
  "/free-tools",
  "/pricing",
]
  .flatMap((page) => [page, `${page}/:path+`])
  // The tool, about and legal pages: one prebuilt page each, with nothing below them.
  .concat(TOOL_PAGES.map((page) => `/${page}`));
// The studio, /account and /login: the same English file for everyone, unless src/proxy.ts runs first and picks another
// language or heading. It keeps their /en/… addresses too: those set the app's language on the way.
// One file for every application (src/app/[lang]/dashboard/applications/one): the browser reads which from the address.
const APPLICATION_VIEW = "/dashboard/applications/:id";
const APP_REWRITES = [
  { source: APPLICATION_VIEW, destination: "/en/dashboard/applications/one" },
  {
    source: `/:lang(${LANGS})${APPLICATION_VIEW}`,
    destination: "/:lang/dashboard/applications/one",
  },
  ...["/dashboard", "/studio", "/account", "/login"]
    .flatMap((page) => [page, `${page}/:path+`])
    .map((path) => ({ source: path, destination: `/en${path}` })),
];
// The home page has no name to move, so it has rules of its own. /company/<slug> is one static page for every company
// (src/app/[lang]/(site)/company): the browser reads which one from the address.
const COMPANY_VIEW = "/company/:slug([a-z0-9-]+)";
const BOARD_REWRITES = [
  { source: "/", destination: "/en" },
  { source: COMPANY_VIEW, destination: "/en/company" },
  { source: `/:lang(${LANGS})${COMPANY_VIEW}`, destination: "/:lang/company" },
];
const PROMO_LINK = [{ type: "query" as const, key: "code" }];

// COMPANY_PAGES_URL (docs/job-files.md "Finished company pages"): the public folder with every company page as a
// finished file, e.g. https://data.ottosensei.com/pages. The CDN then passes a page through from there and no function
// runs. Unset, the route handler prints them. The files a page links to are looked up there too when this deployment
// no longer has them, since pages outlive a deploy.
const COMPANY_PAGES_URL = process.env.COMPANY_PAGES_URL?.trim().replace(/\/+$/, "");
const COMPANY_SLUG = "/companies/:slug([a-z0-9-]+)";
const COMPANY_FILE_REWRITES = COMPANY_PAGES_URL
  ? [
      { source: COMPANY_SLUG, destination: `${COMPANY_PAGES_URL}/company/en/:slug.html` },
      {
        source: `/:lang(${LEAN_LANGS})${COMPANY_SLUG}`,
        destination: `${COMPANY_PAGES_URL}/company/:lang/:slug.html`,
      },
    ]
  : [];
// The job list pages (docs/job-files.md "Job list pages"), finished files in the same folder. Only their own subjects:
// any other old /jobs address still goes to the startup jobs.
const LIST_SUBJECTS = `(?:${REMOTE_PREFIX})?(?:${[...KIND_SUBJECTS, ...ROLE_SUBJECTS].map(({ slug }) => slug).join("|")})`;
const JOB_LIST_REWRITES = COMPANY_PAGES_URL
  ? [
      { source: "/jobs", destination: `${COMPANY_PAGES_URL}/jobs/index.html` },
      {
        source: `/jobs/:subject(${LIST_SUBJECTS})`,
        destination: `${COMPANY_PAGES_URL}/jobs/:subject.html`,
      },
      {
        source: `/jobs/:subject(${LIST_SUBJECTS})/:place([a-z0-9-]+)`,
        destination: `${COMPANY_PAGES_URL}/jobs/:subject/:place.html`,
      },
      { source: "/sitemaps/jobs.xml", destination: `${COMPANY_PAGES_URL}/jobs/sitemap.xml` },
    ]
  : [];
const COMPANY_ASSET_REWRITES = COMPANY_PAGES_URL
  ? [{ source: `/${LEAN_ASSET_DIR}/:file`, destination: `${COMPANY_PAGES_URL}/assets/:file` }]
  : [];

// An address that is no page, file or live language ("/wp-login.php", "/xx/pricing") would fill [lang]: a function run
// and a new ISR entry for each one a bot tries. After the files are checked, all of them go to one address nothing
// answers, which is the static 404 (src/app/global-not-found.tsx). Only [lang], api and md have dynamic routes.
const UNKNOWN_REWRITES = [
  // A language's own home goes by two more names, as Vercel calls its navigation files ("/es.rsc", "/es.segments/…").
  {
    source: `/:unknown((?!(?:en|${LANGS}|api|md)(?:/|$|\\.rsc$|\\.segments/)|_(?:next|vercel|l)/).+)`,
    destination: "/en/not-found",
  },
];

// The light pages that need no data, printed as files by the same script (docs/light-pages.md); none in `next dev`, where
// src/app/[lang]/[page]/route.ts prints them.
const PRINTED_PAGES: PrintedPage[] = existsSync(PRINTED_LIST)
  ? (JSON.parse(readFileSync(PRINTED_LIST, "utf8")) as PrintedPage[])
  : [];

// Lean pages (docs/page-weight/architecture.md): prebuilt HTML in public/_l/p, written by scripts/site-build/lean-build.ts
// before the build. The rewrites keep their addresses; src/proxy.ts never runs for them (a ?code= is kept by
// their own script), so /en/… moves to the unprefixed address here. The salary hub is salary.html beside its
// amounts' folder; an amount, or a language, with no file is the 404.
const SALARY_AMOUNT = `${SALARY_AMOUNT_ROUTE}/:amount(${SALARY_AMOUNT_SLUG})`;
const LEAN_REWRITES = [
  { source: SALARY_AMOUNT_ROUTE, destination: `/${LEAN_PAGE_DIR}/en/salary.html` },
  {
    source: `/:lang(${LEAN_LANGS})${SALARY_AMOUNT_ROUTE}`,
    destination: `/${LEAN_PAGE_DIR}/:lang/salary.html`,
  },
  { source: SALARY_AMOUNT, destination: `/${LEAN_PAGE_DIR}/en/salary/:amount.html` },
  {
    source: `/:lang(${LEAN_LANGS})${SALARY_AMOUNT}`,
    destination: `/${LEAN_PAGE_DIR}/:lang/salary/:amount.html`,
  },
];
const LEAN_REDIRECTS = [
  { source: `/en${SALARY_AMOUNT_ROUTE}`, destination: SALARY_AMOUNT_ROUTE, permanent: true },
  { source: `/en${SALARY_AMOUNT}`, destination: `${SALARY_AMOUNT_ROUTE}/:amount`, permanent: true },
];

// The lean job list pages the proxy still ran on (src/lean/paths.ts LIST_ROUTES: the report, with its CSV, and
// hiring signals; companies and startup jobs are PROXY_FREE_PATHS already) skip it the same way: English is served
// from /en, and /en/… moves to the unprefixed address for good, query and all (their own script keeps a ?code=).
const LEAN_LIST_PATHS = LIST_ROUTES.filter((route) => !PROXY_FREE_PATHS.includes(route)).flatMap(
  (route) => [route, `${route}/:path+`],
);
const LEAN_LIST_REWRITES = LEAN_LIST_PATHS.map((path) => ({
  source: path,
  destination: `/en${path}`,
}));
const LEAN_LIST_REDIRECTS = LEAN_LIST_PATHS.map((path) => ({
  source: `/en${path}`,
  destination: path,
  permanent: true,
}));

// The lean guide pages (src/lean/paths.ts GUIDE_ROUTES: resume examples, blog, comparisons, ATS guides), files like
// the salary pages': each hub is <hub>.html beside the folder of its pages, and /en/… moves to the unprefixed
// address for good. A page, or a language, with no file is the 404; the blog's feed (rss.xml) is no slug.
const GUIDE_PAGE = `/:slug(${GUIDE_SLUG})`;
const LEAN_GUIDE_REWRITES = GUIDE_ROUTES.flatMap((route) => [
  { source: route, destination: `/${LEAN_PAGE_DIR}/en${route}.html` },
  { source: `/:lang(${LEAN_LANGS})${route}`, destination: `/${LEAN_PAGE_DIR}/:lang${route}.html` },
  { source: `${route}${GUIDE_PAGE}`, destination: `/${LEAN_PAGE_DIR}/en${route}/:slug.html` },
  {
    source: `/:lang(${LEAN_LANGS})${route}${GUIDE_PAGE}`,
    destination: `/${LEAN_PAGE_DIR}/:lang${route}/:slug.html`,
  },
]);
const LEAN_GUIDE_REDIRECTS = GUIDE_ROUTES.flatMap((route) => [
  { source: `/en${route}`, destination: route, permanent: true },
  { source: `/en${route}${GUIDE_PAGE}`, destination: `${route}/:slug`, permanent: true },
]);

// Each page's plain markdown copy (src/app/md/[...path]/route.ts): /pricing.md, /blog/<slug>.md, /index.md for the
// home page. Up to three segments, as deep as English pages go; a slug never has a dot, so no other rewrite matches.
const MD_SEGMENT = "[a-z0-9-]+";
const MARKDOWN_REWRITES = [
  { source: `/:a(${MD_SEGMENT})\\.md`, destination: "/md/:a" },
  { source: `/:a(${MD_SEGMENT})/:b(${MD_SEGMENT})\\.md`, destination: "/md/:a/:b" },
  {
    source: `/:a(${MD_SEGMENT})/:b(${MD_SEGMENT})/:c(${MD_SEGMENT})\\.md`,
    destination: "/md/:a/:b/:c",
  },
];

// E2E's own output folder (e2e/server.ts); its tsconfig only extends ours, so next dev leaves tsconfig.json alone.
const distDir = process.env.OTTO_NEXT_DIST_DIR?.trim() || undefined;

// The lean assets' hashed names, written by scripts/site-build/lean-build.ts before the build, for the lean pages printed at
// request time (company pages: src/lean/assets.ts builtAssets). Empty when the lean build hasn't run.
function leanAssetNames(): string {
  try {
    return readFileSync(path.join(process.cwd(), "public", LEAN_ASSET_MANIFEST), "utf8");
  } catch {
    return "";
  }
}

const STATIC_FILES_URL = staticFilesUrl(process.env);

// The board's own pages and the long lists for search engines, finished files in the public bucket (docs/light-pages.md
// "The day's pages"): the CDN passes them through from there, so no saved page is read and no function runs.
const DAY_FOLDER = dayFolder(process.env);
const DAY_REWRITES = DAY_FOLDER
  ? [...DAY_PAGES, ...DEPLOY_FILES].map(({ address, file }) => ({
      source: address,
      destination: `${STATIC_FILES_URL}/${DAY_FOLDER}${file}`,
    }))
  : [];

const nextConfig: NextConfig = {
  distDir,
  env: {
    LEAN_ASSETS: leanAssetNames(),
    DAY_FOLDER: DAY_FOLDER ?? "",
    PICTURES_URL: picturesUrl(process.env, path.join(process.cwd(), "public")),
  },
  ...(distDir ? { typescript: { tsconfigPath: "tsconfig.e2e.json" } } : {}),
  // Bundling breaks these: they read their own files (WASM, data) or sockets at runtime.
  serverExternalPackages: ["postgres", "@electric-sql/pglite", "mammoth", "unpdf"],
  // public/ is served by the CDN: no function reads it but the resume PDF route, for its fonts.
  outputFileTracingExcludes: {
    "*": ["node_modules/@electric-sql/pglite/**", "public/{_l,board,brand,formats}/**"],
  },
  // The resume PDF route draws with the same font files the browser loads from /fonts/pdf. The company pages, the
  // A to Z and hiring-system lists and the company alerts read the company page files the build copies from the
  // database (scripts/site-build/company-pages-files.ts); keys match anywhere in the route ("/[lang]/companies/[slug]").
  outputFileTracingIncludes: {
    "/api/extension/resume-file": ["./public/fonts/pdf/**/*"],
    "/companies/": ["./generated/company-pages/**/*"],
    "/company-alerts": ["./generated/company-pages/**/*"],
  },
  // react-pdf code that never runs in the browser (about 116 KB gzip); see src/features/resume/lib/pdf/shims.
  turbopack: {
    resolveAlias: {
      "@react-pdf/reconciler": { browser: "./src/features/resume/lib/pdf/shims/reconciler.ts" },
      "@react-pdf/hyphenate/en-us": {
        browser: "./src/features/resume/lib/pdf/shims/hyphenate-en-us.ts",
      },
      "brotli/decompress.js": {
        browser: "./src/features/resume/lib/pdf/shims/brotli-decompress.ts",
      },
    },
  },
  poweredByHeader: false,
  // No page needs Next's picture resizer, and left on it makes a new picture of any address a bot invents.
  images: { unoptimized: true },
  // Scripts, styles, fonts and pictures come from the public bucket's CDN (docs/static-files.md). Asked for as another site's
  // files (crossOrigin), so they share the connection of the board's data and their errors reach Sentry in full.
  ...(STATIC_FILES_URL ? { assetPrefix: STATIC_FILES_URL, crossOrigin: "anonymous" } : {}),
  // Tabs open across a deploy reload once instead of requesting code that no longer exists.
  deploymentId: process.env.VERCEL_DEPLOYMENT_ID?.trim() || undefined,
  // With the root layout under [lang], unmatched URLs get src/app/global-not-found.tsx, a static page.
  experimental: {
    staleTimes: { dynamic: 30, static: 3600 },
    globalNotFound: true,
    // Each script is a request Vercel counts, so a page's come in a few larger files, not in up to 40 small ones: the studio's
    // first visit went from 28 requests to 14, as many bytes (December 2026). Sizes are
    // of code before it is packed, about five times what a browser gets.
    turbopackChunking: {
      maxChunkCountPerGroup: 1,
      minChunkSize: 3_000_000,
      maxMergeChunkSize: 20_000_000,
      requestCost: 20_000_000,
    },
  },
  async headers() {
    // Kept a week without asking again, so a changed file in these folders needs a new name (formats: a new ?v=).
    const assetCache = [
      { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
    ];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/board/:file*", headers: assetCache },
      { source: "/brand/:file*", headers: assetCache },
      { source: "/formats/:file*", headers: assetCache },
      { source: "/fonts/:file*", headers: assetCache },
      { source: "/:icon(icon.svg|favicon.ico|apple-icon)", headers: assetCache },
      // Asked for more than any page: a crawler may go by the same answer for a day.
      {
        source: "/robots.txt",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      // Lean assets carry their content hash in their names.
      {
        source: `/${LEAN_ASSET_DIR}/:file*`,
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // All but this one, whose name never changes (the last match wins).
      {
        source: LIVE_SCRIPT,
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" },
        ],
      },
      ...PRINTED_PAGES.flatMap(({ address }) =>
        Object.entries(keptHeaders(address, process.env)).map(([key, value]) => ({
          source: address,
          headers: [{ key, value }],
        })),
      ),
      // The files behind the lean pages' addresses, if asked for by their own path (headers match the requested
      // path, before rewrites, so the real addresses don't get this).
      {
        source: `/${LEAN_PAGE_DIR}/:path*`,
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
  async redirects() {
    return [
      // The resume format pictures under the names Google's picture search knows.
      {
        source: "/formats/:file([\\w-]+).webp",
        destination: "/formats/:file.avif",
        permanent: true,
      },
      // The old public jobs pages became the startup jobs hub.
      ...(COMPANY_PAGES_URL
        ? [
            {
              source: `/jobs/:path((?!${LIST_SUBJECTS}(?:/|$)).+)`,
              destination: "/startup-jobs",
              permanent: true,
            },
            { source: "/en/jobs/:path*", destination: "/jobs/:path*", permanent: true },
          ]
        : [
            { source: "/jobs", destination: "/startup-jobs", permanent: true },
            { source: "/jobs/:path*", destination: "/startup-jobs", permanent: true },
            { source: "/en/jobs/:path*", destination: "/startup-jobs", permanent: true },
          ]),
      {
        source: "/:lang(es|pt-br|fr|de)/jobs/:path*",
        destination: "/:lang/startup-jobs",
        permanent: true,
      },
      // The fresher example became the new grad example; /en goes straight to the unprefixed page.
      {
        source: "/resume-examples/fresher",
        destination: "/resume-examples/new-grad",
        permanent: true,
      },
      {
        source: "/en/resume-examples/fresher",
        destination: "/resume-examples/new-grad",
        permanent: true,
      },
      {
        source: "/:lang(es|pt-br|fr|de)/resume-examples/fresher",
        destination: "/:lang/resume-examples/new-grad",
        permanent: true,
      },
      // The map of startup jobs became the map of every job.
      { source: "/startup-jobs/map", destination: "/map", permanent: true },
      { source: "/en/startup-jobs/map", destination: "/map", permanent: true },
      {
        source: `/:lang(${LANGS})/startup-jobs/map`,
        destination: "/:lang/map",
        permanent: true,
      },
      { source: "/en", destination: "/", permanent: true, missing: PROMO_LINK },
      { source: `/en${COMPANY_VIEW}`, destination: "/company/:slug", permanent: true },
      ...PROXY_FREE_PATHS.map((path) => ({
        source: `/en${path}`,
        destination: path,
        permanent: true,
        missing: PROMO_LINK,
      })),
      ...LEAN_REDIRECTS,
      ...LEAN_LIST_REDIRECTS,
      ...LEAN_GUIDE_REDIRECTS,
      ...removedPageRedirects(),
      // Reminder emails already sent link to /reminder, which is gone: they open the applications board, query kept.
      { source: "/reminder", destination: "/dashboard/applications", permanent: true },
      {
        source: `/:lang(en|${LANGS})/reminder`,
        destination: "/dashboard/applications",
        permanent: true,
      },
    ];
  },
  // Before the filesystem, where [lang] would otherwise take "companies" for a language.
  async rewrites() {
    return {
      beforeFiles: [
        ...DAY_REWRITES,
        ...MARKDOWN_REWRITES,
        ...LEAN_REWRITES,
        ...PRINTED_PAGES.map(({ address, file }) => ({ source: address, destination: file })),
        ...BOARD_REWRITES,
        ...APP_REWRITES,
        ...LEAN_LIST_REWRITES,
        ...LEAN_GUIDE_REWRITES,
        ...COMPANY_FILE_REWRITES,
        ...JOB_LIST_REWRITES,
        ...PROXY_FREE_PATHS.map((path) => ({ source: path, destination: `/en${path}` })),
      ],
      afterFiles: [...COMPANY_ASSET_REWRITES, ...UNKNOWN_REWRITES],
      fallback: [],
    };
  },
};

const sentryDsn = process.env.SENTRY_DSN?.trim() || process.env.NEXT_PUBLIC_SENTRY_DSN?.trim();
const sentryAuthToken = process.env.SENTRY_AUTH_TOKEN?.trim() || undefined;
// An empty release name makes the Sentry plugin fail its own upload, so no commit means no name.
const commit = process.env.VERCEL_GIT_COMMIT_SHA?.trim() || undefined;

export default sentryDsn
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: sentryAuthToken,
      silent: true,
      telemetry: false,
      // A failed release or source map upload is logged, never a failed deploy.
      errorHandler: (error) => console.warn(`[sentry] ${error.message}`),
      // Turbopack writes client chunks outside the plugin's default glob.
      widenClientFileUpload: true,
      // Errors only: tracing, the Pages Router it pulls in, and the route list it names spans with stay out.
      bundleSizeOptimizations: { excludeTracing: true, excludeDebugStatements: true },
      routeManifestInjection: false,
      sourcemaps: { disable: !sentryAuthToken, deleteSourcemapsAfterUpload: true },
      release: {
        name: commit,
        create: Boolean(sentryAuthToken),
        finalize: Boolean(sentryAuthToken),
      },
    })
  : nextConfig;
