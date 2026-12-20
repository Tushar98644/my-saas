import { MERCHANT } from "@/app/[lang]/(marketing)/_components/merchant";
import { ROUTES } from "@/components/site/routes";
import { BRAND, LINKEDIN_URL } from "@/config/brand";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { localizer, pageKey, type Localize, type PageKey } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import { hubAnchor } from "@/lib/seo-pages/free-tools";
import { BOARD_PATHS, SEO_PATHS } from "@/lib/seo-pages/paths";
import { boardNav } from "./board-links";

// The public nav's and footer's links and words as data, with no React: the App Router frame (site-nav.tsx,
// site-footer.tsx) and the lean pages' shell (src/lean/shell.tsx) both draw from here, so they cannot drift.

export type SiteLink = { href: string; label: string };

const SHOW_SUPPORT_EMAIL = !BRAND.supportEmail.toLowerCase().endsWith("@example.com");

// A link only to a page published in this language; mail and outside links always stay.
export function keepPublished(
  href: Localize,
  published: ReadonlySet<PageKey>,
  link: SiteLink,
): SiteLink[] {
  if (!link.href.startsWith("/")) return [link];
  const key = pageKey(link.href);
  return key !== null && published.has(key) ? [{ ...link, href: href(link.href) }] : [];
}

export type SiteNavData = {
  home: string;
  links: SiteLink[];
  navLabel: string;
  menu: string;
  pricing: SiteLink;
  signIn: SiteLink;
  dashboard: SiteLink;
  cta: { check: string; continueWith: string };
};

// The job board's bar on every other public page: Jobs, Companies, Salaries, Map and Tools, then Pricing and Sign in.
export async function siteNavData(locale: Locale): Promise<SiteNavData> {
  const [site, words, board] = await Promise.all([
    loadMessages(locale, "site"),
    loadMessages(locale, "homeClose"),
    boardNav(locale),
  ]);
  const { nav } = site;
  return {
    ...board,
    navLabel: nav.label,
    menu: nav.menu,
    dashboard: { href: ROUTES.dashboard, label: nav.dashboard },
    cta: words.cta,
  };
}

export type SiteFooterColumn = { id: string; title: string; links: SiteLink[] };

// The footer's columns: the job board first, then the tools, the guides, the company and the legal pages.
export async function siteFooterColumns(locale: Locale): Promise<SiteFooterColumn[]> {
  const [site, words, published] = await Promise.all([
    loadMessages(locale, "site"),
    loadMessages(locale, "homeClose"),
    publishedPages(locale),
  ]);
  const href = localizer(locale, published);
  const { groups, links } = site.footer;
  const own = words.footer;
  const columns: SiteFooterColumn[] = [
    {
      id: "product",
      title: groups.product,
      links: [
        { href: BOARD_PATHS.jobs, label: site.nav.jobs },
        { href: BOARD_PATHS.companies, label: site.nav.companies },
        { href: BOARD_PATHS.salaries, label: site.nav.salaries },
        { href: BOARD_PATHS.map, label: site.nav.map },
        { href: BOARD_PATHS.extension, label: own.links.chrome },
        { href: BOARD_PATHS.pricing, label: links.pricing },
      ],
    },
    {
      id: "free-tools",
      title: links.freeTools,
      links: [
        { href: SEO_PATHS.resumeChecker, label: own.links.resumeChecker },
        { href: SEO_PATHS.resumeTemplates, label: links.resumeTemplates },
        { href: SEO_PATHS.resumeExamples, label: links.resumeExamples },
        { href: SEO_PATHS.jobMatch, label: links.jobMatch },
      ],
    },
    {
      id: "explore",
      title: own.groups.explore,
      links: [
        { href: SEO_PATHS.resumeBuilder, label: links.resumeBuilder },
        { href: SEO_PATHS.applicationTracker, label: links.applicationTracker },
        { href: SEO_PATHS.ats, label: links.atsGuides },
        { href: SEO_PATHS.compare, label: links.comparisons },
        { href: SEO_PATHS.blog, label: links.blog },
        { href: SEO_PATHS.jobLists, label: links.jobLists },
        { href: SEO_PATHS.startupJobs, label: links.startupJobs },
        { href: SEO_PATHS.hiringReport, label: links.hiringReport },
        { href: SEO_PATHS.students, label: links.students },
      ],
    },
    {
      id: "company",
      title: own.groups.company,
      links: [
        { href: SEO_PATHS.about, label: own.links.about },
        { href: hubAnchor("mcp"), label: own.links.connector },
        // A brand name, the same in every language.
        { href: LINKEDIN_URL, label: "LinkedIn" },
        ...(SHOW_SUPPORT_EMAIL
          ? [{ href: `mailto:${BRAND.supportEmail}`, label: own.links.contact }]
          : []),
      ],
    },
    {
      id: "legal",
      title: groups.legal,
      links: [
        { href: ROUTES.privacy, label: links.privacy },
        { href: ROUTES.terms, label: links.terms },
        { href: ROUTES.refunds, label: links.refunds },
        { href: ROUTES.acceptableUse, label: links.acceptableUse },
      ],
    },
  ];
  return columns
    .map((column) => ({
      ...column,
      links: column.links.flatMap((link) => keepPublished(href, published, link)),
    }))
    .filter((column) => column.links.length > 0);
}

export type SiteFooterData = {
  home: string;
  tagline: string;
  label: string;
  languageLabel: string;
  columns: SiteFooterColumn[];
  year: number;
  payments: string;
};

export async function siteFooterData(locale: Locale): Promise<SiteFooterData> {
  const [site, words, columns, published] = await Promise.all([
    loadMessages(locale, "site"),
    loadMessages(locale, "homeClose"),
    siteFooterColumns(locale),
    publishedPages(locale),
  ]);
  const { footer } = site;
  return {
    home: localizer(locale, published)(ROUTES.home),
    tagline: words.footer.tagline,
    label: footer.label,
    languageLabel: footer.language,
    columns,
    year: new Date().getUTCFullYear(),
    payments: fmt(footer.payments, { merchant: MERCHANT.name }),
  };
}
