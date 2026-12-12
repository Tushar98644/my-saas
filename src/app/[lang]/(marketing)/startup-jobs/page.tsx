import type { Metadata } from "next";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { fmt } from "@/i18n/format";
import { getLocalize, isPublished, localizedMetadata } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import {
  indexable,
  keptRead,
  loadStartupHub,
  startupFacets,
  type Facet,
} from "@/lib/job-feed/public-pages-load";
import { jobListJsonLd } from "@/lib/seo-pages/json-ld";
import { SEO_PATHS, companyPath, startupFacetPath } from "@/lib/seo-pages/paths";
import { displayItalic } from "../_components/display-italic";
import {
  Breadcrumbs,
  CheckCta,
  LINK_CLASSES,
  LinkCards,
  PAGE_CLASSES,
  PageIntro,
  RelatedLinks,
  TEXT_CLASSES,
} from "../ats/_components/guide-parts";
import { IntentLink } from "@/components/site/intent-link";
import { facetTitle, jobRelated } from "./_components/copy";
import { countMeta, JobList, Section, shareText, StatCells } from "./_components/job-parts";

// Kept a day: its data changes once a day, and hourly rebuilds only cost CPU and invocations on the free plan.
// The ingest drops it with the jobs cache (public-cache.ts), and a failed read throws, so Next keeps the last
// good page and reads again on the next visit. During `next build` a failed read shows the empty state
// instead (keptRead), until the daily run drops the jobs cache.
export const revalidate = 86400;

const PATH = SEO_PATHS.startupJobs;

export async function generateMetadata(): Promise<Metadata> {
  const [t, format, hub] = await Promise.all([
    getMessages("jobPages"),
    getFormat(),
    loadStartupHub().then(keptRead),
  ]);
  const total = hub?.total ?? 0;
  return localizedMetadata({
    title: t.meta.hubTitle,
    description:
      total > 0 ? format.plural(t.meta.hubDescription, total) : t.meta.hubDescriptionNone,
    path: PATH,
  });
}

export default async function StartupJobsPage() {
  const [t, product, seo, format, locale, href, hub, report] = await Promise.all([
    getMessages("jobPages"),
    getMessages("product"),
    getMessages("seo"),
    getFormat(),
    getLocale(),
    getLocalize(),
    loadStartupHub().then(keptRead),
    getMessages("hiringReport"),
  ]);
  // The report is English only, so other languages don't link it.
  const hasReport = await isPublished(locale, SEO_PATHS.hiringReport);
  const facets = hub ? startupFacets(hub) : [];
  const card = (facet: Facet) => ({
    href: href(startupFacetPath(facet.slug)),
    title: facetTitle(t, facet),
    meta: countMeta(t, format, facet.n),
  });
  const shown = (facet: Facet) => indexable(facet.n);
  const roles = facets.filter((facet) => facet.kind === "family" && shown(facet));
  const cities = facets.filter((facet) => facet.kind === "city" && shown(facet)).slice(0, 18);
  const more = facets.filter(
    (facet) => (facet.kind === "remote" || facet.kind === "yc") && shown(facet),
  );
  return (
    <div className={PAGE_CLASSES}>
      <Breadcrumbs
        language={locale}
        label={product.common.breadcrumb}
        crumbs={[
          { name: product.common.home, path: href(ROUTES.home) },
          { name: t.crumb, path: href(PATH) },
        ]}
      />
      <PageIntro
        eyebrow={t.hub.eyebrow}
        title={
          <>
            {t.hub.title} <em className={displayItalic.className}>{t.hub.titleEm}</em>
          </>
        }
      >
        <p>{hub && hub.total > 0 ? format.plural(t.hub.intro, hub.total) : t.hub.introNone}</p>
        <p>{t.hub.introTail}</p>
      </PageIntro>

      {hub && hub.total > 0 ? (
        <>
          <JsonLd data={jobListJsonLd(t.hub.newest, PATH, hub.jobs, appUrl(), locale)} />
          <StatCells
            label={t.stats.label}
            stats={[
              { label: t.stats.jobs, value: format.number(hub.total) },
              { label: t.stats.companies, value: format.number(hub.companyCount) },
              { label: t.stats.remote, value: shareText(t, format, hub.remote, hub.total) },
              { label: t.stats.yc, value: format.number(hub.yc) },
            ]}
          />

          <Section id="newest-title" title={t.hub.newest}>
            <JobList jobs={hub.jobs} t={t} format={format} href={href} />
          </Section>

          {roles.length > 0 ? (
            <Section id="roles-title" title={t.hub.byRole}>
              <LinkCards cards={roles.map(card)} />
            </Section>
          ) : null}

          {cities.length > 0 ? (
            <Section id="cities-title" title={t.hub.byCity}>
              <LinkCards cards={cities.map(card)} />
            </Section>
          ) : null}

          {more.length > 0 ? (
            <Section id="more-title" title={t.hub.more}>
              <LinkCards cards={more.map(card)} />
            </Section>
          ) : null}

          {hub.companies.length > 0 ? (
            <Section id="companies-title" title={t.hub.topCompanies}>
              <LinkCards
                cards={hub.companies.map((company) => ({
                  href: href(companyPath(company.slug)),
                  title: company.name,
                  text: company.yc ? fmt(t.company.eyebrowYc, { batch: company.yc }) : undefined,
                  meta: countMeta(t, format, company.n),
                }))}
              />
              <p className="mt-6">
                <IntentLink href={href(SEO_PATHS.companies)} className={LINK_CLASSES}>
                  {t.hub.allCompanies}
                </IntentLink>
              </p>
            </Section>
          ) : null}
        </>
      ) : (
        <p className={`${TEXT_CLASSES} mx-auto mt-12 text-center`}>{t.unavailable}</p>
      )}

      <Section id="about-title" title={t.about.title}>
        <p className={TEXT_CLASSES}>{t.about.text}</p>
        {hasReport ? (
          <p className="mt-6">
            <IntentLink href={SEO_PATHS.hiringReport} className={LINK_CLASSES}>
              {report.link}
            </IntentLink>
          </p>
        ) : null}
      </Section>

      <CheckCta
        className="mt-24 sm:mt-32"
        title={seo.checkCta.title}
        labels={product.common.checkButtons}
        href={href}
      >
        {seo.checkCta.text}
      </CheckCta>

      <RelatedLinks
        className="mt-24 sm:mt-32"
        title={t.related.title}
        links={jobRelated(t, href, ["companies", "ats", "jobMatch"])}
      />
    </div>
  );
}
