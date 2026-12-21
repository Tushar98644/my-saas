/** @jsxImportSource @/lean */
// The startup hiring report (/startup-hiring-report, English only) as plain HTML: the numbers, tables, findings and
// citation of the App Router page it replaced, printed from the day's report by the ISR route handler in
// src/app/[lang]/(marketing)/startup-hiring-report/route.ts (docs/page-weight/architecture.md, "D" pages). The
// citation's copy button is the page's own script (src/lean/client/copy.ts). The output depends only on the
// reads and the language, so an unchanged report prints the same bytes.
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor, type Format } from "@/i18n/intl";
import { loadMessages, type Messages } from "@/i18n/messages";
import { localizedPath } from "@/i18n/pages";
import { isPublished, publishedLocales, publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/content/kept";
import { appUrl } from "@/lib/env";
import { countryName } from "@/features/eligibility/lib/places";
import { indexable, startupFacets } from "@/features/jobs/lib/feed/public-pages-load";
import { FAMILY_SLUGS, type StartupSlice } from "@/features/jobs/lib/feed/public-pages";
import type { ROLE_FAMILIES } from "@/features/jobs/lib/feed/types";
import {
  cityLabel,
  type DatedReport,
  isoDay,
  reportAt,
  reportCitation,
  reportDate,
  reportMonth,
  sharePercent,
} from "@/content/hiring-report";
import { breadcrumbJsonLd, datasetJsonLd } from "@/content/json-ld";
import {
  blogPath,
  companyPath,
  companyViewPath,
  HIRING_REPORT_CSV_PATH,
  SEO_PATHS,
  startupFacetPath,
} from "@/content/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Child, type Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import type { LeanPageResult } from "./company";
import { Crumbs, Related } from "./guide-parts";
import { Intro, Section, Stats } from "./list-parts";
import { renderNotFound } from "./not-found";

const PATH = SEO_PATHS.hiringReport;
const DAY_MS = 24 * 60 * 60 * 1_000;
const WINDOW_DAYS = 90;

type Words = Messages["hiringReport"];
type JobWords = Messages["jobPages"];

// The App Router route this page replaced, as routeTemplate() names it for analytics.
export function hiringReportRoute(locale: Locale): string {
  return locale === "en" ? PATH : `/[lang]${PATH}`;
}

const percentText = (format: Format, value: number) =>
  `${format.number(value, { maximumFractionDigits: 1 })}%`;

function metaDescription(t: Words, report: DatedReport | null, format: Format) {
  if (!report || report.startups.total === 0) return t.meta.descriptionNone;
  return format.plural(t.meta.description, report.startups.companies, {
    jobs: format.number(report.startups.total),
    date: reportDate(report.builtAt),
  });
}

// Sentences a writer can quote as they stand, each from one number on the page.
function findings(t: Words, jobs: JobWords, report: DatedReport, format: Format): string[] {
  const { startups, others } = report;
  const pct = (part: number, whole: number) =>
    format.number(sharePercent(part, whole), { maximumFractionDigits: 1 });
  const out: string[] = [];
  const family = startups.families[0];
  if (family)
    out.push(
      format.plural(t.findings.family, family.n, {
        family: jobs.families[family.key],
        percent: pct(family.n, startups.total),
      }),
    );
  out.push(
    fmt(t.findings.remote, {
      percent: pct(startups.remote, startups.total),
      others: pct(others.remote, others.total),
    }),
  );
  if (startups.yc > 0)
    out.push(
      format.plural(t.findings.yc, startups.ycCompanies, {
        percent: pct(startups.yc, startups.total),
        jobs: format.number(startups.yc),
      }),
    );
  const top = report.cities[0];
  const city = top ? cityLabel(top.key) : null;
  if (top && city) out.push(format.plural(t.findings.city, top.n, { city: city.city }));
  const company = report.companies[0];
  if (company)
    out.push(fmt(t.findings.company, { company: company.name, count: format.number(company.n) }));
  out.push(
    format.plural(t.findings.newWeek, startups.newWeek, {
      percent: pct(startups.newWeek, startups.total),
    }),
  );
  return out;
}

type ReportRow = {
  label: Child;
  // Small mono text after the label, such as a YC batch.
  note?: string;
  values: readonly string[];
  // Percent of the table's base, drawn as a bar scaled to the table's largest share.
  share?: number;
};

// A hairline table: the label, its counts right-aligned, then the share as a bar with its number beside it.
function ReportTable({
  caption,
  head,
  rows,
  format,
  ranked = false,
  shareHead,
}: {
  caption: string;
  head: readonly string[];
  rows: readonly ReportRow[];
  format: Format;
  ranked?: boolean;
  shareHead?: string;
}): Html {
  const top = Math.max(0, ...rows.map((row) => row.share ?? 0));
  const [labelHead, ...valueHeads] = head;
  // Two decimals draw the same bar as the full number.
  const width = (share: number) =>
    `width:${top > 0 ? Math.round((share / top) * 10_000) / 100 : 0}%`;
  return (
    <div class="tx rt">
      <table class={ranked ? "rk" : undefined}>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {ranked ? <th scope="col">#</th> : null}
            <th scope="col">{labelHead}</th>
            {valueHeads.map((name) => (
              <th scope="col">{name}</th>
            ))}
            {shareHead ? <th scope="col">{shareHead}</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr>
              {ranked ? <td>{index + 1}</td> : null}
              <th scope="row">
                {row.label}
                {row.note ? <b>{row.note}</b> : null}
              </th>
              {row.values.map((value) => (
                <td>{value}</td>
              ))}
              {shareHead ? (
                <td>
                  <span>
                    <i>
                      <i style={width(row.share ?? 0)}></i>
                    </i>
                    <span>{percentText(format, row.share ?? 0)}</span>
                  </span>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReportBody({
  t,
  jobs,
  report,
  format,
  link,
  cityPages,
}: {
  t: Words;
  jobs: JobWords;
  report: DatedReport;
  format: Format;
  link: (path: string, text: string) => Html;
  cityPages: ReadonlyMap<number, string>;
}): Html {
  const number = (n: number) => format.number(n);
  const pct = (n: number) => format.number(n, { maximumFractionDigits: 1 });
  const columns = t.columns;
  const { startups, others } = report;
  const total = startups.total;
  const share = (n: number) => sharePercent(n, total);
  const unsorted = total - startups.families.reduce((sum, tally) => sum + tally.n, 0);
  const familyOf = (side: typeof others, key: (typeof ROLE_FAMILIES)[number]) =>
    side.families.find((tally) => tally.key === key)?.n ?? 0;
  const compareFamilies = startups.families.slice(0, 6).map((tally) => tally.key);
  const both = (part: (side: typeof others) => number): string[] => [
    percentText(format, sharePercent(part(startups), startups.total)),
    percentText(format, sharePercent(part(others), others.total)),
  ];
  const compareRows: ReportRow[] = [
    { label: t.compare.jobs, values: [number(startups.total), number(others.total)] },
    {
      label: t.compare.companies,
      values: [number(startups.companies), number(others.companies)],
    },
    { label: t.compare.remote, values: both((side) => side.remote) },
    { label: t.compare.newWeek, values: both((side) => side.newWeek) },
    ...compareFamilies.map((family) => ({
      label: fmt(t.compare.family, { family: jobs.families[family] }),
      values: both((side) => familyOf(side, family)),
    })),
  ];
  const citation = reportCitation(report);
  return (
    <Fragment>
      <Stats
        label={t.stats.label}
        stats={[
          { label: t.stats.jobs, value: number(total) },
          { label: t.stats.companies, value: number(startups.companies) },
          { label: t.stats.remote, value: percentText(format, share(startups.remote)) },
          { label: t.stats.newWeek, value: number(startups.newWeek) },
        ]}
      />
      <Section id="findings-title" title={t.findings.title}>
        <ol role="list" class="fd">
          {findings(t, jobs, report, format).map((item) => (
            <li>{item}</li>
          ))}
        </ol>
      </Section>
      <Section
        id="companies-title"
        title={format.plural(t.companies.title, report.companies.length)}
        intro={t.companies.intro}
      >
        <ReportTable
          caption={format.plural(t.companies.title, report.companies.length)}
          head={[columns.startup, columns.jobs]}
          ranked
          format={format}
          rows={report.companies.map((company) => ({
            label: link((company.view ? companyViewPath : companyPath)(company.slug), company.name),
            note: company.yc ? fmt(t.yc.batch, { batch: company.yc }) : undefined,
            values: [number(company.n)],
          }))}
        />
      </Section>
      <Section
        id="roles-title"
        title={t.families.title}
        intro={
          unsorted > 0 ? fmt(t.families.intro, { count: number(unsorted) }) : t.families.introAll
        }
      >
        <ReportTable
          caption={t.families.title}
          head={[columns.role, columns.jobs]}
          shareHead={columns.share}
          format={format}
          rows={startups.families.map((tally) => ({
            label: link(startupFacetPath(FAMILY_SLUGS[tally.key]), jobs.families[tally.key]),
            values: [number(tally.n)],
            share: share(tally.n),
          }))}
        />
      </Section>
      <Section id="yc-title" title={t.yc.title}>
        <ReportTable
          caption={t.yc.title}
          head={[columns.group, columns.jobs, columns.companies]}
          shareHead={columns.share}
          format={format}
          rows={[
            {
              label: link(startupFacetPath("yc"), t.yc.yc),
              values: [number(startups.yc), number(startups.ycCompanies)],
              share: share(startups.yc),
            },
            {
              label: t.yc.other,
              values: [
                number(total - startups.yc),
                number(startups.companies - startups.ycCompanies),
              ],
              share: share(total - startups.yc),
            },
          ]}
        />
      </Section>
      {report.cities.length > 0 ? (
        <Section
          id="cities-title"
          title={t.cities.title}
          intro={fmt(t.cities.intro, { percent: pct(share(startups.withCity)) })}
        >
          <ReportTable
            caption={t.cities.title}
            head={[columns.city, columns.country, columns.jobs]}
            shareHead={columns.share}
            format={format}
            rows={report.cities.flatMap((tally) => {
              const place = cityLabel(tally.key);
              if (!place) return [];
              const slug = cityPages.get(tally.key);
              return [
                {
                  label: slug ? link(startupFacetPath(slug), place.city) : place.city,
                  values: [place.country, number(tally.n)],
                  share: share(tally.n),
                },
              ];
            })}
          />
        </Section>
      ) : null}
      {report.countries.length > 0 ? (
        <Section id="countries-title" title={t.countries.title} intro={t.countries.intro}>
          <ReportTable
            caption={t.countries.title}
            head={[columns.country, columns.jobs]}
            shareHead={columns.share}
            format={format}
            rows={report.countries.map((tally) => ({
              label: countryName(tally.key),
              values: [number(tally.n)],
              share: share(tally.n),
            }))}
          />
        </Section>
      ) : null}
      <Section id="levels-title" title={t.levels.title} intro={t.levels.intro}>
        <ReportTable
          caption={t.levels.title}
          head={[columns.level, columns.jobs]}
          shareHead={columns.share}
          format={format}
          rows={startups.levels.map((tally) => ({
            label: t.levels.names[tally.key],
            values: [number(tally.n)],
            share: share(tally.n),
          }))}
        />
      </Section>
      <Section id="compare-title" title={t.compare.title} intro={t.compare.intro}>
        <ReportTable
          caption={t.compare.title}
          head={[columns.measure, columns.startups, columns.others]}
          format={format}
          rows={compareRows}
        />
      </Section>
      <Section id="cite-title" title={t.cite.title} intro={t.cite.text}>
        <figure class="cf">
          <figcaption>{t.cite.label}</figcaption>
          <blockquote>{citation}</blockquote>
          <div>
            <button type="button" class="b g" data-k={t.cite.copied}>
              <span aria-live="polite">{t.cite.copy}</span>
            </button>
            <a href={HIRING_REPORT_CSV_PATH} download class="b g">
              {t.cite.csv}
            </a>
            <span>{t.cite.csvNote}</span>
          </div>
        </figure>
      </Section>
    </Fragment>
  );
}

// The report; with no read (only during `next build`, keptRead) it shows its empty state. The hub's read gives
// the city pages that exist today, so each city row can link its startup jobs.
export async function renderHiringReport(
  locale: Locale,
  report: DatedReport | null,
  hub: StartupSlice | null,
  assets: LeanAssets,
): Promise<string> {
  const [t, jobs, product, words, locales, published] = await Promise.all([
    loadMessages(locale, "hiringReport"),
    loadMessages(locale, "jobPages"),
    loadMessages(locale, "product"),
    shellWords(locale),
    publishedLocales(PATH),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
  const format = formatFor(locale);
  const builtAt = reportAt(report);
  const month = reportMonth(builtAt);
  const date = reportDate(builtAt);
  const has = report !== null && report.startups.total > 0;
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: fmt(t.meta.title, { month }),
      description: metaDescription(t, report, format),
      path: PATH,
      locale,
      locales,
    }),
  );
  // No language on the trail's JSON-LD, as the App Router page printed it.
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: jobs.crumb, path: href(SEO_PATHS.startupJobs) },
    { name: t.crumb, path: PATH },
  ];
  const cityPages = new Map(
    (hub ? startupFacets(hub) : []).flatMap((facet) =>
      facet.kind === "city" && indexable(facet.n) ? [[facet.city, facet.slug] as const] : [],
    ),
  );
  const link = (path: string, text: string) => <a href={href(path)}>{text}</a>;
  const jsonLd: object[] = [breadcrumbJsonLd(crumbs, appUrl())];
  if (has)
    jsonLd.push(
      datasetJsonLd(
        {
          name: fmt(t.meta.title, { month: reportMonth(report.builtAt) }),
          description: metaDescription(t, report, format),
          path: PATH,
          csvPath: HIRING_REPORT_CSV_PATH,
          dateModified: isoDay(report.builtAt),
          from: isoDay(report.builtAt - WINDOW_DAYS * DAY_MS),
          variables: [
            t.stats.jobs,
            t.stats.companies,
            t.columns.share,
            t.families.title,
            t.cities.title,
            t.countries.title,
            t.levels.title,
            t.stats.remote,
          ],
          keywords: ["startup jobs", "startup hiring", "tech jobs", "Y Combinator", "remote jobs"],
        },
        appUrl(),
      ),
    );

  const main = (
    <div class="co">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Intro eyebrow={t.intro.eyebrow} title={t.intro.title} em={month}>
        <p>{has ? format.plural(t.intro.text, report.boards, { date }) : t.intro.none}</p>
        {has ? (
          <p class="d">
            <time datetime={isoDay(builtAt)}>{fmt(t.intro.asOf, { date })}</time>
          </p>
        ) : null}
      </Intro>
      {has ? (
        <ReportBody
          t={t}
          jobs={jobs}
          report={report}
          format={format}
          link={link}
          cityPages={cityPages}
        />
      ) : (
        <p class="u">{jobs.unavailable}</p>
      )}
      <Section id="method" title={t.method.title}>
        <dl class="md">
          {(["source", "startup", "window", "dedupe", "fields", "limits"] as const).map((key) => (
            <div>
              <dt>{t.method[key].title}</dt>
              <dd>{t.method[key].text}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Related
        title={t.more.title}
        links={[
          {
            href: href(SEO_PATHS.startupJobs),
            title: t.more.startupJobs,
            text: t.more.startupJobsText,
          },
          { href: href(SEO_PATHS.companies), title: t.more.companies, text: t.more.companiesText },
          {
            href: blogPath("how-to-find-startup-jobs"),
            title: t.more.guide,
            text: t.more.guideText,
          },
        ]}
      />
    </div>
  );

  return Document({
    locale,
    head: headTags({
      meta: metadata,
      assets,
      scripts: has ? [assets.scripts.copy] : [],
      jsonLd,
    }),
    route: hiringReportRoute(locale),
    words,
    languages: locales.map((other) => ({ locale: other, href: localizedPath(other, PATH) })),
    children: main,
  });
}

export type ReportReader = {
  report: () => Promise<DatedReport | null>;
  hub: () => Promise<StartupSlice | null>;
};

// What the report's route handler answers for /<lang>/startup-hiring-report: a 404 in a language that doesn't
// publish it (all but English today), before any read. A failed read throws (keptRead), so ISR keeps serving
// the last good page.
export async function hiringReportFor(
  segment: string,
  read: ReportReader,
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const found = localeFromSegment(segment);
  const locale = isEnabledLocale(found) ? found : "en";
  if (!isEnabledLocale(found) || !(await isPublished(found, PATH)))
    return {
      status: 404,
      html: await renderNotFound(locale, hiringReportRoute(locale), assets),
      noindex: true,
    };
  const [report, hub] = await Promise.all([read.report(), read.hub()]);
  return {
    status: 200,
    html: await renderHiringReport(found, report, hub, assets),
    noindex: false,
  };
}
