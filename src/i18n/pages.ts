import { DEFAULT_LOCALE, localeFromSegment, localeSegment, type Locale } from "./config";
import type { Namespace } from "./messages";

const FRAME_NAMESPACES = ["common", "site"] as const satisfies readonly Namespace[];

const PAGE_NAMESPACES = {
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
  "/login": ["boardFrame", "board", "boardSignIn", "login", "account", "signIn"],
  "/privacy": ["legal"],
  "/terms": ["legal"],
  "/refunds": ["legal"],
  "/acceptable-use": ["legal"],
  "/resume-examples": ["product", "seo", "resumeExamples", "lint"],
  "/resume-templates": ["product", "seo", "resumeTemplates"],
  "/ats": ["product", "seo", "ats"],
  "/compare": ["product", "seo", "compare"],
  // Also needs translated articles (src/content/blog/translations.ts).
  "/blog": ["product", "blog"],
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
  "/startup-hiring-report": ["product", "jobPages", "hiringReport"],
  "/jobs": ["product", "seo", "jobPages", "jobLists"],
  "/visa-sponsors": ["product", "seo", "jobPages", "visaSponsors"],
} as const satisfies Record<string, readonly Namespace[]>;

export type PageKey = keyof typeof PAGE_NAMESPACES;

export const PAGE_KEYS = Object.keys(PAGE_NAMESPACES) as PageKey[];

export const SECTION_KEYS: readonly PageKey[] = [
  "/login",
  "/resume-examples",
  "/ats",
  "/compare",
  "/blog",
  "/salary-to-hourly-calculator",
  "/startup-jobs",
  "/jobs",
  "/visa-sponsors",
  "/companies",
  "/map",
];

const SECTIONS: ReadonlySet<PageKey> = new Set(SECTION_KEYS);

export function pageNamespaces(key: PageKey): readonly Namespace[] {
  return [...FRAME_NAMESPACES, ...PAGE_NAMESPACES[key]];
}

const pathOnly = (href: string) => /^[^?#]*/.exec(href)?.[0] || "/";

export function pageKey(href: string): PageKey | null {
  const path = pathOnly(href);
  return (
    PAGE_KEYS.find((key) => path === key || (SECTIONS.has(key) && path.startsWith(`${key}/`))) ??
    null
  );
}

export function localizedPath(locale: Locale, href: string): string {
  if (locale === DEFAULT_LOCALE) return href;
  const path = pathOnly(href);
  const rest = href.slice(/^[^?#]*/.exec(href)?.[0].length ?? 0);
  return `/${localeSegment(locale)}${path === "/" ? "" : path}${rest}`;
}

export function unprefixedPath(pathname: string): string {
  const [, first = "", ...rest] = pathname.split("/");
  return localeFromSegment(first) ? `/${rest.join("/")}` : pathname;
}

export type Localize = (href: string) => string;

export function localizer(locale: Locale, published: ReadonlySet<PageKey>): Localize {
  return (href) => {
    if (locale === DEFAULT_LOCALE || !href.startsWith("/") || href.startsWith("//")) return href;
    const key = pageKey(href);
    return key && published.has(key) ? localizedPath(locale, href) : href;
  };
}
