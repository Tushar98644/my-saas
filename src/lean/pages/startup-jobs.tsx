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
import { loadLogos, logoOf } from "@/features/companies/lib/facts/logos";
import { DAY_MS } from "@/lib/time";
import { keptLinks } from "@/content/kept";
import { appUrl } from "@/lib/env";
import {
  cityName,
  facetBySlug,
  indexable,
  startupFacets,
  type Facet,
} from "@/features/jobs/lib/companies/public-pages-load";
import { WORKPLACES } from "@/features/board/lib/query";
import { linkRequired } from "@/features/jobs/lib/match/paywall";
import { ROLE_FAMILIES, SENIORITIES } from "@/features/jobs/lib/types";
import { LIST_COUNTRIES } from "@/features/jobs/lib/lists/countries";
import {
  companySlug,
  FAMILY_SLUGS,
  isSlug,
  type StartupSlice,
} from "@/features/jobs/lib/companies/public-pages";
import { breadcrumbJsonLd } from "@/content/json-ld";
import { SEO_PATHS, startupFacetPath } from "@/content/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Html } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";
import type { LeanPageResult } from "./company";
import { NewTabNote, type JobWords } from "./job-rows";
import { Crumbs, guideContext, Related, type GuideContext } from "./guide-parts";
import { jobRelated, shareText } from "./list-parts";
import { renderNotFound } from "./not-found";
import {
  FilterBar,
  Glance,
  Group,
  Head,
  JobCard,
  Pills,
  ResumeCard,
  TopCompanies,
  type Choice,
} from "./startup-parts";

const PATH = SEO_PATHS.startupJobs;

// A facet page with fewer jobs than this also points to all startup jobs.
const FEW_JOBS = 5;
// The newest jobs listed on a page; the board has the rest.
const ROWS = 15;
// One startup posting many jobs on the same day takes this many rows at most, while others have jobs to show.
const ROWS_PER_COMPANY = 3;
// The round links after "All": one line of them on a desktop.
const PILLS = 5;
const HUB_CITIES = 18;

// The App Router routes these pages replaced, as routeTemplate() names them for analytics.
function startupJobsRoute(locale: Locale): string {
  return locale === "en" ? PATH : `/[lang]${PATH}`;
}

function startupFacetRoute(locale: Locale): string {
  return `${startupJobsRoute(locale)}/[facet]`;
}

function facetTitle(t: JobWords, facet: Facet): string {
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
  const [t, board, product, words, locales, published] = await Promise.all([
    loadMessages(locale, "jobPages"),
    loadMessages(locale, "board"),
    loadMessages(locale, "product"),
    shellWords(locale),
    publishedLocales(path),
    publishedPages(locale),
  ]);
  return { t, board, product, words, locales, href: keptLinks(locale, published) };
}

type PageWords = {
  locale: Locale;
  t: JobWords;
  board: Awaited<ReturnType<typeof loadMessages<"board">>>;
  format: ReturnType<typeof formatFor>;
  href: ReturnType<typeof keptLinks>;
};

// A facet in one or two words, for links whose title already says these are startup jobs.
function facetName(t: JobWords, facet: Facet): string {
  switch (facet.kind) {
    case "family":
      return t.families[facet.family];
    case "city":
      return facet.name;
    case "remote":
      return t.card.remote;
    default:
      return "Y Combinator";
  }
}

// The board with these filters or this job open.
const boardHref =
  ({ href }: Pick<PageWords, "href">) =>
  (params: Record<string, string>) =>
    `${href(ROUTES.home)}?${new URLSearchParams(params)}`;

// A facet's jobs on the board: the same filter there, with startups only. Null when the board has no such filter.
function boardFilter(facet: Facet | null): Record<string, string> | null {
  if (!facet) return { startup: "1" };
  switch (facet.kind) {
    case "family":
      return { role: facet.family, startup: "1" };
    case "city":
      return { startup: "1", where: facet.name.toLowerCase() };
    case "remote":
      return { startup: "1", workplace: "remote" };
    default:
      return null;
  }
}

// The board's filters over startup jobs, with the page's own role, city or workplace already chosen.
function Filters({ page, facet }: { page: PageWords; facet: Facet | null }): Html {
  const { locale, t, board, href } = page;
  const words = board.filters;
  const countries = new Intl.DisplayNames([locale], { type: "region" });
  const chosen = { ...boardFilter(facet) };
  const always = { startup: "1", ...(chosen.where ? { where: chosen.where } : {}) };
  return (
    <FilterBar
      label={words.title}
      action={href(ROUTES.home)}
      always={always}
      submit={board.jobs.showAny}
      fields={[
        {
          name: "role",
          label: words.kind,
          any: words.kind,
          options: ROLE_FAMILIES.map((value) => ({ value, label: t.families[value] })),
          value: chosen.role,
        },
        // A city's page already names the place.
        ...(chosen.where
          ? []
          : [
              {
                name: "country",
                label: words.country,
                any: words.country,
                options: LIST_COUNTRIES.map(({ code }) => ({
                  value: code,
                  label: countries.of(code) ?? code,
                })),
              },
            ]),
        {
          name: "workplace",
          label: words.workplace,
          any: words.workplace,
          options: WORKPLACES.map((value) => ({
            value,
            label: value === "onsite" ? board.filters.onsite : board.workplace[value],
          })),
          value: chosen.workplace,
        },
        {
          name: "level",
          label: words.level,
          any: words.level,
          options: SENIORITIES.map((value) => ({ value, label: board.level[value] })),
        },
        {
          name: "posted",
          label: words.posted,
          any: words.any,
          options: (["24h", "7d", "30d"] as const).map((value) => ({
            value,
            label: words[value],
          })),
        },
      ]}
    />
  );
}

// All startup jobs, remote, Y Combinator and the largest kinds of work, with the open facet among them.
function FacetPills({
  page: { t, format, href },
  hub,
  open,
}: {
  page: PageWords;
  hub: StartupSlice;
  open: Facet | null;
}): Html {
  const listed = startupFacets(hub).filter((facet) => indexable(facet.n));
  const ways = listed.filter((facet) => facet.kind === "remote" || facet.kind === "yc");
  const roles = listed.filter((facet) => facet.kind === "family").slice(0, PILLS - ways.length);
  const shown = [...ways, ...roles];
  const pills = open && !shown.some((facet) => facet.slug === open.slug) ? [open, ...shown] : shown;
  return (
    <Pills
      label={t.hub.eyebrow}
      pills={[
        { label: t.hub.all, href: href(PATH), count: format.number(hub.total), on: !open },
        ...pills.map((facet) => ({
          label: facetName(t, facet),
          href: href(startupFacetPath(facet.slug)),
          count: format.number(facet.n),
          on: facet.slug === open?.slug,
        })),
      ]}
    />
  );
}

// The newest jobs, a few of each startup's first; more of the same ones only fill what is left. Within a day the
// startups with a logo lead, as on the board (logosFirst in src/features/board/lib/search.ts).
function newestRows(newest: StartupSlice["jobs"]): StartupSlice["jobs"] {
  const dayOf = (job: StartupSlice["jobs"][number]) =>
    Math.floor(Number(new Date(job.postedAt)) / DAY_MS);
  const logoFirst = (job: StartupSlice["jobs"][number]) =>
    logoOf(job.companySlug || companySlug(job.company)) ? 0 : 1;
  const jobs = [...newest].sort((a, b) => dayOf(b) - dayOf(a) || logoFirst(a) - logoFirst(b));
  const seen = new Map<string, number>();
  const first = jobs.filter((job) => {
    const n = (seen.get(job.company) ?? 0) + 1;
    seen.set(job.company, n);
    return n <= ROWS_PER_COMPANY;
  });
  const picked = new Set([...first, ...jobs.filter((job) => !first.includes(job))].slice(0, ROWS));
  return jobs.filter((job) => picked.has(job));
}

// The list of jobs, and beside it the startups hiring the most and the page's numbers.
function Listing({
  page,
  facet,
  slice,
}: {
  page: PageWords;
  facet: Facet | null;
  slice: StartupSlice;
}): Html {
  const { t, format, href } = page;
  const board = boardHref(page);
  const filter = boardFilter(facet);
  const topCity = slice.cities[0] ? cityName(slice.cities[0].key) : null;
  return (
    <div class="sw">
      <JobCard
        title={facet ? t.facet.newest : t.hub.newest}
        jobs={newestRows(slice.jobs)}
        more={
          facet && filter
            ? { href: board(filter), label: t.facet.onBoard }
            : { href: board({ startup: "1" }), label: t.facet.seeAll }
        }
        t={t}
        format={format}
        href={href}
        boardHref={board}
      />
      <aside>
        {slice.companies.length > 0 ? (
          <TopCompanies
            title={facet ? t.facet.companies : t.hub.topCompanies}
            companies={slice.companies}
            t={t}
            format={format}
            href={href}
            all={{ href: href(SEO_PATHS.companies), label: t.hub.allCompanies }}
          />
        ) : null}
        <Glance
          title={t.stats.label}
          rows={[
            { label: t.stats.jobs, value: format.number(slice.total) },
            { label: t.stats.companies, value: format.number(slice.companyCount) },
            { label: t.stats.remote, value: shareText(t, format, slice.remote, slice.total) },
            ...(slice.yc > 0 ? [{ label: t.stats.yc, value: format.number(slice.yc) }] : []),
            ...(topCity && facet?.kind !== "city" ? [{ label: t.stats.city, value: topCity }] : []),
          ]}
        />
      </aside>
    </div>
  );
}

const facetChoices = ({ t, format, href }: PageWords, facets: readonly Facet[]): Choice[] =>
  facets.map((facet) => ({
    label: facetName(t, facet),
    href: href(startupFacetPath(facet.slug)),
    count: format.number(facet.n),
  }));

const Resume = ({ ctx }: { ctx: GuideContext }): Html => (
  <ResumeCard
    title={ctx.seo.checkCta.title}
    text={ctx.seo.checkCta.text}
    match={{ href: ctx.href(SEO_PATHS.jobMatch), label: ctx.product.common.checkButtons.match }}
    check={{ href: ctx.href(ROUTES.studio), label: ctx.product.common.checkButtons.check }}
  />
);

// Printed once on a page with a job that opens its source's own post (startup-parts.tsx Row).
const newTabNote = (t: JobWords, slice: StartupSlice) =>
  newestRows(slice.jobs).some((job) => linkRequired(job.source)) ? <NewTabNote t={t} /> : null;

// The hub; with no read (only during `next build`, keptRead) it shows its empty state.
async function renderStartupHub(
  locale: Locale,
  hub: StartupSlice | null,
  assets: LeanAssets,
): Promise<string> {
  const [{ t, board, product, words, locales, href }, ctx, report, hasReport] = await Promise.all([
    pageWords(locale, PATH),
    guideContext(locale),
    loadMessages(locale, "hiringReport"),
    // The report is English only, so other languages don't link it.
    isPublished(locale, SEO_PATHS.hiringReport),
  ]);
  const format = formatFor(locale);
  const page: PageWords = { locale, t, board, format, href };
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
  const facets = hub ? startupFacets(hub).filter((facet) => indexable(facet.n)) : [];
  const roles = facets.filter((facet) => facet.kind === "family");
  const cities = facets.filter((facet) => facet.kind === "city").slice(0, HUB_CITIES);

  const main = (
    <div class="co sj">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Head title={t.hub.eyebrow}>
        <p>{hub && hub.total > 0 ? format.plural(t.hub.intro, hub.total) : t.hub.introNone}</p>
        {hub && hub.total > 0 ? <FacetPills page={page} hub={hub} open={null} /> : null}
      </Head>
      {hub && hub.total > 0 ? (
        <Fragment>
          <Filters page={page} facet={null} />
          <Listing page={page} facet={null} slice={hub} />
          <div class="sv">
            {roles.length > 0 ? (
              <Group
                id="roles-title"
                title={t.hub.byRole}
                paint="blue"
                wide
                choices={facetChoices(page, roles)}
              />
            ) : null}
            {cities.length > 0 ? (
              <Group
                id="cities-title"
                title={t.hub.byCity}
                paint="coral"
                wide
                choices={facetChoices(page, cities)}
              />
            ) : null}
          </div>
        </Fragment>
      ) : (
        <p class="u">{t.unavailable}</p>
      )}
      <Resume ctx={ctx} />
      <section aria-labelledby="about-title" class="i">
        <h2 id="about-title">{t.about.title}</h2>
        <p>{t.about.text}</p>
        {hasReport ? (
          <p>
            <a href={SEO_PATHS.hiringReport}>{report.link}</a>
          </p>
        ) : null}
      </section>
      <Related
        title={t.related.title}
        links={jobRelated(t, href, ["companies", "ats", "jobMatch"])}
      />
      {hub ? newTabNote(t, hub) : null}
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
async function renderStartupFacet(
  locale: Locale,
  hub: StartupSlice,
  facet: Facet,
  slice: StartupSlice,
  assets: LeanAssets,
): Promise<string> {
  const path = startupFacetPath(facet.slug);
  const [{ t, board, product, words, locales, href }, ctx] = await Promise.all([
    pageWords(locale, path),
    guideContext(locale),
  ]);
  const format = formatFor(locale);
  const page: PageWords = { locale, t, board, format, href };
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
  const facets = startupFacets(hub);
  const cityPages = new Map(
    facets.flatMap((other) => (other.kind === "city" ? [[other.city, other.slug] as const] : [])),
  );
  const others = facets
    .filter((other) => other.slug !== facet.slug && indexable(other.n))
    .slice(0, 24);
  const roles: Choice[] =
    facet.kind !== "family" && slice.families.length > 1
      ? slice.families.map((tally) => ({
          label: t.families[tally.key],
          href: href(startupFacetPath(FAMILY_SLUGS[tally.key])),
          count: format.number(tally.n),
        }))
      : [];
  const cities: Choice[] =
    facet.kind === "city"
      ? []
      : slice.cities.slice(0, 12).flatMap((tally) => {
          const name = cityName(tally.key);
          const slug = cityPages.get(tally.key);
          return name
            ? [
                {
                  label: name,
                  href: slug ? href(startupFacetPath(slug)) : null,
                  count: format.number(tally.n),
                },
              ]
            : [];
        });
  const seeAll = (
    <Fragment>
      {`${t.facet.few} `}
      <a href={href(PATH)}>{t.facet.seeAll}</a>
    </Fragment>
  );

  const main = (
    <div class="co sj">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Head title={title}>
        <p>{facetIntro(t, facet)}</p>
        <FacetPills page={page} hub={hub} open={{ ...facet, n: total }} />
      </Head>
      {total > 0 ? (
        <Fragment>
          {total >= FEW_JOBS ? null : <p class="fe">{seeAll}</p>}
          <Filters page={page} facet={facet} />
          <Listing page={page} facet={facet} slice={slice} />
        </Fragment>
      ) : (
        <p class="u">{seeAll}</p>
      )}
      <div class="sv">
        {roles.length > 0 ? (
          <Group
            id="roles-title"
            title={t.facet.roles}
            paint="blue"
            wide={cities.length === 0}
            choices={roles}
          />
        ) : null}
        {cities.length > 0 ? (
          <Group
            id="cities-title"
            title={t.facet.cities}
            paint="coral"
            wide={roles.length === 0}
            choices={cities}
          />
        ) : null}
        {others.length > 0 ? (
          <Group
            id="others-title"
            title={t.facet.others}
            paint="iris"
            wide
            choices={facetChoices(page, others)}
          />
        ) : null}
      </div>
      <Resume ctx={ctx} />
      <Related
        title={t.related.title}
        links={jobRelated(t, href, ["startupJobs", "companies", "jobMatch"])}
      />
      {newTabNote(t, slice)}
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
  const [hub] = await Promise.all([read(), loadLogos()]);
  return {
    status: 200,
    html: await renderStartupHub(locale, hub, assets),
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
  const [slice] = await Promise.all([read.slice(facet), loadLogos()]);
  return {
    status: 200,
    html: await renderStartupFacet(locale, hub, facet, slice, assets),
    noindex: !indexable(slice.total),
  };
}
