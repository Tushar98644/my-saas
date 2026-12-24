/** @jsxImportSource @/lean */
import { DEFAULT_INTERVAL } from "@/config/plans";
import { picture } from "@/lib/assets/pictures";
import {
  LEVEL_LABEL,
  moneyText,
  payText,
  shortDay,
  titleText,
} from "@/features/board/components/ui/format";
import { logoLetter } from "@/features/board/components/ui/logo-letter";
import { pageMetadata } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { fmt } from "@/i18n/fmt";
import { formatFor } from "@/i18n/intl";
import { loadMessages, type Messages } from "@/i18n/messages";
import type { BoardJob, BoardResponse } from "@/features/board/lib/board";
import { fitTitle } from "@/content/pages";
import { appUrl } from "@/lib/env";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { SENIORITIES } from "@/features/jobs/lib/types";
import {
  byPlaceWorth,
  jobListPath,
  JOB_LISTS_PATH,
  listAt,
  listOf,
  listSaid,
  listTitle,
  whatTitle,
  type JobList,
  type ListFacts,
} from "@/features/jobs/lib/lists/lists";
import { linksOf } from "@/features/jobs/lib/lists/links";
import { FIELDS, type Under } from "@/features/jobs/lib/lists/subjects";
import { breadcrumbJsonLd } from "@/content/json-ld";
import { companyPath, SEO_PATHS } from "@/content/paths";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import type { Html } from "../jsx-runtime";
import { Document, shellWords } from "../shell";
import { Crumbs, guideContext, rich, textLink, type GuideContext } from "./guide-parts";
import { Bars, Card, Numbers } from "./list-parts";
import {
  barsTall,
  Columns,
  companiesTall,
  Group,
  Head,
  JobTable,
  Pills,
  ResumeCard,
  TopCompanies,
  type Pill,
} from "./startup-parts";

const LOCALE = "en" as const;
const LIST_ROUTE = "/jobs/[subject]/[place]";
const HUB_LINKS = 24;
const OGL = "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/";
const IMAGE = picture("/board/map.avif");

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
function aboutCount(n: number): string {
  const step = n >= 1_000 ? 100 : n >= 100 ? 10 : 1;
  return step === 1 ? count(n) : `${count(Math.floor(n / step) * step)}+`;
}

const boardLink = (params: Readonly<Record<string, string>>) =>
  `${ROUTES.home}?${new URLSearchParams(params)}`;

const placeOf = (job: BoardJob) => {
  const parts = job.place.split(" · ").map((part) => part.trim());
  return parts.find((part) => part && !/^(remote|hybrid|on-?site)$/i.test(part)) ?? "";
};

function Row({
  job,
  list,
  pages,
  offers,
  words,
}: {
  job: BoardJob;
  list: JobList;
  pages: ReadonlySet<string>;
  offers: boolean;
  words: Words;
}): Html {
  const place = placeOf(job);
  const slug = job.companySlug;
  const pay = job.pay ? payText(job.pay) : "";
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
        {offers ? <em>{words.visa.offer}</em> : null}
      </p>
      {pay ? <b class="py">{pay}</b> : null}
      <time datetime={job.postedAt.slice(0, 10)}>{shortDay(format, Date.parse(job.postedAt))}</time>
    </li>
  );
}

const choices = (lists: readonly JobList[], label: (list: JobList) => string) =>
  lists.map((list) => ({ label: label(list), href: jobListPath(list), count: count(list.total) }));

type LinkGroup = {
  id: string;
  title: string;
  of: readonly JobList[];
  label: (list: JobList) => string;
};

const SHORT_GROUP = 10;
function sharesRow(groups: readonly LinkGroup[]): boolean[] {
  const shares = groups.map(() => false);
  for (let at = 1; at < groups.length; at++) {
    const short = Math.max(groups[at - 1]!.of.length, groups[at]!.of.length) <= SHORT_GROUP;
    if (short && !shares[at - 1]) shares[at - 1] = shares[at] = true;
  }
  return shares;
}

function Groups({ groups }: { groups: readonly LinkGroup[] }): Html {
  const shares = sharesRow(groups);
  return (
    <div class="sv">
      {groups.map(({ id, title, of, label }, at) => (
        <Group
          id={`${id}-title`}
          title={title}
          paint="iris"
          wide={!shares[at]}
          choices={choices(of, label)}
        />
      ))}
    </div>
  );
}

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

function sentenceOf(names: readonly string[]): string {
  return names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

const topNames = (data: BoardResponse) => data.topCompanies.slice(0, 3).map(({ name }) => name);

function inShort(t: Words["short"], list: JobList, data: BoardResponse, now: number): string {
  const week = data.facets.posted["7d"];
  const top = topNames(data);
  const remote = data.facets.workplace.remote;
  return [
    fmt(t.open, {
      date: format.date(now, LONG_DAY),
      count: count(data.total),
      said: listSaid(list),
    }),
    week > 0 ? fmt(t.week, { count: count(week) }) : "",
    top.length > 1 ? fmt(t.companies, { names: sentenceOf(top) }) : "",
    !list.remote && remote > 0 ? fmt(t.remote, { count: count(remote) }) : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function PayCard({
  t,
  list,
  data,
  pay,
}: {
  t: Words;
  list: JobList;
  data: BoardResponse;
  pay: ListFacts["pay"];
}): Html {
  const range = payRange(pay);
  const levels = payLevels(data);
  const usual = usualPay(data);
  const said = [
    range ? fmt(t.ask.payText, { ...range, count: count(pay!.n) }) : "",
    range && usual
      ? fmt(t.ask.payLevel, { level: LEVEL_LABEL[usual.level].toLowerCase(), pay: usual.text })
      : "",
  ];
  return (
    <Card
      id="pay-title"
      title={range ? fmt(t.ask.pay, { said: listSaid(list) }) : t.pay}
      paint="sky"
    >
      {range ? <p>{said.filter(Boolean).join(" ")}</p> : null}
      {levels.length > 1 || !range ? (
        <Bars
          rows={levels.map(({ level, text, median }) => ({
            label: LEVEL_LABEL[level],
            meta: text,
            n: median,
          }))}
        />
      ) : (
        <div
          class="rg"
          aria-hidden="true"
          style={`--m:${Math.round(((pay!.middle - pay!.low) / (pay!.high - pay!.low)) * 100)}%`}
        >
          <i></i>
          <span>{range.low}</span>
          <span>{range.high}</span>
        </div>
      )}
    </Card>
  );
}

function SkillsCard({
  t,
  list,
  skills,
}: {
  t: Words["ask"];
  list: JobList;
  skills: ListFacts["skills"];
}): Html {
  const rows = skills.map(({ name, share }) => ({
    label: name,
    meta: `${Math.round(share * 100)}%`,
    n: share,
  }));
  const each = rows.map(({ label, meta }, at) =>
    fmt(at === 0 ? t.skillFirst : t.skill, { name: label, share: meta }),
  );
  return (
    <Card id="skills-title" title={fmt(t.skills, { said: listSaid(list) })} paint="blue">
      <p>{fmt(t.skillsText, { skills: sentenceOf(each) })}</p>
      <Bars rows={rows} />
    </Card>
  );
}

function VisaRule({
  t,
  list,
  total,
  facts: { offers, offering },
}: {
  t: Words["visa"];
  list: JobList;
  total: number;
  facts: ListFacts;
}): Html {
  const country = list.place?.country;
  const register = country === "GB" ? t.uk : country === "US" ? t.us : t.both;
  // Only the UK and the US have a register we read.
  const all = offers >= total || (!!country && country !== "GB" && country !== "US");
  const rule = offers + offering.size > 0 ? t.some : t.none;
  return (
    <section aria-labelledby="visa-title" class="sa">
      <h2 id="visa-title">{t.title}</h2>
      <p>
        {all ? t.all : fmt(rule, { register })} {t.promise}
      </p>
      {all || country === "US" ? null : <p>{rich(t.source, { link: textLink(OGL) })}</p>}
    </section>
  );
}

// A page stays up longer than a search, so its usual pay needs more posts behind it.
const PAY_POSTS = 10;
const payLevels = (data: BoardResponse) =>
  SENIORITIES.flatMap((level) => {
    const pay = data.payByLevel[level];
    return pay && pay.n >= PAY_POSTS
      ? [
          {
            level,
            n: pay.n,
            median: pay.median,
            text: moneyText({ ...pay, min: pay.median, max: pay.median }),
          },
        ]
      : [];
  });

const usualPay = (data: BoardResponse) => payLevels(data).sort((a, b) => b.n - a.n)[0] ?? null;

function payRange(pay: ListFacts["pay"]) {
  if (!pay || pay.n < PAY_POSTS) return null;
  const said = (amount: number) => moneyText({ min: amount, max: amount, currency: pay.currency });
  const range = { low: said(pay.low), middle: said(pay.middle), high: said(pay.high) };
  return range.low === range.high ? null : range;
}

function searchTitle(t: Words["listMeta"], title: string, about: string): string {
  const full = fmt(t.title, { title, about });
  return full.length <= SEO_LIMITS.title ? full : fmt(t.titleShort, { title, about });
}

function describe(t: Words["listMeta"], list: JobList, data: BoardResponse, facts: ListFacts) {
  const range = payRange(facts.pay);
  const names = topNames(data);
  const week = data.facets.posted["7d"];
  const more = [
    range ? fmt(t.pay, range) : "",
    names.length > 1 ? fmt(t.companies, { names: sentenceOf(names) }) : "",
    t.daily,
  ];
  return more.reduce(
    (text, next) =>
      next && `${text} ${next}`.length <= SEO_LIMITS.description.max ? `${text} ${next}` : text,
    fmt(week > 0 ? t.openWeek : t.open, {
      count: count(data.total),
      said: listSaid(list),
      week: count(week),
    }),
  );
}

async function page({
  title,
  description,
  path,
  crumbs,
  route,
  assets,
  children,
}: {
  title: string;
  description: string;
  path: string;
  crumbs: { name: string; path: string }[];
  route: string;
  assets: LeanAssets;
  children: Html;
}): Promise<string> {
  const [words, meta] = await Promise.all([
    shellWords(LOCALE),
    withRootMetadata(
      LOCALE,
      pageMetadata({ ...fitTitle(title), description, path, locale: LOCALE }),
    ),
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
  { pages, facts, now }: { pages: ReadonlySet<string>; facts: ListFacts; now: number },
): Promise<string> {
  const [ctx, t, words] = await Promise.all([
    guideContext(LOCALE),
    loadMessages(LOCALE, "jobPages"),
    loadMessages(LOCALE, "jobLists"),
  ]);
  const title = listTitle(list);
  const near = linksOf(list, lists);
  const what = whatTitle(list);
  const { under } = list.subject;
  const kind = list.subject.field === "kind";
  const above = [under, listOf(list.subject, list.remote, null, 0).path];
  const crumbs = [
    { name: ctx.product.common.home, path: ROUTES.home },
    under === "startups" || list.subject.slug === "startups"
      ? { name: t.crumb, path: SEO_PATHS.startupJobs }
      : { name: words.crumbShort, path: JOB_LISTS_PATH },
    ...lists
      .filter((other) => above.includes(other.path) && other.path !== list.path)
      .sort((a, b) => a.path.length - b.path.length)
      .map((other) => ({ name: whatTitle(other), path: jobListPath(other) })),
    { name: title, path: jobListPath(list) },
  ];
  const pills: Pill[] = (kind ? near.kinds : near.ways).map((other) => ({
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
  const entry = data.facets.level.junior ?? 0;
  const visaList = "visa" in list.params;
  const { offers, pay, skills } = facts;
  const range = payRange(pay);
  const shares = [
    { label: words.glance.open, n: data.total },
    { label: words.glance.week, n: week },
    { label: words.glance.remote, n: list.remote ? 0 : remote },
    { label: words.glance.visa, n: visaList ? 0 : data.facets.visa },
    { label: words.glance.entry, n: list.subject.slug === "entry-level" ? 0 : entry },
  ]
    .filter(({ n }) => n > 0)
    .map((row) => ({ ...row, meta: count(row.n) }));
  const [open, ...parts] = shares.map(({ label, meta }) => ({ label, value: meta }));
  const stats = [
    open!,
    ...(range ? [{ label: words.pay, value: range.middle }] : []),
    ...(visaList && offers > 0 ? [{ label: words.visa.offer, value: count(offers) }] : []),
    ...parts,
  ].slice(0, 4);
  const how =
    under ??
    (list.remote
      ? "remote"
      : ["visa-sponsorship", "startups"].find((slug) => slug === list.subject.slug));
  const every = how ? listAt([how, list.place?.slug].filter(Boolean).join("/")) : null;
  const groups = [
    {
      id: "cities",
      title: fmt(words.byCity, { what }),
      of: near.cities,
      label: placeName,
    },
    {
      id: "countries",
      title: fmt(words.byCountry, { what }),
      of: near.countries,
      label: placeName,
    },
    {
      id: "others",
      title: every
        ? fmt(words.byRole, { what: listTitle(every) })
        : list.place
          ? fmt(words.othersIn, { place: list.place.said })
          : words.others,
      of: near.others,
      label: whatTitle,
    },
    {
      id: "kinds",
      title: list.place ? fmt(words.kindsIn, { place: list.place.said }) : words.kinds,
      of: kind ? [] : near.kinds,
      label: (other: JobList) => (other.subject.slug === "in" ? words.every : whatTitle(other)),
    },
  ].filter(({ of }) => of.length > 0);

  return page({
    title: searchTitle(words.listMeta, title, aboutCount(data.total)),
    description: describe(words.listMeta, list, data, facts),
    path: jobListPath(list),
    crumbs,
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
          {stats.length > 1 ? <Numbers label={words.glance.title} stats={stats} /> : null}
          {pills.length > 0 ? <Pills label={words.related} pills={pills} /> : null}
        </Head>
        <Columns
          rows={data.jobs.length}
          list={
            <JobTable
              title={words.newest}
              rows={data.jobs.map((job) => (
                <Row
                  job={job}
                  list={list}
                  pages={pages}
                  offers={visaList && facts.offering.has(job.id)}
                  words={words}
                />
              ))}
              more={{
                href: boardLink(list.params),
                label: fmt(words.seeAll, { count: count(data.total) }),
              }}
              pro={boardLink({ ...list.params, pro: DEFAULT_INTERVAL })}
              t={t}
              format={format}
            />
          }
          blocks={[
            visaList && {
              tall: [190, 330],
              html: <VisaRule t={words.visa} list={list} total={data.total} facts={facts} />,
            },
            companies.length > 0 && {
              tall: companiesTall(companies.length),
              html: (
                <TopCompanies
                  title={words.companies}
                  companies={companies}
                  t={t}
                  format={format}
                  href={(path) => path}
                  all={{ href: SEO_PATHS.companies, label: t.hub.allCompanies }}
                />
              ),
            },
            (!!range || payLevels(data).length > 0) && {
              tall: barsTall(payLevels(data).length, 70),
              html: <PayCard t={words} list={list} data={data} pay={pay} />,
            },
            skills.length > 1 &&
              !kind && {
                tall: barsTall(skills.length, 60),
                html: <SkillsCard t={words.ask} list={list} skills={skills} />,
              },
            shares.length > 1 && {
              tall: barsTall(shares.length),
              html: (
                <Card id="glance-title" title={words.glance.title} paint="iris">
                  <Bars rows={shares} />
                </Card>
              ),
            },
            {
              tall: [130, 230],
              html: (
                <section aria-labelledby="short-title" class="sa">
                  <h2 id="short-title">{words.short.title}</h2>
                  <p>{inShort(words.short, list, data, now)}</p>
                  {visaList ? (
                    <p>
                      <a href={SEO_PATHS.visaSponsors}>{words.sponsors}</a>
                    </p>
                  ) : null}
                </section>
              ),
            },
          ]}
        />
        {groups.length > 0 ? <Groups groups={groups} /> : null}
        <ResumeCard
          title={fmt(words.apply.title, { said: listSaid(list) })}
          text={words.apply.text}
          match={{
            href: `${ROUTES.login}?${new URLSearchParams({ next: boardLink(list.params) })}`,
            label: words.apply.signIn,
          }}
          check={{ href: ROUTES.pricing, label: words.apply.pro }}
        />
      </div>
    ),
  });
}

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
    ({ subject, place }) => subject.field === "kind" && !subject.under && !place,
  );
  const remote = lists.filter(({ subject, place }) => subject.slug === "remote" && place);
  const best = (kind: Under) =>
    lists
      .filter(({ subject }) => subject.under === kind || (subject.slug === kind && !subject.under))
      .filter(({ place }) => place?.kind === "country")
      .slice(0, HUB_LINKS);
  const groups = [
    {
      id: "countries",
      title: words.hub.countries,
      of: places.filter(({ place }) => place!.kind === "country").sort(byPlaceWorth),
      label: placeName,
    },
    {
      id: "cities",
      title: words.hub.cities,
      of: places
        .filter(({ place }) => place!.kind === "city")
        .sort((a, b) => b.total - a.total)
        .slice(0, HUB_LINKS),
      label: placeName,
    },
    {
      id: "remote",
      title: words.hub.remote,
      of: remote.sort(byPlaceWorth),
      label: placeName,
    },
    {
      id: "visa",
      title: words.hub.visa,
      of: best("visa-sponsorship"),
      label: listTitle,
    },
    {
      id: "startups",
      title: words.hub.startups,
      of: best("startups"),
      label: listTitle,
    },
    ...FIELDS.map((field, at) => ({
      id: `field-${at}`,
      title: field,
      of: lists
        .filter(
          ({ subject, remote: away, place }) =>
            subject.field === field && !subject.under && !away && !place,
        )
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
        <Groups groups={groups} />
        <Resume ctx={ctx} />
      </div>
    ),
  });
}
