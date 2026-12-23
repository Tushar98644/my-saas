import { DEFAULT_LOCALE, localeFromSegment, localeSegment, type Locale } from "./config";
import type { Namespace } from "./messages";

// The header and footer around every public page.
const FRAME_NAMESPACES = ["common", "site"] as const satisfies readonly Namespace[];

// Each public page (and the pages under it) with the namespaces it reads; src/i18n/publish.ts publishes it in a locale once all are translated.
const PAGE_NAMESPACES = {
  // The job board's pages (src/app/[lang]/(site)).
  "/": ["boardMeta", "boardFrame", "board", "boardHome"],
  "/pricing": ["boardMeta", "boardFrame", "board", "boardPricing"],
  "/job-match": ["jobMatch", "matchCheck"],
  "/free-tools": ["boardFrame", "board", "boardTools", "freeTools"],
  "/job-post-checker": ["jobPostChecker"],
  "/hiring-signals": ["hiringSignals"],
  "/resume-checker": ["resumeChecker", "studio", "fileChecks", "ui"],
  "/resume-builder": ["product", "pricing"],
  "/job-application-tracker": ["product"],
  "/resume-bullet-checker": ["bulletChecker", "lint", "studioEditor"],
  "/salary-to-hourly-calculator": ["salaryCalculator"],
  "/resignation-letter-generator": ["resignationLetter"],
  "/two-weeks-notice-letter": ["resignationLetter"],
  "/does-my-resume-sound-like-ai": ["aiResumeCheck"],
  "/is-this-job-a-scam": ["scamCheck"],
  "/interview-thank-you-email": ["interviewEmail"],
  "/notice-period-calculator": ["noticePeriod"],
  "/students": ["product", "students"],
  "/about": ["about"],
  // The sign-in form itself is the app's (src/features/account/components), translated with it.
  "/login": ["boardFrame", "board", "boardSignIn", "login", "account", "signIn"],
  "/privacy": ["legal"],
  "/terms": ["legal"],
  "/refunds": ["legal"],
  "/acceptable-use": ["legal"],
  // The guides (P5): each section publishes on its own, once its namespace is translated.
  "/resume-examples": ["product", "seo", "resumeExamples", "lint"],
  "/resume-templates": ["product", "seo", "resumeTemplates"],
  "/ats": ["product", "seo", "ats"],
  "/compare": ["product", "seo", "compare"],
  // Also needs translated articles: src/i18n/publish.ts publishes a language's blog, and each article in it, only once
  // src/content/blog/translations.ts lists the language (docs/blog-translation.md).
  "/blog": ["product", "blog"],
  // Public job pages: startup jobs by facet, and every company with open jobs.
  "/startup-jobs": ["product", "seo", "jobPages"],
  "/companies": [
    "boardMeta",
    "boardFrame",
    "board",
    "boardCompanies",
    "boardCompany",
    "product",
    "seo",
    "jobPages",
  ],
  "/map": ["boardMeta", "boardFrame", "board", "boardMap", "boardCity", "boardCompany"],
  "/salaries": ["boardMeta", "boardFrame", "board", "boardSalaries"],
  "/chrome-extension": ["boardMeta", "boardFrame", "board", "boardExtension", "freeTools"],
  // English only, like the blog: its own words are an English namespace until the report is translated.
  "/startup-hiring-report": ["product", "jobPages", "hiringReport"],
  // Finished files in R2 (src/features/jobs/lib/files/job-lists.ts), English only.
  "/jobs": ["product", "seo", "jobPages", "jobLists"],
} as const satisfies Record<string, readonly Namespace[]>;

export type PageKey = keyof typeof PAGE_NAMESPACES;

export const PAGE_KEYS = Object.keys(PAGE_NAMESPACES) as PageKey[];

// The sections with pages under them; every other key is a single page.
export const SECTION_KEYS: readonly PageKey[] = [
  "/login",
  "/resume-examples",
  "/ats",
  "/compare",
  "/blog",
  "/salary-to-hourly-calculator",
  "/startup-jobs",
  "/jobs",
  "/companies",
  "/map",
];

const SECTIONS: ReadonlySet<PageKey> = new Set(SECTION_KEYS);

export function pageNamespaces(key: PageKey): readonly Namespace[] {
  return [...FRAME_NAMESPACES, ...PAGE_NAMESPACES[key]];
}

const pathOnly = (href: string) => /^[^?#]*/.exec(href)?.[0] || "/";

// The public page a path belongs to, itself or the section above it; null for the app and unknown paths.
export function pageKey(href: string): PageKey | null {
  const path = pathOnly(href);
  return (
    PAGE_KEYS.find((key) => path === key || (SECTIONS.has(key) && path.startsWith(`${key}/`))) ??
    null
  );
}

// A path in a locale: English unprefixed, others under their segment, keeping any ?query and #hash.
export function localizedPath(locale: Locale, href: string): string {
  if (locale === DEFAULT_LOCALE) return href;
  const path = pathOnly(href);
  const rest = href.slice(/^[^?#]*/.exec(href)?.[0].length ?? 0);
  return `/${localeSegment(locale)}${path === "/" ? "" : path}${rest}`;
}

// The path without its locale prefix: /es/pricing, /en/pricing (the internal one) and /pricing are all /pricing.
export function unprefixedPath(pathname: string): string {
  const [, first = "", ...rest] = pathname.split("/");
  return localeFromSegment(first) ? `/${rest.join("/")}` : pathname;
}

export type Localize = (href: string) => string;

// Links on a page in this locale: to its own version of each published page, else the plain (English or app) path.
export function localizer(locale: Locale, published: ReadonlySet<PageKey>): Localize {
  return (href) => {
    if (locale === DEFAULT_LOCALE || !href.startsWith("/") || href.startsWith("//")) return href;
    const key = pageKey(href);
    return key && published.has(key) ? localizedPath(locale, href) : href;
  };
}
