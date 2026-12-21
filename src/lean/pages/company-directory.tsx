/** @jsxImportSource @/lean */
// The A to Z company directory (/companies/a-z/<letter>) and each hiring system's companies (/companies/ats/<system>)
// as plain HTML: links to every company page, so search engines find them by links and not only by the sitemap.
// Printed by the route handlers beside the company route (src/app/[lang]/(marketing)/companies/a-z and /ats), from
// one light read each (src/features/jobs/lib/feed/company-directory.ts). The output depends only on the list and the
// language, so the same list prints the same bytes.
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor, type Format } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizedPath, type Localize } from "@/i18n/pages";
import { isPublished, publishedLocales, publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/content/kept";
import { appUrl } from "@/lib/env";
import {
  DIGITS,
  LETTERS,
  isLetter,
  isListedSystem,
  type DirectoryCompany,
  type ListedSystem,
  type SystemCompanies,
} from "@/features/jobs/lib/feed/company-directory";
import { SOURCE_INFO } from "@/features/jobs/lib/feed/sources";
import { breadcrumbJsonLd } from "@/content/json-ld";
import {
  SEO_PATHS,
  atsPath,
  companyLetterPath,
  companyPath,
  systemCompaniesPath,
} from "@/content/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import type { LeanPageResult } from "./company";
import { Crumbs, Related } from "./guide-parts";
import type { JobWords } from "./job-rows";
import { Intro, Section, Tallies, jobRelated } from "./list-parts";
import { renderNotFound } from "./not-found";

// The App Router routes these pages would have, as routeTemplate() names them for analytics.
export function letterRoute(locale: Locale): string {
  const route = "/companies/a-z/[letter]";
  return locale === "en" ? route : `/[lang]${route}`;
}

function systemRoute(locale: Locale): string {
  const route = "/companies/ats/[system]";
  return locale === "en" ? route : `/[lang]${route}`;
}

const letterLabel = (letter: string, t: JobWords): string =>
  letter === DIGITS ? t.directory.digits : letter.toUpperCase();

// The letters as one line of links, the page's own one marked. Given the letters that have a company, it shows
// only those, so it never links a page with no company (noindex).
export function LetterLinks({
  t,
  href,
  letters,
  current,
}: {
  t: JobWords;
  href: Localize;
  letters: ReadonlySet<string> | null;
  current?: string;
}): Html {
  return (
    <nav aria-label={t.directory.letters}>
      <p class="az">
        {LETTERS.filter((letter) => letters === null || letters.has(letter)).map((letter) =>
          letter === current ? (
            <b aria-current="page">{letterLabel(letter, t)}</b>
          ) : (
            <a href={href(companyLetterPath(letter))}>{letterLabel(letter, t)}</a>
          ),
        )}
      </p>
    </nav>
  );
}

function CompanyRows({
  companies,
  t,
  format,
  href,
}: {
  companies: readonly DirectoryCompany[];
  t: JobWords;
  format: Format;
  href: Localize;
}): Html {
  return (
    <Tallies
      rows={companies.map((company) => ({
        label: <a href={href(companyPath(company.slug))}>{company.name}</a>,
        meta: format.plural(t.directory.jobs, company.jobs),
      }))}
    />
  );
}

type PageParts = {
  locale: Locale;
  path: string;
  route: string;
  title: string;
  description: string;
  noindex: boolean;
  crumb: string;
  main: (parts: { t: JobWords; format: Format; href: Localize; crumbs: Html }) => Html;
};

async function renderPage(parts: PageParts, assets: LeanAssets): Promise<string> {
  const { locale, path } = parts;
  const [t, product, words, locales, published] = await Promise.all([
    loadMessages(locale, "jobPages"),
    loadMessages(locale, "product"),
    shellWords(locale),
    publishedLocales(path),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
  const format = formatFor(locale);
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: parts.title,
      description: parts.description,
      path,
      locale,
      locales,
      noindex: parts.noindex,
    }),
  );
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.companiesCrumb, path: href(SEO_PATHS.companies) },
    { name: parts.crumb, path: href(path) },
  ];
  return Document({
    locale,
    head: headTags({
      meta: metadata,
      assets,
      jsonLd: [breadcrumbJsonLd(crumbs, appUrl(), locale)],
    }),
    route: parts.route,
    words,
    languages: locales.map((other) => ({ locale: other, href: localizedPath(other, path) })),
    children: (
      <div class="co">
        {parts.main({
          t,
          format,
          href,
          crumbs: <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />,
        })}
        <Related
          title={t.related.title}
          links={jobRelated(t, href, ["companies", "ats", "jobMatch"])}
        />
      </div>
    ),
  });
}

// One letter's page: every company with an open job whose name starts with it. With none it is still a page, but
// kept out of search (no link points to it: the hub and the letter line link only letters with companies).
export async function renderLetter(
  locale: Locale,
  letter: string,
  companies: readonly DirectoryCompany[],
  assets: LeanAssets,
): Promise<string> {
  const t = await loadMessages(locale, "jobPages");
  const format = formatFor(locale);
  const label = letterLabel(letter, t);
  return renderPage(
    {
      locale,
      path: companyLetterPath(letter),
      route: letterRoute(locale),
      title: fmt(t.meta.directoryTitle, { letter: label }),
      description: format.plural(t.meta.directoryDescription, companies.length, { letter: label }),
      noindex: companies.length === 0,
      crumb: `${t.directory.crumb}: ${label}`,
      main: ({ href, crumbs }) => (
        <Fragment>
          {crumbs}
          <Intro eyebrow={t.directory.crumb} title={fmt(t.directory.title, { letter: label })}>
            <p>
              {companies.length > 0
                ? format.plural(t.directory.intro, companies.length, { letter: label })
                : fmt(t.directory.none, { letter: label })}
            </p>
          </Intro>
          <LetterLinks t={t} href={href} letters={null} current={letter} />
          {companies.length > 0 ? (
            <Section id="list-title" title={fmt(t.directory.title, { letter: label })}>
              <CompanyRows companies={companies} t={t} format={format} href={href} />
            </Section>
          ) : null}
        </Fragment>
      ),
    },
    assets,
  );
}

// A hiring system's companies, the most open jobs first, up to the read's limit; every company is in the directory.
export async function renderSystemCompanies(
  locale: Locale,
  system: ListedSystem,
  list: SystemCompanies,
  assets: LeanAssets,
): Promise<string> {
  const t = await loadMessages(locale, "jobPages");
  const format = formatFor(locale);
  const name = SOURCE_INFO[system].name;
  const { companies, total } = list;
  return renderPage(
    {
      locale,
      path: systemCompaniesPath(system),
      route: systemRoute(locale),
      title: fmt(t.meta.systemCompaniesTitle, { system: name }),
      description: format.plural(t.meta.systemCompaniesDescription, total, { system: name }),
      noindex: companies.length === 0,
      crumb: name,
      main: ({ href, crumbs }) => (
        <Fragment>
          {crumbs}
          <Intro
            eyebrow={t.companies.eyebrow}
            title={fmt(t.directory.systemTitle, { system: name })}
          >
            <p>
              {companies.length > 0
                ? format.plural(t.directory.systemIntro, total, { system: name })
                : fmt(t.directory.systemNone, { system: name })}
            </p>
            <p>
              <a href={href(atsPath(system))}>{fmt(t.company.systemGuide, { system: name })}</a>
            </p>
          </Intro>
          {companies.length > 0 ? (
            <Section
              id="list-title"
              title={fmt(t.directory.systemTitle, { system: name })}
              intro={
                total > companies.length
                  ? fmt(t.directory.systemShown, { shown: format.number(companies.length) })
                  : undefined
              }
            >
              <CompanyRows companies={companies} t={t} format={format} href={href} />
            </Section>
          ) : null}
          <Section id="az-title" title={t.directory.all}>
            <LetterLinks t={t} href={href} letters={null} />
          </Section>
        </Fragment>
      ),
    },
    assets,
  );
}

async function pageLocale(segment: string, path: string): Promise<Locale | null> {
  const found = localeFromSegment(segment);
  return isEnabledLocale(found) && (await isPublished(found, path)) ? found : null;
}

async function missing(segment: string, route: (locale: Locale) => string, assets: LeanAssets) {
  const found = localeFromSegment(segment);
  const locale = isEnabledLocale(found) ? found : "en";
  return {
    status: 404 as const,
    html: await renderNotFound(locale, route(locale), assets),
    noindex: true,
  };
}

// What the letter route answers. Route handlers get no layouts, so the language and publishing checks are here,
// before the read: an unknown language or letter is a 404 without one. A failed read throws (nothing is kept).
export async function letterPageFor(
  segment: string,
  letter: string,
  read: (letter: string) => Promise<DirectoryCompany[]>,
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const locale = await pageLocale(segment, companyLetterPath(letter));
  if (!locale || !isLetter(letter)) return missing(segment, letterRoute, assets);
  const companies = await read(letter);
  return {
    status: 200,
    html: await renderLetter(locale, letter, companies, assets),
    noindex: companies.length === 0,
  };
}

// What the hiring-system route answers: a system with no company list (a remote job feed, or one the job read
// doesn't know companies by) is a 404 without a read.
export async function systemCompaniesFor(
  segment: string,
  system: string,
  read: (system: ListedSystem) => Promise<SystemCompanies>,
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const locale = await pageLocale(segment, systemCompaniesPath(system));
  if (!locale || !isListedSystem(system)) return missing(segment, systemRoute, assets);
  const list = await read(system);
  return {
    status: 200,
    html: await renderSystemCompanies(locale, system, list, assets),
    noindex: list.companies.length === 0,
  };
}
