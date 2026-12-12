import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IntentLink } from "@/components/site/intent-link";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata } from "@/i18n/publish";
import { rich } from "@/i18n/rich";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import type { CompanyPageData } from "@/lib/job-feed/company-pages";
import { companyPage } from "@/lib/job-feed/company-page-read";
import { indexable } from "@/lib/job-feed/public-pages";
import { SOURCE_INFO } from "@/lib/job-feed/sources";
import { BOARD_SOURCES, type JobSourceId } from "@/lib/job-feed/types";
import { isAtsId } from "@/lib/seo-pages/ats";
import { companyJsonLd, jobListJsonLd } from "@/lib/seo-pages/json-ld";
import { SEO_PATHS, atsPath, companyPath } from "@/lib/seo-pages/paths";
import {
  Breadcrumbs,
  ExternalLink,
  LINK_CLASSES,
  PAGE_CLASSES,
  PageIntro,
  RelatedLinks,
  TEXT_CLASSES,
} from "../../ats/_components/guide-parts";
import { jobRelated } from "../../startup-jobs/_components/copy";
import {
  countMeta,
  JobList,
  Section,
  shareText,
  StatCells,
  TallyRows,
  type JobWords,
} from "../../startup-jobs/_components/job-parts";

// Kept a day. The daily run rebuilds the rows on GitHub's runner, then drops this route (dropJobsCache in public-cache.ts); a failed read throws, so Next keeps the last good page and reads again on the next visit. Rebuilt hourly, crawlers ran a function on 9 of 10 visits (13K in 12 hours).
export const revalidate = 86400;

export function generateStaticParams(): { slug: string }[] {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

// One row, read once per request for both the page and its metadata.
async function companyFor(params: Props["params"]): Promise<CompanyPageData> {
  const { slug } = await params;
  const company = await companyPage(slug);
  if (!company) notFound();
  return company;
}

const isBoard = (source: JobSourceId) => (BOARD_SOURCES as readonly string[]).includes(source);

// A legal suffix ("Inc.", "s.r.o.") only makes the search title longer than Google shows.
const LEGAL_SUFFIX =
  /,?\s+(inc\.?|llc|l\.l\.c\.|ltd\.?|limited|gmbh|s\.r\.o\.|corp\.?|corporation|plc|ag|s\.a\.|b\.v\.|bv|pty\.? ltd\.?)$/i;

const searchName = (name: string) => name.replace(LEGAL_SUFFIX, "").trim() || name;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [company, t, format] = await Promise.all([
    companyFor(params),
    getMessages("jobPages"),
    getFormat(),
  ]);
  return localizedMetadata({
    title: fmt(t.meta.companyTitle, { company: searchName(company.name) }),
    description: format.plural(t.meta.companyDescription, company.jobs, {
      company: searchName(company.name),
    }),
    path: companyPath(company.slug),
    noindex: !indexable(company.jobs),
  });
}

// The facts behind "how to apply": its hiring system, how remote it is and where, then what to do.
function applyLines(company: CompanyPageData, t: JobWords, percentOf: (n: number) => string) {
  const source = company.source;
  const system = source ? SOURCE_INFO[source].name : null;
  const city = company.city?.name;
  const lines: string[] = [];
  if (source && system) {
    lines.push(
      fmt(isBoard(source) ? t.company.applySystem : t.company.applyFeed, {
        company: company.name,
        system,
      }),
    );
  }
  lines.push(
    company.remote + company.hybrid > 0
      ? fmt(t.company.applyRemote, {
          remote: percentOf(company.remote),
          hybrid: percentOf(company.hybrid),
        })
      : t.company.applyOnSite,
  );
  if (city) lines.push(fmt(t.company.applyCity, { city }));
  return lines;
}

export default async function CompanyPage({ params }: Props) {
  const [company, t, product, format, locale, href] = await Promise.all([
    companyFor(params),
    getMessages("jobPages"),
    getMessages("product"),
    getFormat(),
    getLocale(),
    getLocalize(),
  ]);
  const detail = company.detail;
  const path = companyPath(company.slug);
  const percentOf = (n: number) =>
    format.number(company.jobs > 0 ? Math.round((n / company.jobs) * 100) : 0);
  const lines = applyLines(company, t, percentOf);
  const source = company.source;
  const guide = source && isAtsId(source) ? atsPath(source) : null;
  const city = company.city;
  const eyebrow = company.yc
    ? fmt(t.company.eyebrowYc, { batch: company.yc })
    : company.startup
      ? t.company.eyebrowStartup
      : t.company.eyebrow;
  const jobs = detail.jobs;
  return (
    <div className={PAGE_CLASSES}>
      <Breadcrumbs
        language={locale}
        label={product.common.breadcrumb}
        crumbs={[
          { name: product.common.home, path: href(ROUTES.home) },
          { name: t.companiesCrumb, path: href(SEO_PATHS.companies) },
          { name: company.name, path: href(path) },
        ]}
      />
      <JsonLd
        data={companyJsonLd(
          {
            name: company.name,
            path,
            description: format.plural(t.meta.companyDescription, company.jobs, {
              company: company.name,
            }),
            careers: company.careers,
            city,
          },
          appUrl(),
          locale,
        )}
      />
      <PageIntro eyebrow={eyebrow} title={fmt(t.company.title, { company: company.name })}>
        <p>{format.plural(t.company.intro, company.jobs, { company: company.name })}</p>
      </PageIntro>

      <StatCells
        label={t.stats.label}
        stats={[
          { label: t.stats.jobs, value: format.number(company.jobs) },
          { label: t.stats.remote, value: shareText(t, format, company.remote, company.jobs) },
          { label: t.stats.hybrid, value: shareText(t, format, company.hybrid, company.jobs) },
          { label: t.stats.city, value: city?.name ?? t.stats.none },
        ]}
      />

      <Section id="apply-title" title={fmt(t.company.applyTitle, { company: company.name })}>
        <div className="flex max-w-prose flex-col gap-4">
          <p className={TEXT_CLASSES}>{lines.join(" ")}</p>
          <p className={TEXT_CLASSES}>
            {rich(
              t.company.applySteps,
              {
                link: (chunk) => (
                  <IntentLink href={href(SEO_PATHS.jobMatch)} className={LINK_CLASSES}>
                    {chunk}
                  </IntentLink>
                ),
              },
              { company: company.name },
            )}
          </p>
          <ul role="list" className="flex flex-col gap-2 text-[15px]/6">
            {guide && source ? (
              <li>
                <IntentLink href={href(guide)} className={LINK_CLASSES}>
                  {fmt(t.company.systemGuide, { system: SOURCE_INFO[source].name })}
                </IntentLink>
              </li>
            ) : null}
            {company.careers ? (
              <li>
                <ExternalLink href={company.careers} newTab={t.card.newTab}>
                  {fmt(t.company.careers, { company: company.name })}
                </ExternalLink>
              </li>
            ) : null}
          </ul>
        </div>
      </Section>

      <Section
        id="jobs-title"
        title={fmt(t.company.jobs, { company: company.name })}
        intro={
          jobs.length > 0 && company.jobs > jobs.length
            ? format.plural(t.company.moreJobs, company.jobs, { shown: format.number(jobs.length) })
            : null
        }
      >
        {jobs.length > 0 ? (
          <>
            <JsonLd
              data={jobListJsonLd(
                fmt(t.company.jobs, { company: company.name }),
                path,
                jobs,
                appUrl(),
                locale,
              )}
            />
            <JobList jobs={jobs} t={t} format={format} href={href} linkCompany={false} />
          </>
        ) : (
          <p className={TEXT_CLASSES}>{t.company.none}</p>
        )}
      </Section>

      {detail.families.length > 1 ? (
        <Section id="roles-title" title={t.company.roles}>
          <TallyRows
            rows={detail.families.map((tally) => ({
              key: tally.key,
              label: t.families[tally.key],
              meta: countMeta(t, format, tally.n),
            }))}
          />
        </Section>
      ) : null}

      {detail.cities.length > 1 ? (
        <Section id="cities-title" title={t.company.cities}>
          <TallyRows
            rows={detail.cities.map((tally) => ({
              key: tally.key,
              label: tally.name,
              meta: countMeta(t, format, tally.n),
            }))}
          />
        </Section>
      ) : null}

      <RelatedLinks
        className="mt-24 sm:mt-32"
        title={t.related.title}
        links={jobRelated(
          t,
          href,
          company.startup
            ? ["startupJobs", "companies", "jobMatch"]
            : ["companies", "ats", "jobMatch"],
        )}
      />
    </div>
  );
}
