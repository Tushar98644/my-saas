// The addresses served as prebuilt lean HTML (docs/page-weight/architecture.md): next.config.ts rewrites them onto
// public/_l/p/<locale>/..., src/proxy.ts skips them, and links to them are plain <a> (isLeanPath), never next/link,
// whose RSC request would fetch a static file for nothing.

// Under public/: pages in _l/p, hashed assets (CSS, scripts, fonts, drawings) in _l/a.
export const LEAN_PAGE_DIR = "_l/p";
export const LEAN_ASSET_DIR = "_l/a";
// Where the hashed assets stand on the CDN (docs/static-files.md).
export const LEAN_ASSET_PREFIX = "_next/lean/";
// The shared script under one fixed name, for the company pages kept as files in R2 (src/features/jobs/lib/files/company-html.ts):
// they are written on GitHub, where the build lacks the site's public keys, and outlive a deploy, so they load
// whichever copy the live deployment has.
export const LIVE_SCRIPT = `/${LEAN_ASSET_DIR}/a.js`;

// The other languages' URL prefixes (src/i18n/config.ts), and English's internal one.
export const LEAN_LANGS = "es|pt-br|fr|de";

// The salary hub, /salary-to-hourly-calculator, and one amount page under it: /…/25-an-hour or /…/60000-a-year
// (src/features/salaries/lib/amounts.ts), a month's pay in the languages paid by the month (/pt-br/…/3000-a-month), and
// Brazil's 42-hour week guide (/pt-br/…/jornada-42-horas, src/lean/pages/salary-week.tsx) and salário líquido
// calculator (/pt-br/…/calculadora-salario-liquido, src/lean/pages/salary-net.tsx) and five labour calculators
// (/pt-br/…/calculadora-rescisao, -ferias, -hora-extra, -fgts, -decimo-terceiro, src/lean/pages/salary-br-labor.tsx), Spain's and Mexico's sueldo neto
// calculators in Spanish (/es/…/calculadora-sueldo-neto and /es/…/calculadora-sueldo-neto-mexico,
// src/lean/pages/salary-es-net.tsx and salary-mx-net.tsx), Mexico's finiquito and aguinaldo calculators
// (/es/…/calculadora-finiquito-mexico and /es/…/calculadora-aguinaldo-mexico, salary-mx-labor.tsx), and India's in-hand salary
// pages in English (/…/12-lpa-in-hand-salary, /…/3-5-lpa-in-hand-salary and the hub /…/in-hand-salary-calculator,
// src/lean/pages/salary-lpa.tsx) and its gratuity, salary hike and leave encashment calculators (/…/gratuity-calculator,
// /…/salary-hike-calculator, /…/leave-encashment-calculator, src/lean/pages/salary-in-labour.tsx).
export const SALARY_AMOUNT_SLUG =
  "\\d+-an-hour|\\d+-a-year|\\d+-a-month|jornada-42-horas|calculadora-salario-liquido|calculadora-rescisao|calculadora-ferias|calculadora-hora-extra|calculadora-fgts|calculadora-decimo-terceiro|calculadora-sueldo-neto-mexico|calculadora-sueldo-neto|calculadora-finiquito-mexico|calculadora-aguinaldo-mexico|\\d+-lpa-in-hand-salary|\\d+-5-lpa-in-hand-salary|in-hand-salary-calculator|gratuity-calculator|salary-hike-calculator|leave-encashment-calculator";
export const SALARY_AMOUNT_ROUTE = "/salary-to-hourly-calculator";

// The salary hub (that route alone) and each amount under it.
const LEAN_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?${SALARY_AMOUNT_ROUTE}(?:/(?:${SALARY_AMOUNT_SLUG}))?/?(?:[?#]|$)`,
);

// One company page, /companies/<slug>, and the A to Z directory and hiring-system lists below it
// (/companies/a-z/<letter>, /companies/ats/<system>): lean HTML from route handlers beside
// src/app/[lang]/(marketing)/companies/[slug]/route.ts, not files, so no rewrite here; the proxy already skips them.
const COMPANY_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?/companies/(?:(?:a-z|ats)/)?[^/?#]+/?(?:[?#]|$)`,
);

// The tool, about and legal pages (src/app/[lang]/(marketing)): one prebuilt page each, with nothing below them.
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

// The light pages (docs/light-pages.md): the job board's, the tools', sign-in and the account. No Next.js runs in them,
// so a link to one is a plain link.
const LIGHT_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?(?:/(?:(?:map|company|login)(?:/[^/?#]+)?|salaries|chrome-extension|free-tools|pricing|account|${TOOL_PAGES.join("|")}))?/?(?:[?#]|$)`,
);

// The light pages shown without a page load when the visitor is already on one (./app/switch.ts), in the language they
// read. Never sign-in or the account: src/proxy.ts can answer those differently, and both ask who is signed in anew.
export const IN_PAGE_PATTERNS = [
  `/{:lang(${LEAN_LANGS})}?`,
  `{/:lang(${LEAN_LANGS})}?/:page(companies|salaries|map|company|free-tools|pricing)`,
  `{/:lang(${LEAN_LANGS})}?/:page(map|company)/:one`,
];
const IN_PAGE = new RegExp(
  `^(?:/(${LEAN_LANGS}))?(?:/(?:companies|salaries|free-tools|pricing|(?:map|company)(?:/[^/]+)?))?/?$`,
);
export function inPagePath(path: string, lang: string): boolean {
  const found = IN_PAGE.exec(path);
  return found !== null && (found[1] ?? "en") === lang.toLowerCase();
}

// Links whose page is not fetched while a mouse merely rests on them (./prefetch.ts, ./app/switch.ts): the ones in long
// lists are passed over far more than clicked, so theirs is fetched on the press; the others never.
export const LISTED_LINKS = "main li a, main article a, main tr a";
export const NEVER_AHEAD = `[rel~="nofollow"], [href^="#"]`;

// The job list pages (wave 7): the startup jobs hub and each facet under it, the startup hiring
// report and hiring signals, lean HTML from ISR route handlers beside them; next.config.ts serves English from /en
// and src/proxy.ts skips them. The report's CSV (data.csv) is no page, so not one of them.
export const LIST_ROUTES = ["/startup-jobs", "/startup-hiring-report", "/hiring-signals"] as const;
const LIST_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?(?:/companies|/startup-jobs(?:/[^/?#]+)?|/startup-hiring-report|/hiring-signals)/?(?:[?#]|$)`,
);

// The guide pages (waves 4-6): the resume examples, blog, comparisons and ATS guides, each hub and one page under it
// (src/lean/guides-build.ts), files like the salary pages'. A slug is lower-case words and digits joined by hyphens,
// so the blog's feed (/blog/rss.xml) is none of them.
export const GUIDE_ROUTES = ["/resume-examples", "/blog", "/compare", "/ats"] as const;
export const GUIDE_SLUG = "[a-z0-9-]+";
const GUIDE_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?(?:${GUIDE_ROUTES.join("|")})(?:/${GUIDE_SLUG})?/?(?:[?#]|$)`,
);

// True for a same-site link to a lean or light page, in any language, with or without a query or hash.
// The job list pages (src/features/jobs/lib/files/job-lists.ts): finished files in R2, in English only.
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
