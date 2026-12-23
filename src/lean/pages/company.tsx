/** @jsxImportSource @/lean */
// One company page (/companies/<slug>, and each language that publishes it) as plain HTML: the words, numbers and
// links of the App Router page it replaced, printed from the company's row by the ISR route handler in
// src/app/[lang]/(marketing)/companies/[slug]/route.ts (docs/page-weight/architecture.md, "D" pages). The output
// depends only on the row, the language and how many founders we know: the same row prints the same bytes, so an
// unchanged company never rewrites its cache entry.
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor, type Format } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizedPath, type Localize } from "@/i18n/pages";
import { isPublished, publishedLocales, publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/content/kept";
import { appUrl } from "@/lib/env";
import { emailConfigured, mailPostalAddress } from "@/features/notifications/lib/email";
import { DIGITS, letterOf } from "@/features/jobs/lib/companies/company-directory";
import type { CompanyPageData } from "@/features/jobs/lib/companies/company-pages";
import { indexable, isSlug } from "@/features/jobs/lib/companies/public-pages";
import { SOURCE_INFO } from "@/features/jobs/lib/read/sources";
import { BOARD_SOURCES, type JobSourceId } from "@/features/jobs/lib/types";
import { isAtsId } from "@/content/ats";
import { breadcrumbJsonLd, companyJsonLd } from "@/content/json-ld";
import {
  SEO_PATHS,
  atsPath,
  companyLetterPath,
  companyPath,
  companyViewPath,
} from "@/content/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Html } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";
import { JobRows, NewTabNote, type JobWords } from "./job-rows";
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

const searchName = (name: string) => name.replace(LEGAL_SUFFIX, "").trim() || name;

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
function jobsFrom(company: CompanyPageData): "careers" | "mixed" | "boards" {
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

// The jobs shown before the "Email me new <company> jobs" form: a phone's first screen shows a job or two, a
// desktop's about five, then the form.
const FIRST_JOBS = 5;

// "Email me new <company> jobs" with no account, as the server prints it; src/lean/client/company-alert.ts posts it to
// /api/company-alerts (double opt-in). Its words ride on the form: the bad email line, the confirm-your-email line,
// the failure and the too-many lines. Without the script it posts nothing (JSON only), so no email lands in an address.
function AlertForm({
  t,
  href,
  locale,
  slug,
  name,
}: {
  t: JobWords;
  href: Localize;
  locale: Locale;
  slug: string;
  name: string;
}): Html {
  const words = t.company.alert;
  return (
    <div class="ca" role="group" aria-labelledby="alert-title">
      <h3 id="alert-title">{fmt(words.title, { company: name })}</h3>
      <p>{fmt(words.text, { company: name })}</p>
      <form
        novalidate
        method="post"
        action="/api/company-alerts"
        data-ca={slug}
        data-g={locale}
        data-e={words.invalid}
        data-d={words.done}
        data-f={words.failed}
        data-x={words.limited}
      >
        <label for="ae" class="sr">
          {words.email}
        </label>
        <input
          type="email"
          name="email"
          id="ae"
          autocomplete="email"
          required
          maxlength={254}
          placeholder={words.email}
        />
        <label class="hp" aria-hidden="true">
          {words.trap}
          <input name="website" tabindex="-1" autocomplete="off" />
        </label>
        <button type="submit" class="b">
          {words.button}
        </button>
        <p role="status" aria-live="polite"></p>
      </form>
      <p>{linked(words.privacy, href(ROUTES.privacy), {})}</p>
    </div>
  );
}

// The email box shows only while sign-ups can be sent: an email service and the postal address every alert email's
// footer must carry (CAN-SPAM). Read where the page renders (the route handler, at request time), so the box appears
// with the deploy that sets them; without them /api/company-alerts answers 503 and the daily run sends nothing.
function companyAlertsOn(): boolean {
  return emailConfigured() && mailPostalAddress() !== null;
}

export async function renderCompany(
  locale: Locale,
  company: CompanyPageData,
  assets: LeanAssets,
  // founders: how many we know, never who. The page is the same for everyone and their names are Pro's.
  { alerts = companyAlertsOn(), founders = 0 }: { alerts?: boolean; founders?: number } = {},
): Promise<string> {
  const path = companyPath(company.slug);
  const [t, { founders: people }, product, words, locales, published] = await Promise.all([
    loadMessages(locale, "jobPages"),
    loadMessages(locale, "boardCompany"),
    loadMessages(locale, "product"),
    shellWords(locale),
    publishedLocales(path),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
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
  const newTab = jobs.length > 0;
  const letter = letterOf(company.slug);
  const languages: PageLanguage[] = locales.map((other) => ({
    locale: other,
    href: localizedPath(other, path),
  }));

  // The job rows' actions (src/lean/client/a.ts tailorButtons) read the slug for analytics, this language's sign-in
  // and match check, and the labels of the link and button the script adds to each row (none in the HTML: 20 of each
  // cost about 5 KB).
  const main = (
    <div
      class="co"
      data-c={company.slug}
      data-l={href(ROUTES.login)}
      data-m={jobs.length > 0 ? href(SEO_PATHS.jobMatch) : undefined}
      data-s={jobs.length > 0 ? t.company.matchJob : undefined}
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
      <section aria-labelledby="jobs-title" class="jl">
        <h2 id="jobs-title">{fmt(t.company.jobs, { company: name })}</h2>
        {jobs.length > 0 && company.jobs > jobs.length ? (
          <p class="i">
            {format.plural(t.company.moreJobs, company.jobs, {
              shown: format.number(jobs.length),
            })}
          </p>
        ) : null}
        {jobs.length > 0 ? (
          <JobRows jobs={jobs.slice(0, FIRST_JOBS)} t={t} format={format} href={href} />
        ) : (
          <p>{t.company.none}</p>
        )}
        {alerts ? (
          <AlertForm
            t={t}
            href={href}
            locale={locale}
            slug={company.slug}
            name={searchName(name)}
          />
        ) : null}
        {jobs.length > FIRST_JOBS ? (
          <JobRows jobs={jobs.slice(FIRST_JOBS)} t={t} format={format} href={href} unlock={false} />
        ) : null}
      </section>
      <dl aria-label={t.stats.label} class="st">
        {stats.map((stat) => (
          <div>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>
      {founders > 0 ? (
        <section aria-labelledby="founders-title">
          <h2 id="founders-title">{people.title}</h2>
          <p>
            {format.plural(people.know, founders, { company: name })} {people.pro}{" "}
            <a href={localizedPath(locale, companyViewPath(company.slug))}>
              {format.plural(people.see, founders)}
            </a>
          </p>
        </section>
      ) : null}
      <section aria-labelledby="apply-title" class="ap">
        <h2 id="apply-title">{fmt(t.company.applyTitle, { company: name })}</h2>
        <p>{applyLines(company, t, percentOf).join(" ")}</p>
        <p>{linked(t.company.applySteps, href(SEO_PATHS.jobMatch), { company: name })}</p>
        {/* No link to the employer's own job board: it lists every opening, and apply links are Pro's. */}
        {guide && source ? (
          <ul role="list">
            <li>
              <a href={href(guide)}>
                {fmt(t.company.systemGuide, { system: SOURCE_INFO[source].name })}
              </a>
            </li>
          </ul>
        ) : null}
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
  // How many founders of a company we know.
  foundersOf: (slug: string) => Promise<number>,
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
  const [company, founders] = await Promise.all([read(slug), foundersOf(slug)]);
  if (!company) return missing(locale);
  return {
    status: 200,
    html: await renderCompany(locale, company, assets, { founders }),
    noindex: !indexable(company.jobs),
  };
}
