/** @jsxImportSource @/lean */
import { ROUTES } from "@/components/site/routes";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor, type Format } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import type { Localize } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/content/kept";
import { picture } from "@/lib/assets/pictures";
import { appUrl } from "@/lib/env";
import {
  DIGITS,
  LETTERS,
  isLetter,
  isListedSystem,
  type DirectoryCompany,
  type ListedSystem,
  type SystemCompanies,
} from "@/features/jobs/lib/companies/company-directory";
import { SOURCE_INFO } from "@/features/jobs/lib/read/sources";
import { breadcrumbJsonLd } from "@/content/json-ld";
import {
  SEO_PATHS,
  atsPath,
  companyLetterPath,
  companyPath,
  systemCompaniesPath,
} from "@/content/paths";
import type { LeanAssets } from "../assets";
import { Fragment, type Html } from "../jsx-runtime";
import type { LeanPageResult } from "./company";
import { Crumbs } from "./guide-parts";
import type { JobWords } from "./job-rows";
import { jobRelated, NextPages } from "./list-parts";
import { notFoundPage, pageLocale, renderPage } from "./page";
import { Group, Head } from "./startup-parts";

const IMAGE = picture("/board/companies.avif");

const LETTER_ROUTE = "/companies/a-z/[letter]";
const SYSTEM_ROUTE = "/companies/ats/[system]";

const letterLabel = (letter: string, t: JobWords): string =>
  letter === DIGITS ? t.directory.digits : letter.toUpperCase();

function LetterLinks({
  t,
  href,
  current,
}: {
  t: JobWords;
  href: Localize;
  current?: string;
}): Html {
  return (
    <nav aria-label={t.directory.letters} class="az">
      {LETTERS.map((letter) => (
        <a href={href(companyLetterPath(letter))} aria-current={letter === current ? "page" : null}>
          {letterLabel(letter, t)}
        </a>
      ))}
    </nav>
  );
}

function CompanyRows({
  title,
  companies,
  t,
  format,
  href,
}: {
  title: string;
  companies: readonly DirectoryCompany[];
  t: JobWords;
  format: Format;
  href: Localize;
}): Html {
  return (
    <Group
      id="list-title"
      title={title}
      paint="iris"
      wide
      choices={companies.map((company) => ({
        label: company.name,
        href: href(companyPath(company.slug)),
        count: format.plural(t.directory.jobs, company.jobs),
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

async function renderDirectory(parts: PageParts, assets: LeanAssets): Promise<string> {
  const { locale, path, title, description, noindex } = parts;
  const [t, product, published] = await Promise.all([
    loadMessages(locale, "jobPages"),
    loadMessages(locale, "product"),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
  const format = formatFor(locale);
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.companiesCrumb, path: href(SEO_PATHS.companies) },
    { name: parts.crumb, path: href(path) },
  ];
  return renderPage({
    locale,
    meta: { title, description, path, noindex },
    route: parts.route,
    assets,
    jsonLd: [breadcrumbJsonLd(crumbs, appUrl(), locale)],
    main: (
      <div class="co sj">
        {parts.main({
          t,
          format,
          href,
          crumbs: <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />,
        })}
        <NextPages
          title={t.related.title}
          links={jobRelated(t, href, ["companies", "ats", "jobMatch"])}
        />
      </div>
    ),
  });
}

// A letter with no company is still a page, but kept out of search.
async function renderLetter(
  locale: Locale,
  letter: string,
  companies: readonly DirectoryCompany[],
  assets: LeanAssets,
): Promise<string> {
  const t = await loadMessages(locale, "jobPages");
  const format = formatFor(locale);
  const label = letterLabel(letter, t);
  return renderDirectory(
    {
      locale,
      path: companyLetterPath(letter),
      route: LETTER_ROUTE,
      title: fmt(t.meta.directoryTitle, { letter: label }),
      description: format.plural(t.meta.directoryDescription, companies.length, { letter: label }),
      noindex: companies.length === 0,
      crumb: `${t.directory.crumb}: ${label}`,
      main: ({ href, crumbs }) => (
        <Fragment>
          {crumbs}
          <Head title={fmt(t.directory.title, { letter: label })} image={IMAGE}>
            <p>
              {companies.length > 0
                ? format.plural(t.directory.intro, companies.length, { letter: label })
                : fmt(t.directory.none, { letter: label })}
            </p>
            <p class="hu">
              <em>{t.directory.crumb}</em>
            </p>
          </Head>
          <LetterLinks t={t} href={href} current={letter} />
          {companies.length > 0 ? (
            <CompanyRows
              title={fmt(t.directory.title, { letter: label })}
              companies={companies}
              t={t}
              format={format}
              href={href}
            />
          ) : null}
        </Fragment>
      ),
    },
    assets,
  );
}

async function renderSystemCompanies(
  locale: Locale,
  system: ListedSystem,
  list: SystemCompanies,
  assets: LeanAssets,
): Promise<string> {
  const t = await loadMessages(locale, "jobPages");
  const format = formatFor(locale);
  const name = SOURCE_INFO[system].name;
  const { companies, total } = list;
  return renderDirectory(
    {
      locale,
      path: systemCompaniesPath(system),
      route: SYSTEM_ROUTE,
      title: fmt(t.meta.systemCompaniesTitle, { system: name }),
      description: format.plural(t.meta.systemCompaniesDescription, total, { system: name }),
      noindex: companies.length === 0,
      crumb: name,
      main: ({ href, crumbs }) => (
        <Fragment>
          {crumbs}
          <Head title={fmt(t.directory.systemTitle, { system: name })} image={IMAGE}>
            <p>
              {companies.length > 0
                ? format.plural(t.directory.systemIntro, total, { system: name })
                : fmt(t.directory.systemNone, { system: name })}
            </p>
            {total > companies.length && companies.length > 0 ? (
              <p>{fmt(t.directory.systemShown, { shown: format.number(companies.length) })}</p>
            ) : null}
            <p class="hu">
              <em>{t.companies.eyebrow}</em>
              <a href={href(atsPath(system))}>{fmt(t.company.systemGuide, { system: name })}</a>
            </p>
          </Head>
          {companies.length > 0 ? (
            <CompanyRows
              title={fmt(t.directory.systemTitle, { system: name })}
              companies={companies}
              t={t}
              format={format}
              href={href}
            />
          ) : null}
          <section aria-labelledby="az-title" class="i">
            <h2 id="az-title">{t.directory.all}</h2>
            <LetterLinks t={t} href={href} />
          </section>
        </Fragment>
      ),
    },
    assets,
  );
}

// Route handlers get no layouts, so the language is checked here; a failed read throws.
export async function letterPageFor(
  segment: string,
  letter: string,
  read: (letter: string) => Promise<DirectoryCompany[]>,
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const locale = await pageLocale(segment, companyLetterPath(letter));
  if (!locale || !isLetter(letter)) return notFoundPage(segment, LETTER_ROUTE, assets);
  const companies = await read(letter);
  return {
    status: 200,
    html: await renderLetter(locale, letter, companies, assets),
    noindex: companies.length === 0,
  };
}

export async function systemCompaniesFor(
  segment: string,
  system: string,
  read: (system: ListedSystem) => Promise<SystemCompanies>,
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const locale = await pageLocale(segment, systemCompaniesPath(system));
  if (!locale || !isListedSystem(system)) return notFoundPage(segment, SYSTEM_ROUTE, assets);
  const list = await read(system);
  return {
    status: 200,
    html: await renderSystemCompanies(locale, system, list, assets),
    noindex: list.companies.length === 0,
  };
}
