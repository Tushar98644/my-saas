import { MERCHANT } from "@/app/[lang]/(marketing)/_components/merchant";
import { LanguagePicker } from "@/components/site/language-picker";
import type { LanguageLinks } from "@/components/site/page-languages";
import { PageLink } from "@/components/site/page-link";
import { ROUTES } from "@/components/site/routes";
import { BRAND, LINKEDIN_URL } from "@/config/brand";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { loadMessages } from "@/i18n/messages";
import { localizer } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import { hubAnchor } from "@/lib/seo-pages/free-tools";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import { cn } from "@/lib/utils";
import c from "./chrome.module.css";
import { HOME_ANCHORS } from "./context";
import { HomeBrand, publishedLink } from "./home-nav";
import type { HomeNavLink } from "./home-nav-menu";
import { Icon } from "./icons";
import ui from "./ui.module.css";

const SHOW_SUPPORT_EMAIL = !BRAND.supportEmail.toLowerCase().endsWith("@example.com");

export type FooterColumn = { id: string; title: string; links: HomeNavLink[] };

// c4's footer columns, linking only pages that exist and are published in this language.
export async function footerColumns(locale: Locale): Promise<FooterColumn[]> {
  const [site, words, published] = await Promise.all([
    loadMessages(locale, "site"),
    loadMessages(locale, "homeClose"),
    publishedPages(locale),
  ]);
  const href = localizer(locale, published);
  const { groups, links } = site.footer;
  const own = words.footer;
  const columns: FooterColumn[] = [
    {
      id: "product",
      title: groups.product,
      links: [
        { href: `#${HOME_ANCHORS.setup}`, label: own.links.resumeCheck },
        { href: `#${HOME_ANCHORS.jobs}`, label: own.links.jobs },
        { href: `#${HOME_ANCHORS.chrome}`, label: own.links.chrome },
        { href: ROUTES.pricing, label: links.pricing },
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
        { href: SEO_PATHS.startupJobs, label: links.startupJobs },
        { href: SEO_PATHS.companies, label: links.companies },
      ],
    },
    {
      id: "company",
      title: own.groups.company,
      links: [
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
      links: column.links.flatMap((link) => publishedLink(href, published, link)),
    }))
    .filter((column) => column.links.length > 0);
}

// The c4 footer, on the home page only; it keeps the payments line and the language links of SiteFooter.
export async function HomeFooter({
  locale,
  languages,
}: {
  locale: Locale;
  languages: LanguageLinks;
}) {
  const [site, words, columns, published] = await Promise.all([
    loadMessages(locale, "site"),
    loadMessages(locale, "homeClose"),
    footerColumns(locale),
    publishedPages(locale),
  ]);
  const { footer } = site;
  return (
    <footer id="footer" className={cn(c.foot, ui.rail)}>
      <div className={ui.wrap}>
        <div className={c.footGrid}>
          <div className={c.footBrand}>
            <HomeBrand href={localizer(locale, published)(ROUTES.home)} />
            <p>{words.footer.tagline}</p>
          </div>
          <nav aria-label={footer.label} className={c.footNav}>
            {columns.map((column) => (
              <div key={column.id} className={c.fcol}>
                <h2 id={`home-footer-${column.id}`}>{column.title}</h2>
                <ul aria-labelledby={`home-footer-${column.id}`}>
                  {column.links.map((link) => (
                    <li key={link.href}>
                      {link.href.startsWith("/") ? (
                        <PageLink href={link.href} prefetch={false}>
                          {link.label}
                        </PageLink>
                      ) : (
                        <a href={link.href}>{link.label}</a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className={c.footBot}>
          <span>
            © {new Date().getUTCFullYear()} {BRAND.name} ·{" "}
            {fmt(footer.payments, { merchant: MERCHANT.name })}
          </span>
          <LanguagePicker
            label={footer.language}
            current={locale}
            links={languages}
            icon={<Icon name="globe" />}
          />
        </div>
      </div>
      <div aria-hidden="true" className={c.wordmark}>
        {BRAND.name}
      </div>
    </footer>
  );
}
