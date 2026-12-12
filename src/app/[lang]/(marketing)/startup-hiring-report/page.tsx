import type { Metadata } from "next";
import type { ReactNode } from "react";
import { IntentLink } from "@/components/site/intent-link";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { siteButton } from "@/components/site-v2/button";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { getLocalize, localizedMetadata } from "@/i18n/publish";
import { getFormat, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { countryName } from "@/lib/eligibility/places";
import {
  indexable,
  keptRead,
  loadHiringReport,
  loadStartupHub,
  startupFacets,
} from "@/lib/job-feed/public-pages-load";
import { FAMILY_SLUGS } from "@/lib/job-feed/public-pages";
import { ROLE_FAMILIES } from "@/lib/job-feed/types";
import {
  cityLabel,
  type DatedReport,
  isoDay,
  reportAt,
  reportCitation,
  reportDate,
  reportMonth,
  sharePercent,
} from "@/lib/seo-pages/hiring-report";
import { datasetJsonLd } from "@/lib/seo-pages/json-ld";
import {
  blogPath,
  companyPath,
  HIRING_REPORT_CSV_PATH,
  SEO_PATHS,
  startupFacetPath,
} from "@/lib/seo-pages/paths";
import { CopyButton } from "../blog/_components/copy-button";
import { displayItalic } from "../_components/display-italic";
import {
  Breadcrumbs,
  PAGE_CLASSES,
  PageIntro,
  RelatedLinks,
  TEXT_CLASSES,
} from "../ats/_components/guide-parts";
import { Section, StatCells } from "../startup-jobs/_components/job-parts";
import {
  citationClass,
  Findings,
  MethodList,
  percentText,
  ReportTable,
  type ReportRow,
} from "./_components/report-parts";

// Kept a day: its data changes once a day, and hourly rebuilds only cost CPU and invocations on the free plan.
// The ingest drops it with the jobs cache (public-cache.ts), and a failed read throws, so Next keeps the last
// good page and reads again on the next visit. During `next build` a failed read shows the empty state
// instead (keptRead), until the daily run drops the jobs cache.
export const revalidate = 86400;

const PATH = SEO_PATHS.hiringReport;
const DAY_MS = 24 * 60 * 60 * 1_000;
const WINDOW_DAYS = 90;

type Words = Messages["hiringReport"];
type JobWords = Messages["jobPages"];

function metaDescription(t: Words, report: DatedReport | null, format: Format) {
  if (!report || report.startups.total === 0) return t.meta.descriptionNone;
  return format.plural(t.meta.description, report.startups.companies, {
    jobs: format.number(report.startups.total),
    date: reportDate(report.builtAt),
  });
}

export async function generateMetadata(): Promise<Metadata> {
  const [t, format, report] = await Promise.all([
    getMessages("hiringReport"),
    getFormat(),
    loadHiringReport().then(keptRead),
  ]);
  return localizedMetadata({
    title: fmt(t.meta.title, { month: reportMonth(reportAt(report)) }),
    description: metaDescription(t, report, format),
    path: PATH,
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

export default async function StartupHiringReportPage() {
  const [t, jobs, product, format, href, report, hub] = await Promise.all([
    getMessages("hiringReport"),
    getMessages("jobPages"),
    getMessages("product"),
    getFormat(),
    getLocalize(),
    loadHiringReport().then(keptRead),
    loadStartupHub().then(keptRead),
  ]);
  const number = (n: number) => format.number(n);
  const pct = (n: number) => format.number(n, { maximumFractionDigits: 1 });
  const builtAt = reportAt(report);
  const month = reportMonth(builtAt);
  const date = reportDate(builtAt);
  const has = report !== null && report.startups.total > 0;
  // City pages that exist today, so each city row can link its startup jobs.
  const cityPages = new Map(
    (hub ? startupFacets(hub) : []).flatMap((facet) =>
      facet.kind === "city" && indexable(facet.n) ? [[facet.city, facet.slug] as const] : [],
    ),
  );
  const columns = t.columns;
  const link = (path: string, text: string) => (
    <IntentLink
      href={href(path)}
      className="rounded-sm text-ink underline decoration-(--line-2) underline-offset-4 transition-colors hover:decoration-ink"
    >
      {text}
    </IntentLink>
  );

  return (
    <div className={PAGE_CLASSES}>
      <Breadcrumbs
        label={product.common.breadcrumb}
        crumbs={[
          { name: product.common.home, path: href(ROUTES.home) },
          { name: jobs.crumb, path: href(SEO_PATHS.startupJobs) },
          { name: t.crumb, path: PATH },
        ]}
      />
      <PageIntro
        eyebrow={t.intro.eyebrow}
        title={
          <>
            {t.intro.title} <em className={displayItalic.className}>{month}</em>
          </>
        }
      >
        <p>{has ? format.plural(t.intro.text, report.boards, { date }) : t.intro.none}</p>
        {has ? (
          <p className="text-sm/6 text-subtle">
            <time dateTime={isoDay(builtAt)}>{fmt(t.intro.asOf, { date })}</time>
          </p>
        ) : null}
      </PageIntro>

      {has ? (
        <ReportBody
          t={t}
          jobs={jobs}
          report={report}
          format={format}
          number={number}
          pct={pct}
          link={link}
          cityPages={cityPages}
          columns={columns}
        />
      ) : (
        <p className={`${TEXT_CLASSES} mx-auto mt-12 text-center`}>{jobs.unavailable}</p>
      )}

      <Section id="method" title={t.method.title}>
        <MethodList
          items={(["source", "startup", "window", "dedupe", "fields", "limits"] as const).map(
            (key) => ({
              title: t.method[key].title,
              text: t.method[key].text,
            }),
          )}
        />
      </Section>

      <RelatedLinks
        className="mt-24 sm:mt-32"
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
}

function ReportBody({
  t,
  jobs,
  report,
  format,
  number,
  pct,
  link,
  cityPages,
  columns,
}: {
  t: Words;
  jobs: JobWords;
  report: DatedReport;
  format: Format;
  number: (n: number) => string;
  pct: (n: number) => string;
  link: (path: string, text: string) => ReactNode;
  cityPages: ReadonlyMap<number, string>;
  columns: Words["columns"];
}) {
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
    {
      key: "jobs",
      label: t.compare.jobs,
      values: [number(startups.total), number(others.total)],
    },
    {
      key: "companies",
      label: t.compare.companies,
      values: [number(startups.companies), number(others.companies)],
    },
    { key: "remote", label: t.compare.remote, values: both((side) => side.remote) },
    { key: "new", label: t.compare.newWeek, values: both((side) => side.newWeek) },
    ...compareFamilies.map((family) => ({
      key: family,
      label: fmt(t.compare.family, { family: jobs.families[family] }),
      values: both((side) => familyOf(side, family)),
    })),
  ];
  const from = isoDay(report.builtAt - WINDOW_DAYS * DAY_MS);
  return (
    <>
      <JsonLd
        data={datasetJsonLd(
          {
            name: fmt(t.meta.title, { month: reportMonth(report.builtAt) }),
            description: metaDescription(t, report, format),
            path: SEO_PATHS.hiringReport,
            csvPath: HIRING_REPORT_CSV_PATH,
            dateModified: isoDay(report.builtAt),
            from,
            variables: [
              t.stats.jobs,
              t.stats.companies,
              columns.share,
              t.families.title,
              t.cities.title,
              t.countries.title,
              t.levels.title,
              t.stats.remote,
            ],
            keywords: [
              "startup jobs",
              "startup hiring",
              "tech jobs",
              "Y Combinator",
              "remote jobs",
            ],
          },
          appUrl(),
        )}
      />
      <StatCells
        label={t.stats.label}
        stats={[
          { label: t.stats.jobs, value: number(total) },
          { label: t.stats.companies, value: number(startups.companies) },
          { label: t.stats.remote, value: percentText(format, share(startups.remote)) },
          { label: t.stats.newWeek, value: number(startups.newWeek) },
        ]}
      />

      <Section id="findings-title" title={t.findings.title}>
        <Findings items={findings(t, jobs, report, format)} />
      </Section>

      <Section
        id="companies-title"
        title={format.plural(t.companies.title, report.companies.length)}
        intro={<p>{t.companies.intro}</p>}
      >
        <ReportTable
          caption={format.plural(t.companies.title, report.companies.length)}
          head={[columns.startup, columns.jobs]}
          ranked
          format={format}
          rows={report.companies.map((company) => ({
            key: company.slug,
            label: link(companyPath(company.slug), company.name),
            note: company.yc ? fmt(t.yc.batch, { batch: company.yc }) : undefined,
            values: [number(company.n)],
          }))}
        />
      </Section>

      <Section
        id="roles-title"
        title={t.families.title}
        intro={
          <p>
            {unsorted > 0
              ? fmt(t.families.intro, { count: number(unsorted) })
              : t.families.introAll}
          </p>
        }
      >
        <ReportTable
          caption={t.families.title}
          head={[columns.role, columns.jobs]}
          shareHead={columns.share}
          format={format}
          rows={startups.families.map((tally) => ({
            key: tally.key,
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
              key: "yc",
              label: link(startupFacetPath("yc"), t.yc.yc),
              values: [number(startups.yc), number(startups.ycCompanies)],
              share: share(startups.yc),
            },
            {
              key: "other",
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
          intro={<p>{fmt(t.cities.intro, { percent: pct(share(startups.withCity)) })}</p>}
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
                  key: tally.key,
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
        <Section id="countries-title" title={t.countries.title} intro={<p>{t.countries.intro}</p>}>
          <ReportTable
            caption={t.countries.title}
            head={[columns.country, columns.jobs]}
            shareHead={columns.share}
            format={format}
            rows={report.countries.map((tally) => ({
              key: tally.key,
              label: countryName(tally.key),
              values: [number(tally.n)],
              share: share(tally.n),
            }))}
          />
        </Section>
      ) : null}

      <Section id="levels-title" title={t.levels.title} intro={<p>{t.levels.intro}</p>}>
        <ReportTable
          caption={t.levels.title}
          head={[columns.level, columns.jobs]}
          shareHead={columns.share}
          format={format}
          rows={startups.levels.map((tally) => ({
            key: tally.key,
            label: t.levels.names[tally.key],
            values: [number(tally.n)],
            share: share(tally.n),
          }))}
        />
      </Section>

      <Section id="compare-title" title={t.compare.title} intro={<p>{t.compare.intro}</p>}>
        <ReportTable
          caption={t.compare.title}
          head={[columns.measure, columns.startups, columns.others]}
          format={format}
          rows={compareRows}
        />
      </Section>

      <Section id="cite-title" title={t.cite.title} intro={<p>{t.cite.text}</p>}>
        <figure className="flex max-w-3xl flex-col gap-4">
          <figcaption className="font-mono text-[11.5px]/[1.2] tracking-[0.08em] text-subtle uppercase">
            {t.cite.label}
          </figcaption>
          <blockquote className={citationClass}>{reportCitation(report)}</blockquote>
          <div className="flex flex-wrap items-center gap-3">
            <CopyButton
              text={reportCitation(report)}
              label={t.cite.copy}
              copiedLabel={t.cite.copied}
              what={t.cite.copyWhat}
              className="bg-surface"
            />
            <a
              href={HIRING_REPORT_CSV_PATH}
              download
              className={siteButton({ variant: "ghost", size: "sm", className: "bg-surface" })}
            >
              {t.cite.csv}
            </a>
            <span className="text-sm/6 text-subtle">{t.cite.csvNote}</span>
          </div>
        </figure>
      </Section>
    </>
  );
}
