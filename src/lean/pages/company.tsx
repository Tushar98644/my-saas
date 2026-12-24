/** @jsxImportSource @/lean */
import { fullTitle, pageMetadata, type PageMetadataOptions } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { isEnabledLocale, localeFromSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor, type Format } from "@/i18n/intl";
import type { PluralForms } from "@/i18n/types";
import { loadMessages, type Messages } from "@/i18n/messages";
import { localizedPath, type Localize } from "@/i18n/pages";
import { isPublished, publishedLocales, publishedPages } from "@/i18n/publish";
import { keptLinks } from "@/content/kept";
import { picture } from "@/lib/assets/pictures";
import { appUrl } from "@/lib/env";
import { emailConfigured, mailPostalAddress } from "@/features/notifications/lib/email";
import { DIGITS, letterOf } from "@/features/jobs/lib/companies/company-directory";
import type { CompanyPageData } from "@/features/jobs/lib/companies/company-pages";
import { indexable, isSlug } from "@/features/jobs/lib/companies/public-pages";
import { jobListPath, listsNear, listTitle } from "@/features/jobs/lib/lists/lists";
import { SOURCE_INFO } from "@/features/jobs/lib/read/sources";
import { loadLogos } from "@/features/companies/lib/facts/logos";
import type { CompanyAbout } from "@/features/companies/lib/facts/types";
import { BOARD_SOURCES, type JobSourceId } from "@/features/jobs/lib/types";
import { atsGuide, extensionFills, isAtsId } from "@/content/ats";
import { breadcrumbJsonLd, companyJsonLd } from "@/content/json-ld";
import { atsTranslation } from "@/content/locales";
import {
  BOARD_PATHS,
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
import { Crumbs, FaqList, type LeanFaq } from "./guide-parts";
import { JobRows, NEW_TAB_NOTE, NewTabNote, type JobWords } from "./job-rows";
import { Bars, Card, jobRelated, NextPages, Numbers, shareText } from "./list-parts";
import { renderNotFound } from "./not-found";
import { Mark } from "./startup-parts";

export function companyRoute(locale: Locale): string {
  const route = "/companies/[slug]";
  return locale === "en" ? route : `/[lang]${route}`;
}

const isBoard = (source: JobSourceId) => (BOARD_SOURCES as readonly string[]).includes(source);

// A legal suffix ("Inc.", "s.r.o.") only makes the search title longer than Google shows.
const LEGAL_SUFFIX =
  /,?\s+(inc\.?|llc|l\.l\.c\.|ltd\.?|limited|gmbh|s\.r\.o\.|corp\.?|corporation|plc|ag|s\.a\.|b\.v\.|bv|pty\.? ltd\.?)$/i;

const searchName = (name: string) => name.replace(LEGAL_SUFFIX, "").trim() || name;

const TITLE_ROOM = 60;
const DESCRIPTION_ROOM = 155;

// No month here: it would change every page on the 1st.
function companyTitle(
  company: CompanyPageData,
  t: JobWords,
  format: Format,
): Pick<PageMetadataOptions, "title" | "absoluteTitle"> {
  const values = { company: searchName(company.name) };
  if (!(company.jobs > 0)) return { title: fmt(t.meta.companyTitleNone, values) };
  const title = format.plural(t.meta.companyTitle, company.jobs, values);
  const pay = headlinePay(company);
  const longer =
    company.source === "workday" && jobsFrom(company) === "careers"
      ? fmt(t.meta.companyTitleSystem, { title, system: SOURCE_INFO.workday.name })
      : pay &&
        fmt(t.meta.companyTitlePay, {
          title,
          pay:
            pay.per === "hour"
              ? payText(pay.median, pay, t, format)
              : moneyOf(pay.median, pay, format),
        });
  return (
    [longer, title]
      .flatMap((text) => (text ? [{ title: text }, { title: text, absoluteTitle: true }] : []))
      .find((form) => fullTitle(form).length <= TITLE_ROOM) ?? { title, absoluteTitle: true }
  );
}

// "careers" only when every job is from its own hiring system; an old row has no sources list.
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

// No day here: outside <time> it would be in the stored page's hash (company-html.ts).
function hiringShort(company: CompanyPageData, { meta }: JobWords, format: Format): string {
  const values = { company: searchName(company.name) };
  return company.jobs > 0
    ? format.plural(meta.companyDescription, company.jobs, values)
    : fmt(meta.companyDescriptionNone, values);
}

function companyDescription(
  company: CompanyPageData,
  summary: string | null,
  t: JobWords,
  format: Format,
): string {
  const { source, jobs, remote } = company;
  const { meta } = t;
  const answer = hiringShort(company, t, format);
  if (!(jobs > 0)) return answer;
  const pay = headlinePay(company);
  const lines = [
    [pay && fmt(meta.companyDescriptionPay, { pay: payText(pay.median, pay, t, format) })],
    [summary],
    [
      remote > 0 &&
        fmt(meta.companyDescriptionRemote, { share: shareText(t, format, remote, jobs) }),
    ],
    [
      source &&
        isBoard(source) &&
        fmt(meta.companyDescriptionSystem, { system: SOURCE_INFO[source].name }),
      meta.companyDescriptionApply,
    ],
    [meta.companyDescriptionDaily],
  ];
  return lines.reduce((text, forms) => {
    const next = forms.find((form) => form && `${text} ${form}`.length <= DESCRIPTION_ROOM);
    return next ? `${text} ${next}` : text;
  }, answer);
}

const dayAt = (day: string) => Date.parse(`${day}T00:00:00Z`);

// The day the row was built, so a page that isn't written again stays true.
const builtDay = ({ built = "" }: CompanyPageData): string | null =>
  /^\d{4}-\d{2}-\d{2}$/.test(built) && !Number.isNaN(dayAt(built)) ? built : null;

// Only inside <time> does a day stay out of the stored page's hash (company-html.ts).
function dated(text: string, day: string, format: Format): Html {
  const [before = "", after = ""] = text.split("{date}");
  return (
    <Fragment>
      {before}
      <time datetime={day}>
        {format.date(dayAt(day), {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        })}
      </time>
      {after}
    </Fragment>
  );
}

function hiringLine(
  company: CompanyPageData,
  t: JobWords,
  format: Format,
  day: string | null,
): Html | string {
  if (!day) return hiringShort(company, t, format);
  const values = { company: searchName(company.name) };
  return dated(
    company.jobs > 0
      ? format.plural(t.company.hiring, company.jobs, values)
      : fmt(t.company.hiringNone, values),
    day,
    format,
  );
}

function Updated({
  day,
  newWeek,
  t,
  format,
}: {
  day: string;
  newWeek: number;
  t: JobWords;
  format: Format;
}) {
  return (
    <span>
      {dated(t.company.updated, day, format)}
      {newWeek > 0 ? ` · ${format.plural(t.company.newWeek, newWeek)}` : null}
    </span>
  );
}

type Pay = NonNullable<CompanyPageData["detail"]["pay"]>;

const moneyOf = (amount: number, { currency, per }: Pay, format: Format) =>
  format.currency(
    amount,
    currency,
    per === "hour"
      ? { trailingZeroDisplay: "stripIfInteger" }
      : { notation: "compact", maximumSignificantDigits: 3 },
  );

const payText = (amount: number, pay: Pay, t: JobWords, format: Format) =>
  fmt(pay.per === "hour" ? t.company.perHour : t.company.perYear, {
    pay: moneyOf(amount, pay, format),
  });

// Speaks for the whole company, so at least half of its open jobs must be behind it.
const headlinePay = ({ jobs, detail: { pay } }: CompanyPageData): Pay | null =>
  pay && pay.n * 2 >= jobs ? pay : null;

async function systemNote(locale: Locale, source: JobSourceId | null): Promise<string | null> {
  if (!source || !isAtsId(source)) return null;
  const { notes } = atsGuide(source, await atsTranslation(locale));
  const note = notes.find(({ topic }) => topic === "file") ?? notes[0];
  return note ? `${note.fact} ${note.todo}` : null;
}

const COUNTRIES_SHOWN = 3;

function placesText(
  tallies: readonly { key: string; n: number }[],
  words: { all: string; more: PluralForms },
  format: Format,
  counts: boolean,
): string {
  const names = new Intl.DisplayNames([format.locale], { type: "region" });
  const list = tallies.slice(0, COUNTRIES_SHOWN).map(({ key, n }) => {
    const name = names.of(key) ?? key;
    return counts ? `${name} (${format.number(n)})` : name;
  });
  const more = tallies.length - list.length;
  return more > 0
    ? format.plural(words.more, more, { places: list.join(", ") })
    : fmt(words.all, { places: list.join(", ") });
}

// No FAQPage data: Google stopped showing FAQ results.
function questions(
  company: CompanyPageData,
  t: JobWords,
  format: Format,
  day: string | null,
): LeanFaq[] {
  const { jobs, remote, hybrid, detail } = company;
  const words = t.company;
  const values = { company: searchName(company.name) };
  const { levels = [], remoteIn = [] } = detail;
  const list: LeanFaq[] = [
    ...(day
      ? [
          {
            question: fmt(words.hiringQuestion, values),
            answer: hiringLine(company, t, format, day),
          },
          {
            question: fmt(words.countQuestion, values),
            answer: dated(format.plural(words.countAnswer, jobs, values), day, format),
          },
        ]
      : []),
    {
      question: fmt(words.remote, values),
      answer: [
        remote > 0
          ? format.plural(words.remoteYes, remote, {
              total: format.number(jobs),
              share: shareText(t, format, remote, jobs),
            })
          : words.remoteNo,
        hybrid > 0 && format.plural(words.hybrid, hybrid),
        remote > 0 &&
          remoteIn.length > 0 &&
          placesText(remoteIn, { all: words.remoteIn, more: words.remoteInMore }, format, false),
      ]
        .filter(Boolean)
        .join(" "),
    },
  ];
  if (levels.length > 0) {
    const open = (["intern", "junior"] as const).flatMap((level) => {
      const n = levels.find(({ key }) => key === level)?.n;
      return n ? [format.plural(level === "intern" ? words.interns : words.juniors, n)] : [];
    });
    list.push({
      question: fmt(words.entry, values),
      answer: open.length > 0 ? fmt(words.entryYes, { jobs: format.list(open) }) : words.entryNo,
    });
  }
  return list;
}

function linked(
  template: string,
  href: string,
  values: Record<string, string>,
  rel?: string,
): Html {
  const parts: (Html | string)[] = [];
  let last = 0;
  for (const match of template.matchAll(/<link>([\s\S]*?)<\/link>/g)) {
    parts.push(fmt(template.slice(last, match.index), values));
    parts.push(
      <a href={href} rel={rel}>
        {fmt(match[1] ?? "", values)}
      </a>,
    );
    last = match.index + match[0].length;
  }
  parts.push(fmt(template.slice(last), values));
  return <Fragment>{parts}</Fragment>;
}

function PayCard({
  pay,
  name,
  levels,
  t,
  format,
}: {
  pay: Pay;
  name: string;
  levels: Messages["board"]["level"];
  t: JobWords;
  format: Format;
}): Html {
  const money = (amount: number) => moneyOf(amount, pay, format);
  const spread = pay.p75 - pay.p25;
  return (
    <Card id="pay-title" title={fmt(t.company.payTitle, { company: name })} paint="sky">
      <p>
        {[
          fmt(t.company.payMiddle, { pay: payText(pay.median, pay, t, format) }),
          spread > 0 && fmt(t.company.payRange, { low: money(pay.p25), high: money(pay.p75) }),
          fmt(t.company.payFrom, { count: format.number(pay.n) }),
        ]
          .filter(Boolean)
          .join(" ")}
      </p>
      {pay.levels.length > 1 ? (
        <Bars
          rows={pay.levels.map((row) => ({
            label: levels[row.key],
            meta: payText(row.median, pay, t, format),
            n: row.median,
          }))}
        />
      ) : spread > 0 ? (
        <div
          class="rg"
          aria-hidden="true"
          style={`--m:${Math.round(((pay.median - pay.p25) / spread) * 100)}%`}
        >
          <i></i>
          <span>{money(pay.p25)}</span>
          <span>{money(pay.p75)}</span>
        </div>
      ) : null}
    </Card>
  );
}

const siteName = (website: string) =>
  website.replace(/^https?:\/\/(?:www\.)?/, "").replace(/\/$/, "");

const sentence = (summary: string) => summary.replace(/[.\s]*$/, ".");

function aboutFacts(
  { founded, hq, industry, size }: CompanyAbout,
  words: Messages["board"]["panel"],
  format: Format,
): { label: string; value: string }[] {
  const people = size?.replace(/\d+/g, (digits) => format.number(Number(digits))).replace("-", "–");
  return [
    { label: words.founded, value: founded && String(founded) },
    { label: words.office, value: hq },
    { label: words.industry, value: industry },
    { label: words.size, value: people },
  ].flatMap(({ label, value }) => (value ? [{ label, value }] : []));
}

async function visaCard(visa: { path: string; text: string }) {
  const { title, posts } = await loadMessages("en", "visaSponsors");
  return { ...visa, title, link: posts.title };
}

const ROW_TALL = 74;
const BAR_TALL = 47;
const barsTall = (rows: number, text = 0) =>
  [92 + text + Math.ceil(rows / 2) * BAR_TALL, 92 + text * 2 + rows * BAR_TALL] as const;

type Block = { tall: readonly [wide: number, side: number]; html: Html };

function inColumns(wide: number, side: number, blocks: readonly (Block | false)[]) {
  const columns = { wide: [] as Html[], side: [] as Html[] };
  for (const block of blocks) {
    if (!block) continue;
    if (side <= wide) {
      columns.side.push(block.html);
      side += block.tall[1];
    } else {
      columns.wide.push(block.html);
      wide += block.tall[0];
    }
  }
  return columns;
}

const FIRST_JOBS = 5;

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
    <section class="sa ca" aria-labelledby="alert-title">
      <h2 id="alert-title">{fmt(words.title, { company: name })}</h2>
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
    </section>
  );
}

// Every email's footer must carry a postal address (CAN-SPAM), so without one there are no alerts.
function companyAlertsOn(): boolean {
  return emailConfigured() && mailPostalAddress() !== null;
}

export async function renderCompany(
  locale: Locale,
  company: CompanyPageData,
  assets: LeanAssets,
  // founders: how many we know, never who.
  {
    alerts = companyAlertsOn(),
    founders = 0,
    about = {},
    lists = new Set(),
    visa = null,
  }: {
    alerts?: boolean;
    founders?: number;
    about?: CompanyAbout;
    lists?: ReadonlySet<string>;
    visa?: { path: string; text: string } | null;
  } = {},
): Promise<string> {
  const path = companyPath(company.slug);
  const [t, { level, panel }, { cards }, { founders: people }, product, words, locales, published] =
    await Promise.all([
      loadMessages(locale, "jobPages"),
      loadMessages(locale, "board"),
      loadMessages(locale, "jobs"),
      loadMessages(locale, "boardCompany"),
      loadMessages(locale, "product"),
      shellWords(locale),
      publishedLocales(path),
      publishedPages(locale),
    ]);
  const href = keptLinks(locale, published);
  const format = formatFor(locale);
  const name = company.name;
  const short = searchName(name);
  const near =
    locale === "en"
      ? listsNear(
          {
            titles: company.detail.jobs.map((job) => job.title),
            country: company.city?.country ?? null,
          },
          lists,
        )
      : [];
  const { detail } = company;
  const { pay = null, countries = [], newWeek = 0 } = detail;
  const headline = headlinePay(company);
  const visaLine = visa && locale === "en" ? await visaCard(visa) : null;
  const summary = about.summary ? sentence(about.summary) : null;
  const facts = aboutFacts(about, panel, format);
  const description = companyDescription(company, locale === "en" ? summary : null, t, format);
  const metadata = await withRootMetadata(
    locale,
    pageMetadata({
      ...companyTitle(company, t, format),
      description,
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
        description,
        city: company.city,
      },
      appUrl(),
      locale,
    ),
  ];
  const source = company.source;
  const system = source && isBoard(source) ? SOURCE_INFO[source].name : null;
  const guide = source && isAtsId(source) ? atsPath(source) : null;
  const note = await systemNote(locale, source);
  const city = company.city ?? detail.cities[0];
  const eyebrow = company.yc
    ? fmt(t.company.eyebrowYc, { batch: company.yc })
    : company.startup
      ? t.company.eyebrowStartup
      : t.company.eyebrow;
  const jobs = detail.jobs;
  const stats = [
    { label: t.stats.jobs, value: format.number(company.jobs) },
    headline && { label: t.stats.pay, value: payText(headline.median, headline, t, format) },
    company.remote > 0 && {
      label: t.stats.remote,
      value: shareText(t, format, company.remote, company.jobs),
    },
    city && { label: t.stats.city, value: city.name },
    company.hybrid > 0 && {
      label: t.stats.hybrid,
      value: shareText(t, format, company.hybrid, company.jobs),
    },
    newWeek > 0 && { label: t.stats.new, value: format.number(newWeek) },
  ]
    .filter((stat) => !!stat)
    .slice(0, 4);
  const view = localizedPath(locale, companyViewPath(company.slug));
  const rows = { t, facts: { level, pay: cards }, format, view };
  const letter = letterOf(company.slug);
  const languages: PageLanguage[] = locales.map((other) => ({
    locale: other,
    href: localizedPath(other, path),
  }));

  const counts = (rows: readonly { label: string; n: number }[]) =>
    rows.map((row) => ({ ...row, meta: format.plural(t.card.count, row.n) }));
  const rest = jobs.slice(FIRST_JOBS);
  const day = builtDay(company);
  const asked = company.jobs > 0 ? questions(company, t, format, day) : [];
  const related = company.related ?? [];
  const { wide, side } = inColumns(
    140 + jobs.length * ROW_TALL,
    (pay ? 200 + pay.levels.length * BAR_TALL : 0) +
      (alerts ? 350 : 0) +
      (visaLine ? 190 : 0) +
      (facts.length > 0 ? 75 + facts.length * 33 : 0) +
      (founders > 0 ? 180 : 0),
    [
      detail.families.length > 1 && {
        tall: barsTall(detail.families.length),
        html: (
          <Card id="roles-title" title={t.company.roles} paint="iris">
            <Bars
              rows={counts(detail.families.map(({ key, n }) => ({ label: t.families[key], n })))}
            />
          </Card>
        ),
      },
      detail.cities.length > 1 && {
        tall: barsTall(detail.cities.length, countries.length > 0 ? 35 : 0),
        html: (
          <Card id="cities-title" title={t.company.cities} paint="iris">
            {countries.length > 0 ? (
              <p>
                {placesText(
                  countries,
                  { all: t.company.countries, more: t.company.countriesMore },
                  format,
                  true,
                )}
              </p>
            ) : null}
            <Bars rows={counts(detail.cities.map(({ name: label, n }) => ({ label, n })))} />
          </Card>
        ),
      },
      {
        tall: [290, 480],
        html: (
          <Card
            id="apply-title"
            title={
              system
                ? fmt(t.company.applyTitleSystem, { company: short, system })
                : fmt(t.company.applyTitle, { company: short })
            }
            paint="pink"
          >
            {system ? (
              <p>
                {[fmt(t.company.applySystem, { company: name, system }), note]
                  .filter(Boolean)
                  .join(" ")}
                {extensionFills(source) ? (
                  <Fragment>
                    {" "}
                    {linked(t.company.applyExtension, href(BOARD_PATHS.extension), { system })}
                  </Fragment>
                ) : null}
              </p>
            ) : null}
            {jobs.length > 0 ? (
              <p>{linked(t.company.applySteps, href(SEO_PATHS.jobMatch), { company: name })}</p>
            ) : null}
            {/* No link to the employer's own job board: it lists every opening, and apply links are Pro's. */}
            {guide && source ? (
              <p>
                <a href={href(guide)}>
                  {fmt(t.company.systemGuide, { system: SOURCE_INFO[source].name })}
                </a>
              </p>
            ) : null}
          </Card>
        ),
      },
      asked.length > 0 && {
        tall: [66 + asked.length * 53, 92 + asked.length * 62],
        html: (
          <section aria-labelledby="questions-title" class="sa">
            <h2 id="questions-title">{fmt(t.company.questions, { company: short })}</h2>
            <FaqList items={asked} />
          </section>
        ),
      },
      {
        tall: [113 + related.length * 22, 113 + related.length * 44],
        html: (
          <section aria-labelledby="more-title" class="sa">
            <h2 id="more-title">{t.directory.related}</h2>
            {related.length > 0 ? (
              <ul role="list">
                {related.map((other) => (
                  <li>
                    <a href={href(companyPath(other.slug))}>
                      <Mark company={other.name} slug={other.slug} />
                      <span>{other.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
            <p>
              <a href={href(companyLetterPath(letter))}>
                {fmt(t.directory.companyLetter, {
                  letter: letter === DIGITS ? t.directory.digits : letter.toUpperCase(),
                })}
              </a>
            </p>
          </section>
        ),
      },
      near.length > 0 && {
        tall: [92 + near.length * 19, 92 + near.length * 38],
        html: (
          <Card id="near-title" title={(await loadMessages("en", "jobLists")).near} paint="iris">
            <ul role="list">
              {near.map((list) => (
                <li>
                  <a href={jobListPath(list)}>{listTitle(list)}</a>
                </li>
              ))}
            </ul>
          </Card>
        ),
      },
    ],
  );

  const main = (
    <div
      class="co sj"
      data-c={company.slug}
      data-l={href(ROUTES.login)}
      data-m={jobs.length > 0 ? href(SEO_PATHS.jobMatch) : undefined}
      data-s={jobs.length > 0 ? t.company.matchJob : undefined}
      data-t={jobs.length > 0 ? t.company.tailorJob : undefined}
    >
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <header class="sh">
        <div>
          <div class="hm">
            <Mark company={name} slug={company.slug} />
            <h1>{fmt(t.company.title, { company: name })}</h1>
          </div>
          <p>
            {summary ? (
              <Fragment>
                <b lang={locale === "en" ? undefined : "en"}>{summary}</b>{" "}
              </Fragment>
            ) : null}
            {hiringLine(company, t, format, day)}
            {company.jobs > 0
              ? ` ${format.plural(
                  {
                    careers: t.company.intro,
                    mixed: t.company.introMixed,
                    boards: t.company.introBoards,
                  }[jobsFrom(company)],
                  company.jobs,
                )}`
              : null}
            {about.website ? (
              <Fragment>
                {" "}
                <a
                  href={about.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-describedby={NEW_TAB_NOTE}
                >
                  {siteName(about.website)}
                </a>
              </Fragment>
            ) : null}
          </p>
          <p class="hu">
            {company.startup || company.yc ? <em>{eyebrow}</em> : <span>{eyebrow}</span>}
            {day ? <Updated day={day} newWeek={newWeek} t={t} format={format} /> : null}
          </p>
          <Numbers label={t.stats.label} stats={stats} />
        </div>
        <img src={picture("/board/company.avif")} alt="" width={430} height={347} />
      </header>
      <div class="sw cw">
        <section aria-labelledby="jobs-title" class={rest.length > 0 ? "jc jf" : "jc"}>
          <h2 id="jobs-title">{fmt(t.company.jobs, { company: name })}</h2>
          {jobs.length > 0 ? (
            <Fragment>
              <p>
                {linked(
                  company.jobs > jobs.length
                    ? format.plural(t.company.moreJobs, company.jobs, {
                        shown: format.number(jobs.length),
                      })
                    : t.company.liveJobs,
                  view,
                  {},
                  "nofollow",
                )}
              </p>
              <JobRows jobs={jobs.slice(0, FIRST_JOBS)} {...rows} />
            </Fragment>
          ) : (
            <p>{t.company.none}</p>
          )}
        </section>
        <aside>
          {pay ? <PayCard pay={pay} name={short} levels={level} t={t} format={format} /> : null}
          {alerts ? (
            <AlertForm t={t} href={href} locale={locale} slug={company.slug} name={short} />
          ) : null}
          {visaLine ? (
            <section aria-labelledby="visa-title" class="sa">
              <h2 id="visa-title">{fmt(visaLine.title, { company: short })}</h2>
              <p>{visaLine.text}</p>
              <p>
                <a href={visaLine.path}>{visaLine.link}</a>
              </p>
            </section>
          ) : null}
          {facts.length > 0 ? (
            <section aria-labelledby="about-title" class="sa">
              <h2 id="about-title">{fmt(panel.aboutCompany, { company: short })}</h2>
              <dl>
                {facts.map(({ label, value }) => (
                  <div>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          {founders > 0 ? (
            <section aria-labelledby="founders-title" class="sa">
              <h2 id="founders-title">{people.title}</h2>
              <p>
                {format.plural(people.know, founders, { company: name })} {people.pro}
              </p>
              <p>
                <a href={view}>{format.plural(people.see, founders)}</a>
              </p>
            </section>
          ) : null}
          {side}
        </aside>
        <div class="cm">
          {rest.length > 0 ? (
            <section aria-labelledby="jobs-title" class="jc">
              <JobRows jobs={rest} {...rows} unlock={false} />
            </section>
          ) : null}
          {wide}
        </div>
      </div>
      <NextPages
        title={t.related.title}
        links={jobRelated(
          t,
          href,
          company.startup
            ? ["startupJobs", "companies", "jobMatch"]
            : ["companies", "ats", "jobMatch"],
        )}
      />
      {jobs.length > 0 || about.website ? <NewTabNote t={t} /> : null}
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

// The language and publishing checks come before any read; a failed read throws.
export async function companyPageFor(
  segment: string,
  slug: string,
  read: CompanyReader,
  assets: LeanAssets,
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
  const [company, founders] = await Promise.all([read(slug), foundersOf(slug), loadLogos()]);
  if (!company) return missing(locale);
  return {
    status: 200,
    html: await renderCompany(locale, company, assets, { founders }),
    noindex: !indexable(company.jobs),
  };
}
