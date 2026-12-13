// The addresses served as prebuilt lean HTML (docs/page-weight/architecture.md): next.config.ts rewrites them onto
// public/_l/p/<locale>/..., src/proxy.ts skips them, and links to them are plain <a> (isLeanPath), never next/link,
// whose RSC request would fetch a static file for nothing.

// Under public/: pages in _l/p, hashed assets (CSS, scripts, fonts, drawings) in _l/a.
export const LEAN_PAGE_DIR = "_l/p";
export const LEAN_ASSET_DIR = "_l/a";

// The other languages' URL prefixes (src/i18n/config.ts), and English's internal one.
export const LEAN_LANGS = "es|pt-br|fr|de";

// The salary hub, /salary-to-hourly-calculator, and one amount page under it: /…/25-an-hour or /…/60000-a-year
// (src/lib/pay/amounts.ts).
export const SALARY_AMOUNT_SLUG = "\\d+-an-hour|\\d+-a-year";
export const SALARY_AMOUNT_ROUTE = "/salary-to-hourly-calculator";

// The salary hub (that route alone) and each amount under it.
const LEAN_PATH = new RegExp(
  `^(?:/(?:en|${LEAN_LANGS}))?${SALARY_AMOUNT_ROUTE}(?:/(?:${SALARY_AMOUNT_SLUG}))?/?(?:[?#]|$)`,
);

// One company page, /companies/<slug>: lean HTML from an ISR route handler (src/app/[lang]/(marketing)/companies/
// [slug]/route.ts), not a file, so no rewrite here; the proxy already skips it. The companies hub stays App Router.
const COMPANY_PATH = new RegExp(`^(?:/(?:en|${LEAN_LANGS}))?/companies/[^/?#]+/?(?:[?#]|$)`);

// True for a same-site link to a lean page, in any language, with or without a query or hash.
export function isLeanPath(href: string): boolean {
  return LEAN_PATH.test(href) || COMPANY_PATH.test(href);
}
