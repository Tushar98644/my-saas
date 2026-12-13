import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IntentLink } from "@/components/site/intent-link";
import { ROUTES } from "@/components/site/routes";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import {
  cityName,
  facetBySlug,
  facetKey,
  indexable,
  loadStartupHub,
  loadStartupSlice,
  loaded,
  startupFacets,
  type Facet,
} from "@/lib/job-feed/public-pages-load";
import { FAMILY_SLUGS } from "@/lib/job-feed/public-pages";
import { SEO_PATHS, companyPath, startupFacetPath } from "@/lib/seo-pages/paths";
import {
  Breadcrumbs,
  LINK_CLASSES,
  LinkCards,
  PAGE_CLASSES,
  PageIntro,
  RelatedLinks,
  TEXT_CLASSES,
} from "../../ats/_components/guide-parts";
import { facetIntro, facetTitle, jobRelated } from "../_components/copy";
import {
  countMeta,
  JobList,
  Section,
  shareText,
  StatCells,
  TallyRows,
} from "../_components/job-parts";

// Kept a day. The ingest drops it with the jobs cache (public-cache.ts), and a failed read throws, so Next keeps the last good page and reads again on the next visit. Rebuilt hourly, crawlers ran a function on 9 of 10 visits (13K in 12 hours).
export const revalidate = 86400;

export function generateStaticParams(): { facet: string }[] {
  return [];
}

type Props = { params: Promise<{ facet: string }> };

// A page with fewer jobs than this also points to all startup jobs.
const FEW_JOBS = 5;

async function facetFor(params: Props["params"]) {
  const { facet: slug } = await params;
  const hub = loaded(await loadStartupHub());
  const facet = facetBySlug(hub, slug);
  if (!facet) notFound();
  return { hub, facet, slice: loaded(await loadStartupSlice(facetKey(facet))) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ facet, slice }, t, format] = await Promise.all([
    facetFor(params),
    getMessages("jobPages"),
    getFormat(),
  ]);
  const title = facetTitle(t, facet);
  const total = slice.total;
  return localizedMetadata({
    title,
    description: format.plural(t.meta.facetDescription, total, { title }),
    path: startupFacetPath(facet.slug),
    noindex: !indexable(total),
  });
}

export default async function StartupFacetPage({ params }: Props) {
  const [{ hub, facet, slice }, t, product, format, locale, href] = await Promise.all([
    facetFor(params),
    getMessages("jobPages"),
    getMessages("product"),
    getFormat(),
    getLocale(),
    getLocalize(),
  ]);
  const path = startupFacetPath(facet.slug);
  const title = facetTitle(t, facet);
  const card = (other: Facet) => ({
    href: href(startupFacetPath(other.slug)),
    title: facetTitle(t, other),
    meta: countMeta(t, format, other.n),
  });
  const facets = startupFacets(hub);
  const cityPages = new Map(
    facets.flatMap((other) => (other.kind === "city" ? [[other.city, other.slug] as const] : [])),
  );
  const others = facets
    .filter((other) => other.slug !== facet.slug && indexable(other.n))
    .slice(0, 24);
  const total = slice.total;
  const topCity = slice.cities[0] ? cityName(slice.cities[0].key) : null;
  return (
    <div className={PAGE_CLASSES}>
      <Breadcrumbs
        language={locale}
        label={product.common.breadcrumb}
        crumbs={[
          { name: product.common.home, path: href(ROUTES.home) },
          { name: t.crumb, path: href(SEO_PATHS.startupJobs) },
          { name: title, path: href(path) },
        ]}
      />
      <PageIntro eyebrow={t.hub.eyebrow} title={title}>
        <p>{facetIntro(t, facet)}</p>
        <p>{t.hub.introTail}</p>
      </PageIntro>

      {total > 0 ? (
        <>
          <StatCells
            label={t.stats.label}
            stats={[
              { label: t.stats.jobs, value: format.number(total) },
              { label: t.stats.companies, value: format.number(slice.companyCount) },
              { label: t.stats.remote, value: shareText(t, format, slice.remote, total) },
              facet.kind === "city"
                ? { label: t.stats.yc, value: format.number(slice.yc) }
                : { label: t.stats.city, value: topCity ?? t.stats.none },
            ]}
          />

          {total >= FEW_JOBS ? null : (
            <p className={`${TEXT_CLASSES} mt-10`}>
              {`${t.facet.few} `}
              <IntentLink href={href(SEO_PATHS.startupJobs)} className={LINK_CLASSES}>
                {t.facet.seeAll}
              </IntentLink>
            </p>
          )}

          <Section id="newest-title" title={t.facet.newest}>
            <JobList jobs={slice.jobs} t={t} format={format} href={href} />
          </Section>

          {slice.companies.length > 0 ? (
            <Section id="companies-title" title={t.facet.companies}>
              <LinkCards
                cards={slice.companies.map((company) => ({
                  href: href(companyPath(company.slug)),
                  title: company.name,
                  text: company.yc ? fmt(t.company.eyebrowYc, { batch: company.yc }) : undefined,
                  meta: countMeta(t, format, company.n),
                }))}
              />
            </Section>
          ) : null}

          {facet.kind !== "family" && slice.families.length > 1 ? (
            <Section id="roles-title" title={t.facet.roles}>
              <LinkCards
                cards={slice.families.map((tally) => ({
                  href: href(startupFacetPath(FAMILY_SLUGS[tally.key])),
                  title: t.families[tally.key],
                  meta: countMeta(t, format, tally.n),
                }))}
              />
            </Section>
          ) : null}

          {facet.kind !== "city" && slice.cities.length > 0 ? (
            <Section id="cities-title" title={t.facet.cities}>
              <TallyRows
                rows={slice.cities.slice(0, 12).flatMap((tally) => {
                  const name = cityName(tally.key);
                  const slug = cityPages.get(tally.key);
                  return name
                    ? [
                        {
                          key: tally.key,
                          label: name,
                          meta: countMeta(t, format, tally.n),
                          href: slug ? href(startupFacetPath(slug)) : undefined,
                        },
                      ]
                    : [];
                })}
              />
            </Section>
          ) : null}
        </>
      ) : (
        <p className={`${TEXT_CLASSES} mx-auto mt-12 text-center`}>
          {`${t.facet.few} `}
          <IntentLink href={href(SEO_PATHS.startupJobs)} className={LINK_CLASSES}>
            {t.facet.seeAll}
          </IntentLink>
        </p>
      )}

      {others.length > 0 ? (
        <Section id="others-title" title={t.facet.others}>
          <LinkCards cards={others.map(card)} />
        </Section>
      ) : null}

      <RelatedLinks
        className="mt-24 sm:mt-32"
        title={t.related.title}
        links={jobRelated(t, href, ["startupJobs", "companies", "jobMatch"])}
      />
    </div>
  );
}
