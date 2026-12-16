/** @jsxImportSource @/lean */
// One company page (/companies/<slug>, and each language that publishes it) as plain HTML: the words, numbers and
// links of the App Router page it replaced, printed from the company's row by the ISR route handler in
// src/app/[lang]/(marketing)/companies/[slug]/route.ts (docs/page-weight/architecture.md, "D" pages). The output
// depends only on the row and the language: the same row prints the same bytes, so an unchanged company never
// rewrites its cache entry.
import { pageMetadata } from "@/components/site/page-metadata";
import { PLANS } from "@/config/plans";
import { ROUTES } from "@/components/site/routes";
import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor, type Format } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizedPath, localizer, type Localize } from "@/i18n/pages";
import { isPublished, publishedLocales, publishedPages } from "@/i18n/publish";
import { appUrl } from "@/lib/env";
import { DIGITS, letterOf } from "@/lib/job-feed/company-directory";
import type { CompanyPageData } from "@/lib/job-feed/company-pages";
import { indexable, isSlug } from "@/lib/job-feed/public-pages";
import { SOURCE_INFO } from "@/lib/job-feed/sources";
import { BOARD_SOURCES, type JobSourceId } from "@/lib/job-feed/types";
import { isAtsId } from "@/lib/seo-pages/ats";
import { breadcrumbJsonLd, companyJsonLd } from "@/lib/seo-pages/json-ld";
import { SEO_PATHS, atsPath, companyLetterPath, companyPath } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Html } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";
import { JobRows, NEW_TAB_NOTE, NewTabNote, type JobWords } from "./job-rows";
import { Section, Tallies as CountRows } from "./list-parts";
import { renderNotFound } from "./not-found";

// The App Router route this page replaced, as routeTemplate() names it for analytics.
export function companyRoute(locale: Locale): string {
  const route = "/companies/[slug]";
  return locale === "en" ? route : `/[lang]${route}`;
}

const isBoard = (source: JobSourceId) => (BOARD_SOURCES as readonly string[]).includes(source);

// A legal suffix ("Inc.", "s.r.o.") only makes the search title longer than Google shows.
const LEGAL_SUFFIX =
  /,?\s+(inc\.?|llc|l\.l\.c\.|ltd\.?|limited|gmbh|s\.r\.o\.|corp\.?|corporation|plc|ag|s\.a\.|b\.v\.|bv|pty\.? ltd\.?)$/i;

export const searchName = (name: string) => name.replace(LEGAL_SUFFIX, "").trim() || name;

// The title before " · Otto Sensei" keeps its month only while it fits this many characters, so the whole title
// stays near the 60 Google shows; a longer name keeps the count alone.
const TITLE_ROOM = 50;

// "Dec 2026" in the page's language, from the row's build month ("2026-12"); null when the row has none.
function monthName(month: string | undefined, format: Format): string | null {
  const found = month ? /^(\d{4})-(\d{2})$/.exec(month) : null;
  if (!found) return null;
  return format.date(Date.UTC(Number(found[1]), Number(found[2]) - 1, 1), {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// The search title, shaped like the searches it answers ("<company> careers", "<company> jobs"): the open-job
// count and the month the row was built, both from the row, never invented. No count, no number.
function companyTitle(company: CompanyPageData, t: JobWords, format: Format): string {
  const values = { company: searchName(company.name) };
  if (!(company.jobs > 0)) return fmt(t.meta.companyTitleNone, values);
  const month = monthName(company.month, format);
  const dated = month
    ? format.plural(t.meta.companyTitle, company.jobs, { ...values, month })
    : null;
  return dated && dated.length <= TITLE_ROOM
    ? dated
    : format.plural(t.meta.companyTitleShort, company.jobs, values);
}

// Where the page says its jobs come from: "careers" only when every job is from the company's own hiring system,
// "boards" when every one is from a public job board (Himalayas, Remote OK, Jobicy, USAJOBS), else "mixed". A row
// from before 2026-12-16 has no sources list: its first system and its listed jobs' stand in for it.
export function jobsFrom(company: CompanyPageData): "careers" | "mixed" | "boards" {
  const sources =
    company.sources ??
    [company.source, ...company.detail.jobs.map((job) => job.source)].filter(
      (source): source is JobSourceId => source !== null,
    );
  const boards = sources.filter(isBoard).length;
  if (boards === sources.length) return "careers";
  return boards === 0 ? "boards" : "mixed";
}

// The search description: a company on a hiring system says "Apply on Workday", as people search
// "<company> workday". One with jobs from public job boards says so.
function companyDescription(company: CompanyPageData, t: JobWords, format: Format): string {
  const name = searchName(company.name);
  const source = company.source;
  return jobsFrom(company) === "careers" && source && isBoard(source)
    ? format.plural(t.meta.companyDescriptionSystem, company.jobs, {
        company: name,
        system: SOURCE_INFO[source].name,
      })
    : plainDescription(company, t, format, name);
}

// The description without the hiring system, as the JSON-LD gives it.
function plainDescription(
  company: CompanyPageData,
  t: JobWords,
  format: Format,
  name: string,
): string {
  const from = jobsFrom(company);
  const template =
    from === "careers"
      ? t.meta.companyDescription
      : from === "mixed"
        ? t.meta.companyDescriptionMixed
        : t.meta.companyDescriptionBoards;
  return format.plural(template, company.jobs, { company: name });
}

// "Updated <date>": the day the row was built, as a <time> a reader and a crawler can both read.
function Updated({ day, t, format }: { day: string; t: JobWords; format: Format }) {
  const at = Date.parse(`${day}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(at)) return null;
  const [before = "", after = ""] = t.company.updated.split("{date}");
  return (
    <p>
      {before}
      <time datetime={day}>
        {format.date(at, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
      </time>
      {after}
    </p>
  );
}

const shareText = (t: JobWords, format: Format, part: number, whole: number) =>
  fmt(t.stats.share, {
    percent: format.number(whole > 0 ? Math.round((part / whole) * 100) : 0),
  });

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

// A message's <link>…</link> as a link to href (src/i18n/rich.tsx's rule: tags are read before values go in).
function linked(template: string, href: string, values: Record<string, string>): Html {
  const parts: (Html | string)[] = [];
  let last = 0;
  for (const match of template.matchAll(/<link>([\s\S]*?)<\/link>/g)) {
    parts.push(fmt(template.slice(last, match.index), values));
    parts.push(<a href={href}>{fmt(match[1] ?? "", values)}</a>);
    last = match.index + match[0].length;
  }
  parts.push(fmt(template.slice(last), values));
  return <Fragment>{parts}</Fragment>;
}

type Tally = { key: string | number; label: string; n: number };

function Tallies({
  id,
  title,
  rows,
  t,
  format,
}: {
  id: string;
  title: string;
  rows: readonly Tally[];
  t: JobWords;
  format: Format;
}): Html {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <ul role="list" class="tl">
        {rows.map((row) => (
          <li>
            {row.label}
            <span>{format.plural(t.card.count, row.n)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const RELATED = {
  startupJobs: SEO_PATHS.startupJobs,
  companies: SEO_PATHS.companies,
  ats: SEO_PATHS.ats,
  jobMatch: SEO_PATHS.jobMatch,
} as const;

function Related({
  t,
  href,
  keys,
}: {
  t: JobWords;
  href: Localize;
  keys: readonly (keyof typeof RELATED)[];
}): Html {
  return (
    <section aria-labelledby="related-title" class="rl">
      <h2 id="related-title">{t.related.title}</h2>
      <ul role="list">
        {keys.map((key) => (
          <li>
            <a href={href(RELATED[key])}>
              <b>{t.related[key].title}</b>
              <span>{t.related[key].text}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function renderCompany(
  locale: Locale,
  company: CompanyPageData,
  assets: LeanAssets,
): Promise<string> {
  const path = companyPath(company.slug);
  const [t, product, words, locales, published] = await Promise.all([
    loadMessages(locale, "jobPages"),
    loadMessages(locale, "product"),
    shellWords(locale),
    publishedLocales(path),
    publishedPages(locale),
  ]);
  const href = localizer(locale, published);
  const format = formatFor(locale);
  const name = company.name;
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      title: companyTitle(company, t, format),
      description: companyDescription(company, t, format),
      path,
      locale,
      locales,
      noindex: !indexable(company.jobs),
    }),
  );
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.companiesCrumb, path: href(SEO_PATHS.companies) },
    { name, path: href(path) },
  ];
  const jsonLd = [
    breadcrumbJsonLd(crumbs, appUrl(), locale),
    companyJsonLd(
      {
        name,
        path,
        description: plainDescription(company, t, format, name),
        careers: company.careers,
        city: company.city,
      },
      appUrl(),
      locale,
    ),
  ];
  const percentOf = (n: number) =>
    format.number(company.jobs > 0 ? Math.round((n / company.jobs) * 100) : 0);
  const source = company.source;
  const guide = source && isAtsId(source) ? atsPath(source) : null;
  const city = company.city;
  const eyebrow = company.yc
    ? fmt(t.company.eyebrowYc, { batch: company.yc })
    : company.startup
      ? t.company.eyebrowStartup
      : t.company.eyebrow;
  const { detail } = company;
  const jobs = detail.jobs;
  const stats = [
    { label: t.stats.jobs, value: format.number(company.jobs) },
    { label: t.stats.remote, value: shareText(t, format, company.remote, company.jobs) },
    { label: t.stats.hybrid, value: shareText(t, format, company.hybrid, company.jobs) },
    { label: t.stats.city, value: city?.name ?? t.stats.none },
  ];
  const newTab = jobs.length > 0 || Boolean(company.careers);
  const letter = letterOf(company.slug);
  const languages: PageLanguage[] = locales.map((other) => ({
    locale: other,
    href: localizedPath(other, path),
  }));

  // The tailor actions (src/lean/client/a.ts tailorButtons) read the slug for analytics, this language's sign-in and
  // the label of the button the script adds to each job row (none in the HTML: 20 of them cost about 2 KB).
  const main = (
    <div
      class="co"
      data-c={company.slug}
      data-l={href(ROUTES.login)}
      data-t={jobs.length > 0 ? t.company.tailorJob : undefined}
    >
      <nav aria-label={product.common.breadcrumb}>
        <ol class="bc">
          {crumbs.map((crumb, index) =>
            index === crumbs.length - 1 ? (
              <li>
                <span aria-current="page">{crumb.name}</span>
              </li>
            ) : (
              <li>
                <a href={crumb.path}>{crumb.name}</a>
              </li>
            ),
          )}
        </ol>
      </nav>
      <header class="ph">
        <p>{eyebrow}</p>
        <h1>{fmt(t.company.title, { company: name })}</h1>
        <p>
          {format.plural(
            {
              careers: t.company.intro,
              mixed: t.company.introMixed,
              boards: t.company.introBoards,
            }[jobsFrom(company)],
            company.jobs,
            { company: name },
          )}
        </p>
        {company.built ? <Updated day={company.built} t={t} format={format} /> : null}
      </header>
      {jobs.length > 0 ? (
        <div class="ha">
          <a class="b p l" href="#jobs-title">
            {fmt(t.company.tailorCta, { company: searchName(name) })}
          </a>
          {PLANS.free.limits.tailor > 0 ? <p>{t.company.tailorFree}</p> : null}
        </div>
      ) : null}
      <dl aria-label={t.stats.label} class="st">
        {stats.map((stat) => (
          <div>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="apply-title" class="ap">
        <h2 id="apply-title">{fmt(t.company.applyTitle, { company: name })}</h2>
        <p>{applyLines(company, t, percentOf).join(" ")}</p>
        <p>{linked(t.company.applySteps, href(SEO_PATHS.jobMatch), { company: name })}</p>
        {guide || company.careers ? (
          <ul role="list">
            {guide && source ? (
              <li>
                <a href={href(guide)}>
                  {fmt(t.company.systemGuide, { system: SOURCE_INFO[source].name })}
                </a>
              </li>
            ) : null}
            {company.careers ? (
              <li>
                <a
                  href={company.careers}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-describedby={NEW_TAB_NOTE}
                  class="x"
                >
                  {fmt(t.company.careers, { company: name })}
                </a>
              </li>
            ) : null}
          </ul>
        ) : null}
      </section>
      <section aria-labelledby="jobs-title">
        <h2 id="jobs-title">{fmt(t.company.jobs, { company: name })}</h2>
        {jobs.length > 0 && company.jobs > jobs.length ? (
          <p class="i">
            {format.plural(t.company.moreJobs, company.jobs, {
              shown: format.number(jobs.length),
            })}
          </p>
        ) : null}
        {jobs.length > 0 ? (
          <JobRows jobs={jobs} t={t} format={format} href={href} linkCompany={false} />
        ) : (
          <p>{t.company.none}</p>
        )}
      </section>
      {detail.families.length > 1 ? (
        <Tallies
          id="roles-title"
          title={t.company.roles}
          rows={detail.families.map((tally) => ({
            key: tally.key,
            label: t.families[tally.key],
            n: tally.n,
          }))}
          t={t}
          format={format}
        />
      ) : null}
      {detail.cities.length > 1 ? (
        <Tallies
          id="cities-title"
          title={t.company.cities}
          rows={detail.cities.map((tally) => ({ key: tally.key, label: tally.name, n: tally.n }))}
          t={t}
          format={format}
        />
      ) : null}
      <Section id="more-title" title={t.directory.related}>
        {company.related && company.related.length > 0 ? (
          <CountRows
            rows={company.related.map((other) => ({
              label: <a href={href(companyPath(other.slug))}>{other.name}</a>,
              meta: format.plural(t.directory.jobs, other.jobs),
            }))}
          />
        ) : null}
        <p>
          <a href={href(companyLetterPath(letter))}>
            {fmt(t.directory.companyLetter, {
              letter: letter === DIGITS ? t.directory.digits : letter.toUpperCase(),
            })}
          </a>
        </p>
      </Section>
      <Related
        t={t}
        href={href}
        keys={
          company.startup
            ? ["startupJobs", "companies", "jobMatch"]
            : ["companies", "ats", "jobMatch"]
        }
      />
      {newTab ? <NewTabNote t={t} /> : null}
    </div>
  );

  return Document({
    locale,
    head: headTags({ meta: metadata, assets, jsonLd }),
    route: companyRoute(locale),
    words,
    languages,
    children: main,
  });
}

export type CompanyReader = (slug: string) => Promise<CompanyPageData | null>;

export type LeanPageResult = { status: 200 | 404; html: string; noindex: boolean };

// What the route handler answers for /<lang>/companies/<slug>. Route handlers get no layouts, so the language
// ([lang]/layout.tsx) and publishing (companies/layout.tsx) checks are here, before anything reads the database:
// an unknown language, a language that doesn't publish company pages, and a slug that can't be one are 404s
// without a read. A company with no jobs is a page, but never indexed. A failed read throws (no page is cached
// from it, so ISR keeps serving the last good one).
export async function companyPageFor(
  segment: string,
  slug: string,
  read: CompanyReader,
  assets: LeanAssets,
): Promise<LeanPageResult> {
  const found = localeFromSegment(segment);
  const locale = isEnabledLocale(found) ? found : null;
  const path = companyPath(slug);
  const missing = async (language: Locale): Promise<LeanPageResult> => ({
    status: 404,
    html: await renderNotFound(language, companyRoute(language), assets),
    noindex: true,
  });
  if (!locale) return missing("en");
  if (!(await isPublished(locale, path)) || !isSlug(slug)) return missing(locale);
  const company = await read(slug);
  if (!company) return missing(locale);
  return {
    status: 200,
    html: await renderCompany(locale, company, assets),
    noindex: !indexable(company.jobs),
  };
}
