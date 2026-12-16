/** @jsxImportSource @/lean */
// The companies hub (/companies) as plain HTML: the startups hiring now, the companies with the most open jobs and
// the hiring systems they use, from the day's company list, printed by the ISR route handler in
// src/app/[lang]/(marketing)/companies/route.ts (docs/page-weight/architecture.md, "D" pages). The output depends
// only on the list and the language, so an unchanged list prints the same bytes.
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor, type Format } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizedPath, localizer, type Localize } from "@/i18n/pages";
import { isPublished, publishedLocales, publishedPages } from "@/i18n/publish";
import { appUrl } from "@/lib/env";
import { lettersOf } from "@/lib/job-feed/company-directory";
import type { CompanyEntry } from "@/lib/job-feed/public-pages";
import { cityName } from "@/lib/job-feed/public-pages-load";
import { SOURCE_INFO } from "@/lib/job-feed/sources";
import { BOARD_SOURCES, type JobSourceId } from "@/lib/job-feed/types";
import { breadcrumbJsonLd } from "@/lib/seo-pages/json-ld";
import { isAtsId } from "@/lib/seo-pages/ats";
import { SEO_PATHS, atsPath, companyPath } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import type { LeanPageResult } from "./company";
import { LetterLinks } from "./company-directory";
import type { JobWords } from "./job-rows";
import { Crumbs, Related } from "./guide-parts";
import { Intro, Section, Tallies, jobRelated } from "./list-parts";
import { renderNotFound } from "./not-found";

const PATH = SEO_PATHS.companies;
const LIMITS = { startups: 40, most: 60 } as const;

// The App Router route this page replaced, as routeTemplate() names it for analytics.
export function companiesRoute(locale: Locale): string {
  return locale === "en" ? PATH : `/[lang]${PATH}`;
}

const isBoard = (source: JobSourceId) => (BOARD_SOURCES as readonly string[]).includes(source);

// How many companies hire with each system, the most first.
function bySystem(companies: readonly CompanyEntry[]): { source: JobSourceId; n: number }[] {
  const counts = new Map<JobSourceId, number>();
  for (const company of companies) {
    const source = company.sources[0];
    // Feeds are job sites, not a company's own hiring system.
    if (source && isBoard(source)) counts.set(source, (counts.get(source) ?? 0) + 1);
  }
  return [...counts]
    .map(([source, n]) => ({ source, n }))
    .sort((a, b) => b.n - a.n || a.source.localeCompare(b.source));
}

// Companies as a plain table: name, open jobs, main city and hiring system; phones keep the first two (site.css).
function CompanyTable({
  companies,
  t,
  format,
  href,
  caption,
}: {
  companies: readonly CompanyEntry[];
  t: JobWords;
  format: Format;
  href: Localize;
  caption: string;
}): Html {
  const { columns } = t.companies;
  return (
    <div class="tx">
      <table class="ctb">
        <caption class="sr">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{columns.company}</th>
            <th scope="col">{columns.jobs}</th>
            <th scope="col">{columns.city}</th>
            <th scope="col">{columns.system}</th>
          </tr>
        </thead>
        <tbody>
          {companies.map((company) => (
            <tr>
              <th scope="row">
                <a href={href(companyPath(company.slug))}>{company.name}</a>
                {company.yc ? <b>{fmt(t.card.yc, { batch: company.yc })}</b> : null}
              </th>
              <td>{format.number(company.jobs)}</td>
              <td>{cityName(company.city) ?? ""}</td>
              <td>{company.sources[0] ? SOURCE_INFO[company.sources[0]].name : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// The hub; with no read (only during `next build`, keptRead) it shows its empty list.
export async function renderCompaniesHub(
  locale: Locale,
  list: { companies: readonly CompanyEntry[] } | null,
  assets: LeanAssets,
): Promise<string> {
  const [t, product, words, locales, published] = await Promise.all([
    loadMessages(locale, "jobPages"),
    loadMessages(locale, "product"),
    shellWords(locale),
    publishedLocales(PATH),
    publishedPages(locale),
  ]);
  const href = localizer(locale, published);
  const format = formatFor(locale);
  const companies = list?.companies ?? [];
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: t.meta.companiesTitle,
      description: format.plural(t.meta.companiesDescription, companies.length),
      path: PATH,
      locale,
      locales,
    }),
  );
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.companiesCrumb, path: href(PATH) },
  ];
  const startups = companies.filter((company) => company.startup).slice(0, LIMITS.startups);
  const most = companies.slice(0, LIMITS.most);

  const main = (
    <div class="co">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Intro eyebrow={t.companies.eyebrow} title={t.companies.title} em={t.companies.titleEm}>
        <p>
          {companies.length > 0
            ? format.plural(t.companies.intro, companies.length)
            : t.companies.introNone}
        </p>
        <p>{t.companies.introTail}</p>
      </Intro>
      {companies.length > 0 ? (
        <Fragment>
          {startups.length > 0 ? (
            <Section id="startups-title" title={t.companies.startups}>
              <CompanyTable
                companies={startups}
                t={t}
                format={format}
                href={href}
                caption={t.companies.startups}
              />
              <p class="m">
                <a href={href(SEO_PATHS.startupJobs)}>{t.related.startupJobs.title}</a>
              </p>
            </Section>
          ) : null}
          <Section id="most-title" title={t.companies.most}>
            <CompanyTable
              companies={most}
              t={t}
              format={format}
              href={href}
              caption={t.companies.most}
            />
          </Section>
          <Section id="az-title" title={t.directory.all}>
            <LetterLinks
              t={t}
              href={href}
              letters={new Set(lettersOf(companies.map((company) => company.slug)))}
            />
          </Section>
          <Section id="systems-title" title={t.companies.systems}>
            <Tallies
              rows={bySystem(companies).map(({ source, n }) => ({
                label: isAtsId(source) ? (
                  <a href={href(atsPath(source))}>{SOURCE_INFO[source].name}</a>
                ) : (
                  SOURCE_INFO[source].name
                ),
                meta: format.plural(t.companies.systemCount, n),
              }))}
            />
          </Section>
        </Fragment>
      ) : (
        <p class="u">{t.unavailable}</p>
      )}
      <Related
        title={t.related.title}
        links={jobRelated(t, href, ["startupJobs", "ats", "jobMatch"])}
      />
    </div>
  );

  return Document({
    locale,
    head: headTags({
      meta: metadata,
      assets,
      jsonLd: [breadcrumbJsonLd(crumbs, appUrl(), locale)],
    }),
    route: companiesRoute(locale),
    words,
    languages: locales.map((other) => ({ locale: other, href: localizedPath(other, PATH) })),
    children: main,
  });
}

export type CompaniesReader = () => Promise<{ companies: readonly CompanyEntry[] } | null>;

// What the hub's route handler answers for /<lang>/companies: a 404 in a language that doesn't publish it (route
// handlers get no layouts, so the check is here, before the read). A failed read throws (keptRead), so ISR keeps
// serving the last good page.
export async function companiesHubFor(
  segment: string,
  read: CompaniesReader,
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const found = localeFromSegment(segment);
  const locale = isEnabledLocale(found) ? found : "en";
  if (!isEnabledLocale(found) || !(await isPublished(found, PATH)))
    return {
      status: 404,
      html: await renderNotFound(locale, companiesRoute(locale), assets),
      noindex: true,
    };
  return {
    status: 200,
    html: await renderCompaniesHub(found, await read(), assets),
    noindex: false,
  };
}
