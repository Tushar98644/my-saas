/** @jsxImportSource @/lean */
import { picture } from "@/lib/assets/pictures";
import { BRAND } from "@/config/brand";
import { LANGUAGE_NAMES, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import {
  siteFooterData,
  siteNavData,
  type SiteFooterData,
  type SiteNavData,
} from "@/components/site/site-links";
import { Fragment, type Child, type Html } from "./jsx-runtime";

// The logo as a plain image: 1.4 KB of SVG, no image optimizer URLs (REPORT.md section 2).
export const LOGO_SRC = picture("/brand/otto-sensei-mark.svg");

export type ShellWords = { skip: string; nav: SiteNavData; footer: SiteFooterData };

export async function shellWords(locale: Locale): Promise<ShellWords> {
  const [common, nav, footer] = await Promise.all([
    loadMessages(locale, "common"),
    siteNavData(locale),
    siteFooterData(locale),
  ]);
  return { skip: common.skipToContent, nav, footer };
}

// This page in each language it is published in, as the footer's picker lists them.
export type PageLanguage = { locale: Locale; href: string };

function Brand({ href }: { href: string }) {
  return (
    <a href={href}>
      <img src={LOGO_SRC} alt="" width="36" height="36" />
      {BRAND.name}
    </a>
  );
}

// The job board's bar (site-v2/site-nav-menu.tsx) as one nav: on a phone the menu button opens the same links
// as a panel (src/lean/client/a.ts), which also gives the button its aria-expanded and aria-controls. Signed in
// (the otto_si hint), Sign in hides and the resume button becomes Dashboard (its data-d label).
function Header({ nav }: { nav: SiteNavData }) {
  return (
    <header id="hd">
      <div>
        <Brand href={nav.home} />
        <div id="mn">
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

// A whole lean page: the head, then the public frame (site-v2/site-frame.tsx) around the page's <main> content.
// data-r is the page's route template for analytics, as routeTemplate() writes it for the App Router page.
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
