// Links here are plain <a>: next/link's RSC request would fetch a static file for nothing.

export const LEAN_PAGE_DIR = "_l/p";
export const LEAN_ASSET_DIR = "_l/a";
export const LEAN_ASSET_PREFIX = "_next/lean/";
// One fixed name: the pages kept in R2 outlive a deploy and load the live deployment's copy.
export const LIVE_SCRIPT = `/${LEAN_ASSET_DIR}/a.js`;

export const LEAN_LANGS = "es|pt-br|fr|de";

export const SALARY_AMOUNT_SLUG =
  "\\d+-an-hour|\\d+-a-year|\\d+-a-month|jornada-42-horas|calculadora-salario-liquido|calculadora-rescisao|calculadora-ferias|calculadora-hora-extra|calculadora-fgts|calculadora-decimo-terceiro|calculadora-sueldo-neto-mexico|calculadora-sueldo-neto|calculadora-finiquito-mexico|calculadora-aguinaldo-mexico|\\d+-lpa-in-hand-salary|\\d+-5-lpa-in-hand-salary|in-hand-salary-calculator|gratuity-calculator|salary-hike-calculator|leave-encashment-calculator";
export const SALARY_AMOUNT_ROUTE = "/salary-to-hourly-calculator";

const LEAN_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?${SALARY_AMOUNT_ROUTE}(?:/(?:${SALARY_AMOUNT_SLUG}))?/?(?:[?#]|$)`,
);

const COMPANY_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?/companies/(?:(?:a-z|ats)/)?[^/?#]+/?(?:[?#]|$)`,
);

export const TOOL_PAGES = [
  "about",
  "acceptable-use",
  "does-my-resume-sound-like-ai",
  "interview-thank-you-email",
  "is-this-job-a-scam",
  "job-application-tracker",
  "job-match",
  "job-post-checker",
  "notice-period-calculator",
  "privacy",
  "refunds",
  "resignation-letter-generator",
  "resume-builder",
  "resume-bullet-checker",
  "resume-checker",
  "resume-templates",
  "students",
  "terms",
  "two-weeks-notice-letter",
] as const;

const LIGHT_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?(?:/(?:(?:map|company|login)(?:/[^/?#]+)?|salaries|chrome-extension|free-tools|pricing|account|${TOOL_PAGES.join("|")}))?/?(?:[?#]|$)`,
);

// Never sign-in or the account: src/proxy.ts can answer those differently.
export const IN_PAGE_PATTERNS = [
  `/{:lang(${LEAN_LANGS})}?`,
  `{/:lang(${LEAN_LANGS})}?/:page(companies|salaries|map|company|free-tools|pricing)`,
  `{/:lang(${LEAN_LANGS})}?/:page(map|company)/:one`,
];
export const COMPANY_PAGE_PATTERN = `{/:lang(${LEAN_LANGS})}?/companies/:one`;
const COMPANY_PAGE = new RegExp(`^(?:/(?:${LEAN_LANGS}))?/companies(/[^/]+)/?$`);
export const asCompanyView = (path: string, lang: string): string =>
  path.replace(
    COMPANY_PAGE,
    (_, one) => `${lang === "en" ? "" : `/${lang.toLowerCase()}`}/company${one}`,
  );

const IN_PAGE = new RegExp(
  `^(?:/(${LEAN_LANGS}))?(?:/(?:companies|salaries|free-tools|pricing|(?:map|company)(?:/[^/]+)?))?/?$`,
);
export function inPagePath(path: string, lang: string): boolean {
  const found = IN_PAGE.exec(path);
  return found !== null && (found[1] ?? "en") === lang.toLowerCase();
}

// Passed over far more than clicked, so their page isn't fetched while a mouse rests on them.
export const LISTED_LINKS = "main li a, main article a, main tr a";
export const NEVER_AHEAD = `[rel~="nofollow"], [href^="#"]`;

export const LIST_ROUTES = ["/startup-jobs", "/startup-hiring-report", "/hiring-signals"] as const;
const LIST_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?(?:/companies|/startup-jobs(?:/[^/?#]+)?|/startup-hiring-report|/hiring-signals)/?(?:[?#]|$)`,
);

// A slug has no dot, so the blog's feed (/blog/rss.xml) is none of these.
export const GUIDE_ROUTES = ["/resume-examples", "/blog", "/compare", "/ats"] as const;
export const GUIDE_SLUG = "[a-z0-9-]+";
const GUIDE_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?(?:${GUIDE_ROUTES.join("|")})(?:/${GUIDE_SLUG})?/?(?:[?#]|$)`,
);

const JOB_LIST_PATH = /^\/jobs(?:\/[^/?#]+){0,2}\/?(?:[?#]|$)/;

export function isLeanPath(href: string): boolean {
  return (
    JOB_LIST_PATH.test(href) ||
    LEAN_PATH.test(href) ||
    COMPANY_PATH.test(href) ||
    LIGHT_PATH.test(href) ||
    LIST_PATH.test(href) ||
    GUIDE_PATH.test(href)
  );
}
