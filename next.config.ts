import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import GONE_PAGES from "./src/data/gone-pages.json";
import { DAY_PAGES, dayFolder, DEPLOY_FILES } from "./src/lean/app/day-pages";
import { keptHeaders, PRINTED_LIST, type PrintedPage } from "./src/lean/app/kept";
import { LEAN_ASSET_MANIFEST } from "./src/lean/assets";
import {
  KIND_SUBJECTS,
  REMOTE_PREFIX,
  ROLE_SUBJECTS,
} from "./src/features/jobs/lib/lists/subjects";
import { goneAmounts } from "./src/features/salaries/lib/kept-amounts";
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
  // Microphone (voice typing) and location (map) on our own pages only; embeds get neither.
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
const REMOVED_PUBLIC_PAGES = {
  "/interview-prep": "/",
  "/github-portfolio": "/",
  "/portfolio-website-builder": "/",
  "/cover-letter-generator": "/resume-builder",
};
const LANGS = "es|pt-br|fr|de";

function removedPageRedirects() {
  const app = REMOVED_APP_PAGES.flatMap((path) =>
    [path, `${path}/:rest*`].flatMap((source) => [
      { source, destination: "/dashboard", permanent: false },
      { source: `/:lang(en|${LANGS})${source}`, destination: "/dashboard", permanent: false },
    ]),
  );
  const marketing = Object.entries(REMOVED_PUBLIC_PAGES).flatMap(([source, destination]) => {
    const permanent = destination !== "/";
    return [
      { source, destination, permanent },
      { source: `/en${source}`, destination, permanent },
      {
        source: `/:lang(${LANGS})${source}`,
        destination: permanent ? `/:lang${destination}` : "/:lang",
        permanent,
      },
    ];
  });
  const portfolios = [{ source: "/p/:slug*", destination: "/", permanent: false }];
  return [...app, ...marketing, ...portfolios];
}

const GONE_REDIRECTS = Object.entries(GONE_PAGES).map(([locale, paths]) => ({
  source: `/${locale.toLowerCase()}/:page(${paths.map((path) => path.slice(1)).join("|")})`,
  destination: "/:page",
  permanent: true,
}));

const GONE_AMOUNT_REDIRECTS = goneAmounts().map(([locale, pattern]) => {
  const hub = `${locale === "en" ? "" : `/${locale.toLowerCase()}`}${SALARY_AMOUNT_ROUTE}`;
  return { source: `${hub}/:amount(${pattern})`, destination: hub, permanent: true };
});

// src/proxy.ts skips these: each run there is billed CPU, so the CDN does its work.
const PROXY_FREE_PATHS = [
  "/companies",
  "/startup-jobs",
  "/map",
  "/salaries",
  "/chrome-extension",
  "/free-tools",
  "/pricing",
]
  .flatMap((page) => [page, `${page}/:path+`])
  .concat(TOOL_PAGES.map((page) => `/${page}`));
// The same English file for everyone, unless src/proxy.ts runs first and picks another.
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
// One static page for every company: the browser reads which one from the address.
const COMPANY_VIEW = "/company/:slug([a-z0-9-]+)";
const BOARD_REWRITES = [
  { source: "/", destination: "/en" },
  { source: COMPANY_VIEW, destination: "/en/company" },
  { source: `/:lang(${LANGS})${COMPANY_VIEW}`, destination: "/:lang/company" },
];
const PROMO_LINK = [{ type: "query" as const, key: "code" }];

// Set, the CDN serves finished company pages from this public folder and no function runs.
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
const VISA_SPONSOR_REWRITES = COMPANY_PAGES_URL
  ? [
      { source: "/visa-sponsors", destination: `${COMPANY_PAGES_URL}/visa-sponsors/index.html` },
      {
        source: "/visa-sponsors/:slug([a-z0-9-]+)",
        destination: `${COMPANY_PAGES_URL}/visa-sponsors/:slug.html`,
      },
      {
        source: "/sitemaps/visa-sponsors.xml",
        destination: `${COMPANY_PAGES_URL}/visa-sponsors/sitemap.xml`,
      },
    ]
  : [];
const COMPANY_ASSET_REWRITES = COMPANY_PAGES_URL
  ? [{ source: `/${LEAN_ASSET_DIR}/:file`, destination: `${COMPANY_PAGES_URL}/assets/:file` }]
  : [];

// Unknown addresses would fill [lang]: a function run and an ISR entry for each one a bot tries.
const UNKNOWN_REWRITES = [
  {
    source: `/:unknown((?!(?:en|${LANGS}|api|md)(?:/|$|\\.rsc$|\\.segments/)|_(?:next|vercel|l)/).+)`,
    destination: "/en/not-found",
  },
];

const PRINTED_PAGES: PrintedPage[] = existsSync(PRINTED_LIST)
  ? (JSON.parse(readFileSync(PRINTED_LIST, "utf8")) as PrintedPage[])
  : [];

// src/proxy.ts never runs for lean pages, so /en/… moves to the unprefixed address here.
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

const MD_SEGMENT = "[a-z0-9-]+";
const MARKDOWN_REWRITES = [
  { source: `/:a(${MD_SEGMENT})\\.md`, destination: "/md/:a" },
  { source: `/:a(${MD_SEGMENT})/:b(${MD_SEGMENT})\\.md`, destination: "/md/:a/:b" },
  {
    source: `/:a(${MD_SEGMENT})/:b(${MD_SEGMENT})/:c(${MD_SEGMENT})\\.md`,
    destination: "/md/:a/:b/:c",
  },
];

// E2E's own output folder, so next dev leaves tsconfig.json alone.
const distDir = process.env.OTTO_NEXT_DIST_DIR?.trim() || undefined;

function leanAssetNames(): string {
  try {
    return readFileSync(path.join(process.cwd(), "public", LEAN_ASSET_MANIFEST), "utf8");
  } catch {
    return "";
  }
}

const STATIC_FILES_URL = staticFilesUrl(process.env);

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
  // These routes read files at run time, so their functions must carry them.
  outputFileTracingIncludes: {
    "/api/extension/resume-file": ["./public/fonts/pdf/**/*"],
    "/companies/": ["./generated/company-pages/**/*"],
    "/company-alerts": ["./generated/company-pages/**/*"],
  },
  // react-pdf code that never runs in the browser; see src/features/resume/lib/pdf/shims.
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
  // Left on, Next's picture resizer makes a new picture of any address a bot invents.
  images: { unoptimized: true },
  // crossOrigin: they share the board data's connection, and their errors reach Sentry in full.
  ...(STATIC_FILES_URL ? { assetPrefix: STATIC_FILES_URL, crossOrigin: "anonymous" } : {}),
  // Tabs open across a deploy reload once instead of requesting code that no longer exists.
  deploymentId: process.env.VERCEL_DEPLOYMENT_ID?.trim() || undefined,
  experimental: {
    staleTimes: { dynamic: 30, static: 3600 },
    globalNotFound: true,
    // Each script is a request Vercel counts. Sizes are of code before it is packed.
    turbopackChunking: {
      maxChunkCountPerGroup: 1,
      minChunkSize: 3_000_000,
      maxMergeChunkSize: 20_000_000,
      requestCost: 20_000_000,
    },
  },
  async headers() {
    // Kept a week without asking again, so a changed file here needs a new name (formats: a new ?v=).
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
      {
        source: "/robots.txt",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      {
        source: `/${LEAN_ASSET_DIR}/:file*`,
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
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
      // Headers match the requested path, before rewrites, so the real addresses don't get this.
      {
        source: `/${LEAN_PAGE_DIR}/:path*`,
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/formats/:file([\\w-]+).webp",
        destination: "/formats/:file.avif",
        permanent: true,
      },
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
      ...GONE_REDIRECTS,
      ...GONE_AMOUNT_REDIRECTS,
      // Reminder emails already sent link to /reminder, so the query is kept.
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
        ...VISA_SPONSOR_REWRITES,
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
      errorHandler: (error) => console.warn(`[sentry] ${error.message}`),
      // Turbopack writes client chunks outside the plugin's default glob.
      widenClientFileUpload: true,
      // Errors only: tracing, the Pages Router it pulls in and the route list stay out.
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
