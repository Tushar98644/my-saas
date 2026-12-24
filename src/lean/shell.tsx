/** @jsxImportSource @/lean */
import { LOGO } from "@/lib/assets/logo";
import { BRAND } from "@/config/brand";
import { LANGUAGE_NAMES, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import {
  siteFooterData,
  siteNavData,
  type SiteFooterData,
  type SiteNavData,
} from "@/components/site/site-links";
import { Fragment, type Child, type Html } from "./jsx-runtime";

export type ShellWords = { skip: string; nav: SiteNavData; footer: SiteFooterData };

export async function shellWords(locale: Locale): Promise<ShellWords> {
  const [common, nav, footer] = await Promise.all([
    loadMessages(locale, "common"),
    siteNavData(locale),
    siteFooterData(locale),
  ]);
  return { skip: common.skipToContent, nav, footer };
}

export type PageLanguage = { locale: Locale; href: string };

function Brand({ href }: { href: string }) {
  return (
    <a href={href}>
      <img src={LOGO} alt="" width="36" height="36" />
      {BRAND.name}
    </a>
  );
}

// a.ts splits these for a signed-in reader, and ends the last with the email.
const memberWords = ({ links, getPro, saved, account }: SiteNavData["member"]) =>
  [...links, getPro, saved, account].map((link) => fmt(link.label, { email: "" })).join("|");

function Header({ nav }: { nav: SiteNavData }) {
  return (
    <header id="hd">
      <div>
        <Brand href={nav.home} />
        <div id="mn" data-m={memberWords(nav.member)}>
          <nav aria-label={nav.navLabel}>
            {nav.links.map((link) => (
              <a href={link.href}>{link.label}</a>
            ))}
          </nav>
          <div>
            <a href={nav.pricing.href}>{nav.pricing.label}</a>
            <a href={nav.signIn.href}>{nav.signIn.label}</a>
            <a class="b p" href="/studio" data-d={nav.dashboard.label}>
              {nav.cta.check}
            </a>
          </div>
        </div>
        <button aria-label={nav.menu}></button>
      </div>
    </header>
  );
}

function Footer({
  footer,
  locale,
  languages,
}: {
  footer: SiteFooterData;
  locale: Locale;
  languages: readonly PageLanguage[];
}) {
  return (
    <footer id="ft">
      <div>
        <div class="fg">
          <div>
            <Brand href={footer.home} />
            <p>{footer.tagline}</p>
          </div>
          <nav aria-label={footer.label}>
            {footer.columns.map((column) => (
              <div>
                <h2>{column.title}</h2>
                <ul>
                  {column.links.map((link) => (
                    <li>
                      <a href={link.href}>{link.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div class="fb">
          © {footer.year} {BRAND.name} · {footer.payments}
          {languages.length > 1 ? (
            <nav aria-label={footer.languageLabel} class="lp">
              {languages.map((language) => (
                <a
                  href={language.href}
                  lang={language.locale}
                  aria-current={language.locale === locale ? "true" : undefined}
                >
                  {LANGUAGE_NAMES[language.locale]}
                </a>
              ))}
            </nav>
          ) : null}
        </div>
      </div>
    </footer>
  );
}

// data-r must be the route template routeTemplate() writes, for analytics.
export function Document({
  locale,
  head,
  route,
  words,
  languages,
  children,
}: {
  locale: Locale;
  head: Html;
  route: string;
  words: ShellWords;
  languages: readonly PageLanguage[];
  children?: Child;
}): string {
  const body = (
    <Fragment>
      <a href="#main" class="sk">
        {words.skip}
      </a>
      <Header nav={words.nav} />
      <main id="main">{children}</main>
      <Footer footer={words.footer} locale={locale} languages={languages} />
    </Fragment>
  );
  return `<!DOCTYPE html><html lang=${locale}><head>${head.value}</head><body class=site-v2 data-r="${route}">${body.value}</body></html>`;
}
