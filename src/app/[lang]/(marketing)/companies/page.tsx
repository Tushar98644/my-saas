import type { Metadata } from "next";
import { IntentLink } from "@/components/site/intent-link";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { getLocalize, localizedMetadata } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import type { CompanyEntry } from "@/lib/job-feed/public-pages";
import { keptRead, loadCompanies } from "@/lib/job-feed/public-pages-load";
import { SOURCE_INFO } from "@/lib/job-feed/sources";
import { BOARD_SOURCES, type JobSourceId } from "@/lib/job-feed/types";
import { isAtsId } from "@/lib/seo-pages/ats";
import { pageListJsonLd } from "@/lib/seo-pages/json-ld";
import { SEO_PATHS, atsPath, companyPath } from "@/lib/seo-pages/paths";
import { displayItalic } from "../_components/display-italic";
import {
  Breadcrumbs,
  LINK_CLASSES,
  PAGE_CLASSES,
  PageIntro,
  RelatedLinks,
  TEXT_CLASSES,
} from "../ats/_components/guide-parts";
import { jobRelated } from "../startup-jobs/_components/copy";
import { Section } from "../startup-jobs/_components/job-parts";
import { CompanyTable } from "./_components/company-table";

// Kept a day: its data changes once a day, and hourly rebuilds only cost CPU and invocations on the free plan.
// The ingest drops it with the jobs cache (public-cache.ts), and a failed read throws, so Next keeps the last
// good page and reads again on the next visit. During `next build` a failed read shows the empty list
// instead (keptRead), until the daily run drops the jobs cache.
export const revalidate = 86400;

const PATH = SEO_PATHS.companies;
const LIMITS = { startups: 40, most: 60 } as const;

export async function generateMetadata(): Promise<Metadata> {
  const [t, format, read] = await Promise.all([
    getMessages("jobPages"),
    getFormat(),
    loadCompanies(),
  ]);
  return localizedMetadata({
    title: t.meta.companiesTitle,
    description: format.plural(t.meta.companiesDescription, keptRead(read)?.companies.length ?? 0),
    path: PATH,
  });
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

export default async function CompaniesPage() {
  const [t, product, format, locale, href, read] = await Promise.all([
    getMessages("jobPages"),
    getMessages("product"),
    getFormat(),
    getLocale(),
    getLocalize(),
    loadCompanies(),
  ]);
  const companies = keptRead(read)?.companies ?? [];
  const startups = companies.filter((company) => company.startup).slice(0, LIMITS.startups);
  const most = companies.slice(0, LIMITS.most);
  const listed = [...new Map([...startups, ...most].map((c) => [c.slug, c])).values()];
  return (
    <div className={PAGE_CLASSES}>
      <Breadcrumbs
        language={locale}
        label={product.common.breadcrumb}
        crumbs={[
          { name: product.common.home, path: href(ROUTES.home) },
          { name: t.companiesCrumb, path: href(PATH) },
        ]}
      />
      <PageIntro
        eyebrow={t.companies.eyebrow}
        title={
          <>
            {t.companies.title} <em className={displayItalic.className}>{t.companies.titleEm}</em>
          </>
        }
      >
        <p>
          {companies.length > 0
            ? format.plural(t.companies.intro, companies.length)
            : t.companies.introNone}
        </p>
        <p>{t.companies.introTail}</p>
      </PageIntro>

      {companies.length > 0 ? (
        <>
          <JsonLd
            data={pageListJsonLd(
              t.meta.companiesTitle,
              PATH,
              listed.map((company) => ({ name: company.name, path: companyPath(company.slug) })),
              appUrl(),
              locale,
            )}
          />
          {startups.length > 0 ? (
            <Section id="startups-title" title={t.companies.startups}>
              <CompanyTable
                companies={startups}
                t={t}
                format={format}
                href={href}
                caption={t.companies.startups}
              />
              <p className="mt-6">
                <IntentLink href={href(SEO_PATHS.startupJobs)} className={LINK_CLASSES}>
                  {t.related.startupJobs.title}
                </IntentLink>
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

          <Section id="systems-title" title={t.companies.systems}>
            <ul role="list" className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {bySystem(companies).map(({ source, n }) => (
                <li
                  key={source}
                  className="flex items-baseline justify-between gap-4 border-b border-border py-3 text-[15px]/6"
                >
                  {isAtsId(source) ? (
                    <IntentLink href={href(atsPath(source))} className={LINK_CLASSES}>
                      {SOURCE_INFO[source].name}
                    </IntentLink>
                  ) : (
                    <span className="text-ink">{SOURCE_INFO[source].name}</span>
                  )}
                  <span className="text-subtle tabular-nums">
                    {format.plural(t.companies.systemCount, n)}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        </>
      ) : (
        <p className={`${TEXT_CLASSES} mx-auto mt-12 text-center`}>{t.unavailable}</p>
      )}

      <RelatedLinks
        className="mt-24 sm:mt-32"
        title={t.related.title}
        links={jobRelated(t, href, ["startupJobs", "ats", "jobMatch"])}
      />
    </div>
  );
}
