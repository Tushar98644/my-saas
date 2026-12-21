/** @jsxImportSource @/lean */
// The job list pages (/jobs, /jobs/<subject>, /jobs/<subject>/<place>; src/features/jobs/lib/lists) as plain HTML, in the startup
// jobs pages' look: the newest jobs, who is hiring, what it pays, and the lists next to this one. In English only.
// Written to R2 by src/features/jobs/lib/files/job-lists.ts; the output depends only on the arguments.
import { picture } from "@/lib/assets/pictures";
import { LEVEL_LABEL, moneyText, payText, titleText } from "@/features/board/components/format";
import { logoLetter } from "@/features/board/components/logo-letter";
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { fmt } from "@/i18n/fmt";
import { formatFor } from "@/i18n/intl";
import { loadMessages, type Messages } from "@/i18n/messages";
import type { BoardJob, BoardResponse } from "@/features/board/lib/board";
import { appUrl } from "@/lib/env";
import { SENIORITIES } from "@/features/jobs/lib/feed/types";
import {
  byPlaceWorth,
  jobListPath,
  JOB_LISTS_PATH,
  JOBS_TO_KEEP_A_LIST,
  listSaid,
  listTitle,
  whatTitle,
  type JobList,
} from "@/features/jobs/lib/lists/lists";
import { FIELDS } from "@/features/jobs/lib/lists/subjects";
import { breadcrumbJsonLd } from "@/content/json-ld";
import { companyPath, SEO_PATHS } from "@/content/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import type { Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import { Crumbs, guideContext, type GuideContext } from "./guide-parts";
import { Glance, Group, Head, Pills, ResumeCard, TopCompanies, type Pill } from "./startup-parts";

const LOCALE = "en" as const;
const LIST_ROUTE = "/jobs/[subject]/[place]";
// A card of links holds this many at most: the best places and the biggest lists first.
const LINKS = 12;
const HUB_CITIES = 24;
const IMAGE = picture("/board/map.webp");

const DAY: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", timeZone: "UTC" };
const LONG_DAY: Intl.DateTimeFormatOptions = {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
};

type Words = Messages["jobLists"];

const format = formatFor(LOCALE);
const count = (n: number) => format.number(n);

// "1,200+" for 1,234, so a title stays true while the day's jobs come and go.
export function aboutCount(n: number): string {
  const step = n >= 1_000 ? 100 : n >= 100 ? 10 : 1;
  return step === 1 ? count(n) : `${count(Math.floor(n / step) * step)}+`;
}

const boardLink = (params: Readonly<Record<string, string>>) =>
  `${ROUTES.home}?${new URLSearchParams(params)}`;

const placeOf = (job: BoardJob) => {
  const parts = job.place.split(" · ").map((part) => part.trim());
  return parts.find((part) => part && !/^(remote|hybrid)$/i.test(part)) ?? "";
};

// One job: the row opens it on the board, inside this same search.
function Row({
  job,
  list,
  pages,
  words,
}: {
  job: BoardJob;
  list: JobList;
  pages: ReadonlySet<string>;
  words: Words;
}): Html {
  const place = placeOf(job);
  const slug = job.companySlug;
  const pay = job.pay ? payText(job.pay) : "";
  // "Remote, US" already says it.
  const way =
    job.workplace && !/\bremote\b/i.test(place)
      ? { remote: words.remote, hybrid: words.hybrid, onsite: undefined }[job.workplace]
      : undefined;
  return (
    <li>
      {job.logo ? (
        <img
          class="lo"
          src={job.logo}
          alt=""
          width={40}
          height={40}
          loading="lazy"
          decoding="async"
        />
      ) : (
        <i class="lo" aria-hidden="true">
          {logoLetter(job.company)}
        </i>
      )}
      <h3>
        <a href={boardLink({ ...list.params, job: job.id })} rel="nofollow">
          {titleText(job.title)}
        </a>
      </h3>
      <p>
        {slug && pages.has(slug) ? (
          <a href={companyPath(slug)}>{job.company}</a>
        ) : (
          <b>{job.company}</b>
        )}
        {place ? (
          <span>
            {place}
            {job.places ? ` +${job.places}` : ""}
          </span>
        ) : null}
        {way ? <span>{way}</span> : null}
        {pay ? <em>{pay}</em> : null}
      </p>
      <time datetime={job.postedAt.slice(0, 10)}>{format.date(Date.parse(job.postedAt), DAY)}</time>
    </li>
  );
}

const choices = (lists: readonly JobList[], label: (list: JobList) => string) =>
  lists.map((list) => ({ label: label(list), href: jobListPath(list), count: count(list.total) }));

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const placeName = (list: JobList) => capital((list.place?.said ?? "").replace(/^the /, ""));

const Resume = ({ ctx }: { ctx: GuideContext }): Html => (
  <ResumeCard
    title={ctx.seo.checkCta.title}
    text={ctx.seo.checkCta.text}
    match={{ href: ctx.href(SEO_PATHS.jobMatch), label: ctx.product.common.checkButtons.match }}
    check={{ href: ctx.href(ROUTES.studio), label: ctx.product.common.checkButtons.check }}
  />
);

// The lists next to this one, all of them pages that exist.
export function nextTo(list: JobList, lists: readonly JobList[]) {
  const same = lists.filter(
    (other) =>
      other.path !== list.path &&
      other.subject.slug === list.subject.slug &&
      other.remote === list.remote &&
      other.place,
  );
  const here = list.place?.country;
  const cities = same
    .filter(({ place }) => place!.kind === "city" && (!here || place!.country === here))
    .sort((a, b) => b.total - a.total)
    .slice(0, LINKS);
  const countries = same
    .filter(({ place }) => place!.kind === "country")
    .sort(byPlaceWorth)
    .slice(0, LINKS);
  // Other work in the same place, the same field's first.
  const others = lists
    .filter(
      (other) =>
        other.place?.slug === list.place?.slug &&
        other.subject.slug !== list.subject.slug &&
        other.subject.field !== "kind" &&
        !other.remote,
    )
    .sort(
      (a, b) =>
        Number(b.subject.field === list.subject.field) -
          Number(a.subject.field === list.subject.field) || b.total - a.total,
    )
    .slice(0, LINKS);
  const at = (subject: string, remote: boolean, place: string | undefined) =>
    lists.find(
      (other) =>
        other.subject.slug === subject && other.remote === remote && other.place?.slug === place,
    );
  const place = list.place?.slug;
  const country = lists.find(
    ({ place: of }) => of?.kind === "country" && of.country === list.place?.country,
  )?.place?.slug;
  const ways = [
    place ? at(list.subject.slug, list.remote, undefined) : undefined,
    list.subject.field === "kind" ? undefined : at(list.subject.slug, !list.remote, place),
    list.place?.kind === "city" ? at(list.subject.slug, list.remote, country) : undefined,
    list.subject.slug === "in" ? undefined : at("in", false, place),
    list.subject.slug === "remote" ? undefined : at("remote", true, place),
    at("visa-sponsorship", false, place),
    at("entry-level", false, place),
    at("internships", false, place),
    at("part-time", false, place),
  ];
  const pills = [...new Set(ways)].filter(
    (other): other is JobList => !!other && other.path !== list.path,
  );
  return { cities, countries, others, pills: pills.slice(0, 5) };
}

function sentenceOf(names: readonly string[]): string {
  return names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

// The page's numbers in a few plain sentences, so someone (or an assistant) asking gets the answer in one place.
export function inShort(
  t: Words["short"],
  list: JobList,
  data: BoardResponse,
  now: number,
): string {
  const week = data.facets.posted["7d"];
  const top = data.topCompanies.slice(0, 3).map(({ name }) => name);
  const pay = usualPay(data);
  const remote = data.facets.workplace.remote;
  return [
    fmt(t.open, {
      date: format.date(now, LONG_DAY),
      count: count(data.total),
      said: listSaid(list),
    }),
    week > 0 ? fmt(t.week, { count: count(week) }) : "",
    top.length > 1 ? fmt(t.companies, { names: sentenceOf(top) }) : "",
    pay
      ? fmt(t.pay, {
          level: LEVEL_LABEL[pay.level].toLowerCase(),
          pay: pay.text,
          count: count(pay.n),
        })
      : "",
    !list.remote && remote > 0 ? fmt(t.remote, { count: count(remote) }) : "",
  ]
    .filter(Boolean)
    .join(" ");
}

// A level's usual pay needs this many posts behind it: a page that stays up says it with more care than one search.
const PAY_POSTS = 10;
const payLevels = (data: BoardResponse) =>
  SENIORITIES.flatMap((level) => {
    const pay = data.payByLevel[level];
    return pay && pay.n >= PAY_POSTS
      ? [{ level, n: pay.n, text: moneyText({ ...pay, min: pay.median, max: pay.median }) }]
      : [];
  });

// The level with the most posts behind it, so the number shown is the surest one.
const usualPay = (data: BoardResponse) => payLevels(data).sort((a, b) => b.n - a.n)[0] ?? null;

async function page({
  title,
  description,
  path,
  crumbs,
  noindex = false,
  route,
  assets,
  children,
}: {
  title: string;
  description: string;
  path: string;
  crumbs: { name: string; path: string }[];
  noindex?: boolean;
  route: string;
  assets: LeanAssets;
  children: Html;
}): Promise<string> {
  const [words, meta] = await Promise.all([
    shellWords(LOCALE),
    withRootMetadata(LOCALE, pageMetadata({ title, description, path, locale: LOCALE, noindex })),
  ]);
  return Document({
    locale: LOCALE,
    head: headTags({ meta, assets, jsonLd: [breadcrumbJsonLd(crumbs, appUrl(), LOCALE)] }),
    route,
    words,
    languages: [],
    children,
  });
}

export async function renderJobList(
  list: JobList,
  data: BoardResponse,
  lists: readonly JobList[],
  assets: LeanAssets,
  // The companies with a page of their own (/companies/<slug>).
  { pages, now }: { pages: ReadonlySet<string>; now: number },
): Promise<string> {
  const [ctx, t, words] = await Promise.all([
    guideContext(LOCALE),
    loadMessages(LOCALE, "jobPages"),
    loadMessages(LOCALE, "jobLists"),
  ]);
  const title = listTitle(list);
  const near = nextTo(list, lists);
  const what = whatTitle(list);
  const parent = list.place
    ? lists.find(
        (other) =>
          !other.place && other.subject.slug === list.subject.slug && other.remote === list.remote,
      )
    : undefined;
  const crumbs = [
    { name: ctx.product.common.home, path: ROUTES.home },
    { name: words.crumbShort, path: JOB_LISTS_PATH },
    ...(parent ? [{ name: what, path: jobListPath(parent) }] : []),
    { name: title, path: jobListPath(list) },
  ];
  const levels = payLevels(data).map(({ level, text }) => ({
    label: LEVEL_LABEL[level],
    value: text,
  }));
  const pills: Pill[] = near.pills.map((other) => ({
    label: listTitle(other),
    href: jobListPath(other),
    count: count(other.total),
    on: false,
  }));
  const companies = data.topCompanies.flatMap(({ name, slug, count: n }) =>
    slug ? [{ name, slug, n, yc: null, ...(pages.has(slug) ? {} : { view: true as const }) }] : [],
  );
  const week = data.facets.posted["7d"];
  const remote = data.facets.workplace.remote;
  const groups = [
    {
      id: "cities",
      title: fmt(words.byCity, { what }),
      paint: "coral" as const,
      of: near.cities,
      label: placeName,
    },
    {
      id: "countries",
      title: fmt(words.byCountry, { what }),
      paint: "blue" as const,
      of: near.countries,
      label: placeName,
    },
    {
      id: "others",
      title: list.place ? fmt(words.othersIn, { place: list.place.said }) : words.others,
      paint: "iris" as const,
      of: near.others,
      label: whatTitle,
    },
  ].filter(({ of }) => of.length > 0);

  return page({
    title: fmt(words.listMeta.title, { title, about: aboutCount(data.total) }),
    description: fmt(words.listMeta.description, {
      count: count(data.total),
      said: listSaid(list),
    }),
    path: jobListPath(list),
    crumbs,
    noindex: data.total < JOBS_TO_KEEP_A_LIST,
    route: LIST_ROUTE,
    assets,
    children: (
      <div class="co sj">
        <Crumbs label={ctx.product.common.breadcrumb} crumbs={crumbs} />
        <Head title={title} image={IMAGE}>
          <p>
            {fmt(week > 0 ? words.introWeek : words.intro, {
              count: count(data.total),
              week: count(week),
            })}
          </p>
          {pills.length > 0 ? <Pills label={words.related} pills={pills} /> : null}
        </Head>
        <div class="sw">
          <section aria-labelledby="newest-title" class="sl">
            <h2 id="newest-title">{words.newest}</h2>
            <ul role="list">
              {data.jobs.map((job) => (
                <Row job={job} list={list} pages={pages} words={words} />
              ))}
            </ul>
            <p>
              <a href={boardLink(list.params)} rel="nofollow">
                {fmt(words.seeAll, { count: count(data.total) })}
              </a>
            </p>
          </section>
          <aside>
            {companies.length > 0 ? (
              <TopCompanies
                title={words.companies}
                companies={companies}
                t={t}
                format={format}
                href={(path) => path}
                all={{ href: SEO_PATHS.companies, label: t.hub.allCompanies }}
              />
            ) : null}
            {levels.length > 0 ? <Glance title={words.pay} rows={levels} /> : null}
            <Glance
              title={words.glance.title}
              rows={[
                { label: words.glance.open, value: count(data.total) },
                { label: words.glance.week, value: count(week) },
                ...(list.remote ? [] : [{ label: words.glance.remote, value: count(remote) }]),
                ...(data.facets.visa > 0
                  ? [{ label: words.glance.visa, value: count(data.facets.visa) }]
                  : []),
              ].slice(0, 4)}
            />
          </aside>
        </div>
        <section aria-labelledby="short-title" class="i">
          <h2 id="short-title">{words.short.title}</h2>
          <p>{inShort(words.short, list, data, now)}</p>
        </section>
        <div class="sv">
          {groups.map(({ id, title: heading, paint, of, label }) => (
            <Group
              id={`${id}-title`}
              title={heading}
              paint={paint}
              wide
              choices={choices(of, label)}
            />
          ))}
        </div>
        <Resume ctx={ctx} />
      </div>
    ),
  });
}

// /jobs: the way into every list.
export async function renderJobListHub(
  lists: readonly JobList[],
  total: number,
  assets: LeanAssets,
): Promise<string> {
  const [ctx, words] = await Promise.all([guideContext(LOCALE), loadMessages(LOCALE, "jobLists")]);
  const crumbs = [
    { name: ctx.product.common.home, path: ROUTES.home },
    { name: words.crumbShort, path: JOB_LISTS_PATH },
  ];
  const places = lists.filter(({ subject, place }) => subject.slug === "in" && place);
  const kinds = lists.filter(
    ({ subject, place }) => subject.field === "kind" && subject.slug !== "in" && !place,
  );
  const remote = lists.filter(({ subject, place }) => subject.slug === "remote" && place);
  const groups = [
    {
      id: "countries",
      title: words.hub.countries,
      paint: "blue" as const,
      of: places.filter(({ place }) => place!.kind === "country").sort(byPlaceWorth),
      label: placeName,
    },
    {
      id: "cities",
      title: words.hub.cities,
      paint: "coral" as const,
      of: places
        .filter(({ place }) => place!.kind === "city")
        .sort((a, b) => b.total - a.total)
        .slice(0, HUB_CITIES),
      label: placeName,
    },
    {
      id: "remote",
      title: words.hub.remote,
      paint: "iris" as const,
      of: remote.sort(byPlaceWorth),
      label: placeName,
    },
    ...FIELDS.map((field, at) => ({
      id: `field-${at}`,
      title: field,
      paint: (["blue", "coral", "iris", "sky"] as const)[at % 4]!,
      of: lists
        .filter(({ subject, remote: away, place }) => subject.field === field && !away && !place)
        .sort((a, b) => b.total - a.total),
      label: whatTitle,
    })),
  ].filter(({ of }) => of.length > 0);
  return page({
    title: words.hubMeta.title,
    description: fmt(words.hubMeta.description, { count: count(total) }),
    path: JOB_LISTS_PATH,
    crumbs,
    route: JOB_LISTS_PATH,
    assets,
    children: (
      <div class="co sj">
        <Crumbs label={ctx.product.common.breadcrumb} crumbs={crumbs} />
        <Head title={words.crumb} image={IMAGE}>
          <p>{fmt(words.hubIntro, { count: count(total) })}</p>
          {kinds.length > 0 ? (
            <Pills
              label={words.kinds}
              pills={kinds.map((list) => ({
                label: whatTitle(list),
                href: jobListPath(list),
                count: count(list.total),
                on: false,
              }))}
            />
          ) : null}
        </Head>
        <div class="sv">
          {groups.map(({ id, title, paint, of, label }) => (
            <Group
              id={`${id}-title`}
              title={title}
              paint={paint}
              wide
              choices={choices(of, label)}
            />
          ))}
        </div>
        <Resume ctx={ctx} />
      </div>
    ),
  });
}
