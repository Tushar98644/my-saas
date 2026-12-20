/** @jsxImportSource @/lean */
// The startup jobs hub (/startup-jobs) and each facet under it (a role family, a city, remote, YC) as plain HTML:
// the words, numbers and links of the App Router pages they replaced, printed from the day's reads by the ISR
// route handlers in src/app/[lang]/(marketing)/startup-jobs/ (docs/page-weight/architecture.md, "D" pages).
// The output depends only on the reads and the language, so an unchanged read prints the same bytes.
import { ROUTES } from "@/components/site/routes";
import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizedPath } from "@/i18n/pages";
import { isPublished, publishedLocales, publishedPages } from "@/i18n/publish";
import { pageMetadata } from "@/components/site/page-metadata";
import { keptLinks } from "@/lib/seo-pages/kept";
import { appUrl } from "@/lib/env";
import {
  cityName,
  facetBySlug,
  indexable,
  startupFacets,
  type Facet,
} from "@/lib/job-feed/public-pages-load";
import { FAMILY_SLUGS, isSlug, type StartupSlice } from "@/lib/job-feed/public-pages";
import { breadcrumbJsonLd } from "@/lib/seo-pages/json-ld";
import { SEO_PATHS, companyPath, companyViewPath, startupFacetPath } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";
import type { LeanPageResult } from "./company";
import { JobRows, NewTabNote, type JobWords } from "./job-rows";
import { CheckCta, Crumbs, guideContext, LinkCards, Related, type LinkCard } from "./guide-parts";
import { Intro, Section, Stats, Tallies, countMeta, jobRelated, shareText } from "./list-parts";
import { renderNotFound } from "./not-found";

const PATH = SEO_PATHS.startupJobs;

// A facet page with fewer jobs than this also points to all startup jobs.
const FEW_JOBS = 5;

// The App Router routes these pages replaced, as routeTemplate() names them for analytics.
export function startupJobsRoute(locale: Locale): string {
  return locale === "en" ? PATH : `/[lang]${PATH}`;
}

export function startupFacetRoute(locale: Locale): string {
  return `${startupJobsRoute(locale)}/[facet]`;
}

export function facetTitle(t: JobWords, facet: Facet): string {
  switch (facet.kind) {
    case "family":
      return fmt(t.titles.family, { family: t.families[facet.family] });
    case "city":
      return fmt(t.titles.city, { city: facet.name });
    case "remote":
      return t.titles.remote;
    default:
      return t.titles.yc;
  }
}

function facetIntro(t: JobWords, facet: Facet): string {
  switch (facet.kind) {
    case "family":
      return fmt(t.facet.intros.family, { family: t.familyWords[facet.family] });
    case "city":
      return fmt(t.facet.intros.city, { city: facet.name });
    default:
      return t.facet.intros[facet.kind];
  }
}

function languagesOf(locales: readonly Locale[], path: string): PageLanguage[] {
  return locales.map((other) => ({ locale: other, href: localizedPath(other, path) }));
}

async function pageWords(locale: Locale, path: string) {
  const [t, product, words, locales, published] = await Promise.all([
    loadMessages(locale, "jobPages"),
    loadMessages(locale, "product"),
    shellWords(locale),
    publishedLocales(path),
    publishedPages(locale),
  ]);
  return { t, product, words, locales, href: keptLinks(locale, published) };
}

// The hub; with no read (only during `next build`, keptRead) it shows its empty state.
export async function renderStartupHub(
  locale: Locale,
  hub: StartupSlice | null,
  assets: LeanAssets,
): Promise<string> {
  const [{ t, product, words, locales, href }, ctx, report, hasReport] = await Promise.all([
    pageWords(locale, PATH),
    guideContext(locale),
    loadMessages(locale, "hiringReport"),
    // The report is English only, so other languages don't link it.
    isPublished(locale, SEO_PATHS.hiringReport),
  ]);
  const format = formatFor(locale);
  const total = hub?.total ?? 0;
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: t.meta.hubTitle,
      description:
        total > 0 ? format.plural(t.meta.hubDescription, total) : t.meta.hubDescriptionNone,
      path: PATH,
      locale,
      locales,
    }),
  );
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(PATH) },
  ];
  const facets = hub ? startupFacets(hub) : [];
  const card = (facet: Facet): LinkCard => ({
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

  const main = (
    <div class="co">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Intro eyebrow={t.hub.eyebrow} title={t.hub.title} em={t.hub.titleEm}>
        <p>{hub && hub.total > 0 ? format.plural(t.hub.intro, hub.total) : t.hub.introNone}</p>
        <p>{t.hub.introTail}</p>
      </Intro>
      {hub && hub.total > 0 ? (
        <Fragment>
          <Stats
            label={t.stats.label}
            stats={[
              { label: t.stats.jobs, value: format.number(hub.total) },
              { label: t.stats.companies, value: format.number(hub.companyCount) },
              { label: t.stats.remote, value: shareText(t, format, hub.remote, hub.total) },
              { label: t.stats.yc, value: format.number(hub.yc) },
            ]}
          />
          <Section id="newest-title" title={t.hub.newest}>
            <JobRows jobs={hub.jobs} t={t} format={format} href={href} />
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
                  href: href((company.view ? companyViewPath : companyPath)(company.slug)),
                  title: company.name,
                  text: company.yc ? fmt(t.company.eyebrowYc, { batch: company.yc }) : undefined,
                  meta: countMeta(t, format, company.n),
                }))}
              />
              <p class="m">
                <a href={href(SEO_PATHS.companies)}>{t.hub.allCompanies}</a>
              </p>
            </Section>
          ) : null}
        </Fragment>
      ) : (
        <p class="u">{t.unavailable}</p>
      )}
      <Section id="about-title" title={t.about.title}>
        <p>{t.about.text}</p>
        {hasReport ? (
          <p class="m">
            <a href={SEO_PATHS.hiringReport}>{report.link}</a>
          </p>
        ) : null}
      </Section>
      <CheckCta ctx={ctx} title={ctx.seo.checkCta.title} text={ctx.seo.checkCta.text} />
      <Related
        title={t.related.title}
        links={jobRelated(t, href, ["companies", "ats", "jobMatch"])}
      />
      {hub && hub.total > 0 && hub.jobs.length > 0 ? <NewTabNote t={t} /> : null}
    </div>
  );

  return Document({
    locale,
    head: headTags({
      meta: metadata,
      assets,
      jsonLd: [breadcrumbJsonLd(crumbs, appUrl(), locale)],
    }),
    route: startupJobsRoute(locale),
    words,
    languages: languagesOf(locales, PATH),
    children: main,
  });
}

// One facet: its newest jobs, the startups hiring for it, the other facets, from the hub's and the facet's reads.
export async function renderStartupFacet(
  locale: Locale,
  hub: StartupSlice,
  facet: Facet,
  slice: StartupSlice,
  assets: LeanAssets,
): Promise<string> {
  const path = startupFacetPath(facet.slug);
  const { t, product, words, locales, href } = await pageWords(locale, path);
  const format = formatFor(locale);
  const title = facetTitle(t, facet);
  const total = slice.total;
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title,
      description: format.plural(t.meta.facetDescription, total, { title }),
      path,
      locale,
      locales,
      noindex: !indexable(total),
    }),
  );
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(PATH) },
    { name: title, path: href(path) },
  ];
  const card = (other: Facet): LinkCard => ({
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
  const topCity = slice.cities[0] ? cityName(slice.cities[0].key) : null;
  const seeAll = (
    <Fragment>
      {`${t.facet.few} `}
      <a href={href(PATH)}>{t.facet.seeAll}</a>
    </Fragment>
  );

  const main = (
    <div class="co">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Intro eyebrow={t.hub.eyebrow} title={title}>
        <p>{facetIntro(t, facet)}</p>
        <p>{t.hub.introTail}</p>
      </Intro>
      {total > 0 ? (
        <Fragment>
          <Stats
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
          {total >= FEW_JOBS ? null : <p class="fe">{seeAll}</p>}
          <Section id="newest-title" title={t.facet.newest}>
            <JobRows jobs={slice.jobs} t={t} format={format} href={href} />
          </Section>
          {slice.companies.length > 0 ? (
            <Section id="companies-title" title={t.facet.companies}>
              <LinkCards
                cards={slice.companies.map((company) => ({
                  href: href((company.view ? companyViewPath : companyPath)(company.slug)),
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
              <Tallies
                rows={slice.cities.slice(0, 12).flatMap((tally) => {
                  const name = cityName(tally.key);
                  const slug = cityPages.get(tally.key);
                  if (!name) return [];
                  return [
                    {
                      label: slug ? <a href={href(startupFacetPath(slug))}>{name}</a> : name,
                      meta: countMeta(t, format, tally.n),
                    },
                  ];
                })}
              />
            </Section>
          ) : null}
        </Fragment>
      ) : (
        <p class="u">{seeAll}</p>
      )}
      {others.length > 0 ? (
        <Section id="others-title" title={t.facet.others}>
          <LinkCards cards={others.map(card)} />
        </Section>
      ) : null}
      <Related
        title={t.related.title}
        links={jobRelated(t, href, ["startupJobs", "companies", "jobMatch"])}
      />
      {total > 0 && slice.jobs.length > 0 ? <NewTabNote t={t} /> : null}
    </div>
  );

  return Document({
    locale,
    head: headTags({
      meta: metadata,
      assets,
      jsonLd: [breadcrumbJsonLd(crumbs, appUrl(), locale)],
    }),
    route: startupFacetRoute(locale),
    words,
    languages: languagesOf(locales, path),
    children: main,
  });
}

// The day's hub read: null only during `next build` (keptRead), which shows the empty state.
export type HubReader = () => Promise<StartupSlice | null>;
export type SliceReader = (facet: Facet) => Promise<StartupSlice>;

// The page's language, when it is one and publishes these pages (the layouts' checks; route handlers get none).
async function pageLocale(segment: string): Promise<Locale | null> {
  const found = localeFromSegment(segment);
  return isEnabledLocale(found) && (await isPublished(found, PATH)) ? found : null;
}

// A 404 in the address's language (English for one that is no language).
async function notFound(segment: string, route: (locale: Locale) => string, assets: LeanAssets) {
  const found = localeFromSegment(segment);
  const locale = isEnabledLocale(found) ? found : "en";
  const page: LeanPageResult = {
    status: 404,
    html: await renderNotFound(locale, route(locale), assets),
    noindex: true,
  };
  return page;
}

// What the hub's route handler answers for /<lang>/startup-jobs: a 404 in a language that doesn't publish it.
// A failed read throws (keptRead), so ISR keeps serving the last good page.
export async function startupHubFor(
  segment: string,
  read: HubReader,
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const locale = await pageLocale(segment);
  if (!locale) return notFound(segment, startupJobsRoute, assets);
  return {
    status: 200,
    html: await renderStartupHub(locale, await read(), assets),
    noindex: false,
  };
}

// What a facet's route handler answers for /<lang>/startup-jobs/<facet>: a role family always, else a facet
// today's hub lists, else a 404 (as is a slug that can't be one, before any read). A facet with no jobs is a
// page, but never indexed. A failed read throws, so ISR keeps serving the last good page.
export async function startupFacetFor(
  segment: string,
  slug: string,
  read: { hub: () => Promise<StartupSlice>; slice: SliceReader },
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const locale = await pageLocale(segment);
  if (!locale || !isSlug(slug)) return notFound(segment, startupFacetRoute, assets);
  const hub = await read.hub();
  const facet = facetBySlug(hub, slug);
  if (!facet) return notFound(segment, startupFacetRoute, assets);
  const slice = await read.slice(facet);
  return {
    status: 200,
    html: await renderStartupFacet(locale, hub, facet, slice, assets),
    noindex: !indexable(slice.total),
  };
}
