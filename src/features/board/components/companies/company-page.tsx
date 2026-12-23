"use client";

import { useState, type ReactNode } from "react";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { byJobs, WORK_KINDS } from "@/features/board/lib/kinds";
import type { Seniority } from "@/features/jobs/lib/types";
import { cn } from "@/lib/utils";
import { Drawing } from "../ui/drawing";
import { JOB_ROWS, JobRow } from "../job/job-row";
import { LockIcon } from "../ui/icons";
import { JobSheet, LazyJobPanel } from "../job/job-sheet";
import { BOARD_PATHS, useBoardHref } from "../ui/links";
import { Chips } from "../search/filter-chips";
import { ListFind } from "../search/list-find";
import { Logo } from "../ui/logo";
import { Pages } from "../search/pages";
import { openProSheet } from "../pro/pro-sheet";
import { useNarrow } from "../ui/sheet";
import { SiteNav } from "../ui/site-nav";
import type { BoardFacets, BoardQuery, CompanyDetail, Workplace } from "../data/types";
import { useAddress, useBoard } from "../search/use-board";
import { useOpenJob } from "../job/use-open-job";
import { useCompany, useFounders } from "./use-companies";
import { useFit } from "../search/use-fit";
import { useViewer } from "../search/use-viewer";
import { PageLock } from "../search/page-lock";
import { ListWaiting, useSlow } from "../ui/waiting";
import { type BoardWords, useBoardWords } from "../ui/words";
import { btn, H1, CARD, LIST_CARD, PAGE, BackLink, EmptyState, Facts, LEDE } from "../ui/ui";

// So few jobs that a chart of them says less than the list itself.
const FEW_JOBS = 6;
const WEEK = 7;
const KINDS_SHOWN = 6;
const PLACES_SHOWN = 8;

// The board's words with this page's own (c).
function useWords() {
  const words = useBoardWords();
  const c = useMessages("boardCompany");
  return { ...words, words, c };
}

// What a click on a fact asks the list of jobs for.
type Narrow = Pick<BoardQuery, "where" | "country" | "level" | "role" | "workplace">;
export type Picking = { on: Narrow; pick: (patch: Partial<Narrow>) => void };
const ALL: Narrow = { where: "", country: [], level: [], role: [], workplace: [] };

const SECTION_TITLE = "text-[15.5px] leading-[1.4] font-semibold";

// One card of the facts beside the jobs.
function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="p-5.5 [&_small]:text-[12.5px] [&_small]:text-soft">
      <h2 className={SECTION_TITLE}>{title}</h2>
      {children}
    </section>
  );
}

type Fact = {
  key: string;
  name: string;
  n: number;
  tone?: string;
  on?: boolean;
  pick?: () => void;
};

// A fact with its number of jobs; on the company's own page it is a button that filters the list.
function FactRow({
  fact: { name, n: jobs, on, pick },
  columns,
  before,
  after,
}: {
  fact: Fact;
  columns: string;
  before?: ReactNode;
  after?: ReactNode;
}) {
  const { c, n } = useWords();
  const look = `grid min-h-8.5 w-full ${columns} items-center gap-3 rounded-[9px] px-2.5 py-1 text-left leading-[1.35] text-neutral-950 max-sm:min-h-11`;
  const row = (
    <>
      {before}
      <span>{name}</span>
      {after}
      <b className="text-right font-semibold tabular-nums">{n(jobs)}</b>
    </>
  );
  return (
    <li>
      {pick ? (
        <button
          className={`${look} cursor-pointer transition-[background-color] duration-150 hover:bg-pen-50 aria-pressed:bg-pen-100 aria-pressed:font-medium`}
          type="button"
          aria-pressed={!!on}
          title={fmt(c.showOnly, { name })}
          onClick={pick}
        >
          {row}
        </button>
      ) : (
        <div className={look}>{row}</div>
      )}
    </li>
  );
}

// Facts as bars, the longest for the most jobs.
function Breakdown({ rows, bars = true }: { rows: Fact[]; bars?: boolean }) {
  const top = Math.max(1, ...rows.map(({ n }) => n));
  return (
    <ul
      className={cn(
        "pg-fact-rows -mx-2.5 mt-2.5 -mb-1.5 grid text-[14px]",
        !bars && "[&_li>*]:grid-cols-[minmax(0,1fr)_30px]",
      )}
    >
      {rows.map((fact) => (
        <FactRow
          key={fact.key}
          fact={fact}
          columns="grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_30px]"
          after={
            bars ? (
              <span
                className={
                  'h-2 overflow-hidden rounded-[99px] bg-pen-50 in-[.pg-fact-rows_button[aria-pressed="true"]]:bg-white'
                }
              >
                <i
                  className="block h-full rounded-[99px] bg-pen-500"
                  style={{ width: `${(fact.n / top) * 100}%`, background: fact.tone }}
                />
              </span>
            ) : null
          }
        />
      ))}
    </ul>
  );
}

// Junior to director: the deeper the blue, the more senior, as on Salaries and the pay card.
const LEVEL_TONE: Record<Seniority, string> = {
  intern: "#b5c5ee",
  junior: "#9aafe6",
  mid: "#6f8bdc",
  senior: "#4d6bd6",
  lead: "#2f4ec4",
  director: "#243ea0",
};

const PLACE_TONE: Record<Workplace, string> = {
  remote: "var(--color-pen-600)",
  hybrid: "var(--color-paint-iris)",
  onsite: "var(--color-paint-coral)",
};
const PLACES: Workplace[] = ["remote", "hybrid", "onsite"];

// How fast they hire: a bar a day, this week's in coral.
function Speed({ company }: { company: CompanyDetail }) {
  const { c, n: count, countRich } = useWords();
  const days = company.postedByDay;
  const month = days.reduce((a, b) => a + b, 0);
  const week = days.slice(-WEEK).reduce((a, b) => a + b, 0);
  const peak = Math.max(1, ...days);
  return (
    <Part title={c.speed.title}>
      <p className="mt-1.5 text-[14px] leading-[1.5] text-pretty text-neutral-600 [&_b]:font-semibold [&_b]:text-neutral-950 [&_b]:tabular-nums">
        {month === 0
          ? c.speed.none
          : month === 1 && week === 1
            ? c.speed.one
            : week > 0
              ? countRich(c.speed.week, month, {}, { week: count(week) })
              : countRich(c.speed.month, month)}
      </p>
      {month >= 3 ? (
        <>
          <div className="mt-4 flex h-16 items-end gap-0.75" aria-hidden>
            {days.map((n, i) => (
              <i
                key={i}
                className={cn(
                  "min-h-0.75 flex-1 rounded-t-[2px] rounded-b-none bg-pen-500 last:bg-pen-700 nth-last-[2]:bg-pen-700 nth-last-[3]:bg-pen-700",
                  !n &&
                    "h-0.5 min-h-0.5 bg-neutral-200 last:bg-neutral-200 nth-last-[2]:bg-neutral-200 nth-last-[3]:bg-neutral-200",
                  n > 0 &&
                    i >= days.length - WEEK &&
                    "bg-paint-coral last:bg-paint-coral nth-last-[2]:bg-paint-coral nth-last-[3]:bg-paint-coral",
                )}
                style={{ height: n ? `${Math.max(6, (n / peak) * 100)}%` : undefined }}
              />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[12px] text-soft" aria-hidden>
            <span>{c.speed.start}</span>
            <span>{c.speed.today}</span>
          </div>
        </>
      ) : null}
    </Part>
  );
}

// Remote, hybrid and on-site as parts of one bar. One kind only is a sentence, and the page's heading says it.
function Workplaces({ company, picking }: { company: CompanyDetail; picking?: Picking }) {
  const { c, workplaceChoice } = useWords();
  const rows = PLACES.map((key) => {
    const on = !!picking?.on.workplace.includes(key);
    return {
      key,
      name: workplaceChoice(key),
      n: company.workplaces[key] ?? 0,
      on,
      pick: picking && (() => picking.pick({ workplace: on ? [] : [key] })),
    };
  }).filter(({ n }) => n > 0);
  if (rows.length < 2) return null;
  return (
    <Part title={c.workplaces}>
      <div className="mt-3.5 flex h-3 gap-0.75" aria-hidden>
        {rows.map(({ key, n }) => (
          <i
            className="min-w-1.5 rounded-[3px] first:rounded-tl-[99px] first:rounded-tr-[3px] first:rounded-br-[3px] first:rounded-bl-[99px] last:rounded-tl-[3px] last:rounded-tr-[99px] last:rounded-br-[99px] last:rounded-bl-[3px]"
            key={key}
            style={{ flexGrow: n, background: PLACE_TONE[key] }}
          />
        ))}
      </div>
      <ul className="-mx-2.5 mt-2.5 -mb-1.5 grid text-[14px]">
        {rows.map((fact) => (
          <FactRow
            key={fact.key}
            fact={fact}
            columns="grid-cols-[11px_minmax(0,1fr)_auto]"
            before={
              <i
                className="size-2.75 rounded-[3px]"
                style={{ background: PLACE_TONE[fact.key] }}
                aria-hidden
              />
            }
          />
        ))}
      </ul>
    </Part>
  );
}

// Pay from the company's own job posts that list it: the middle half of it, with the median marked.
function Pay({ company }: { company: CompanyDetail }) {
  const { c, rich, yearly, count } = useWords();
  const pay = company.pay;
  if (!pay)
    return company.jobs <= FEW_JOBS ? null : (
      <Part title={c.pay.title}>
        <p className="mt-1.5 text-[14px] leading-[1.5] text-pretty text-neutral-600 [&_b]:font-semibold [&_b]:text-neutral-950 [&_b]:tabular-nums">
          {c.pay.few}
        </p>
      </Part>
    );
  const money = (n: number) => yearly(n, pay.currency);
  const all = pay.n >= company.jobs;
  return (
    <section className="p-5.5">
      <h2 className={SECTION_TITLE}>{c.pay.title}</h2>
      <p className="mt-2 text-[26px] leading-[1.2] font-medium tracking-[-0.03em] tabular-nums">
        {money(pay.median)}{" "}
        <small className="text-[14px] tracking-normal text-neutral-600">{c.pay.middle}</small>
      </p>
      <p className="mt-1.5 text-[14px] leading-[1.5] text-pretty text-neutral-600 [&_b]:font-semibold [&_b]:text-neutral-950 [&_b]:tabular-nums">
        {rich(c.pay.half, { low: money(pay.p25), high: money(pay.p75) })}{" "}
        {count(all ? c.pay.fromAll : c.pay.from, pay.n, { currency: pay.currency })}
      </p>
    </section>
  );
}

const siteName = (website: string) =>
  website.replace(/^https?:\/\/(?:www\.)?/, "").replace(/\/$/, "");

// What the company is, from public sources; only the facts we have.
function About({ company, inHead }: { company: CompanyDetail; inHead: boolean }) {
  const { c, t, n } = useWords();
  const about = company.about;
  if (!about || Object.keys(about).length === 0) return null;
  const facts: [string, ReactNode][] = [];
  if (about.website && !inHead)
    facts.push([
      c.website,
      <a key="site" href={about.website} target="_blank" rel="noopener noreferrer nofollow">
        {siteName(about.website)}
      </a>,
    ]);
  if (about.founded) facts.push([t.panel.founded, about.founded]);
  if (about.hq) facts.push([t.panel.office, about.hq]);
  if (about.industry) facts.push([t.panel.industry, about.industry]);
  if (about.size)
    facts.push([
      t.panel.size,
      about.size.replace(/\d+/g, (digits) => n(Number(digits))).replace("-", "–"),
    ]);
  const summary = inHead ? undefined : about.summary;
  if (!summary && facts.length === 0) return null;
  const title = fmt(t.panel.aboutCompany, { company: company.name });
  return (
    <section
      className="rounded-2xl bg-white p-5.5 shadow-line [&_small]:text-[12.5px] [&_small]:text-soft"
      aria-label={title}
    >
      <h2 className={SECTION_TITLE}>{title}</h2>
      {summary ? (
        <p className="mt-2.5 text-[14.5px] leading-[1.5] text-neutral-600">{summary}</p>
      ) : null}
      {facts.length ? (
        <dl className="mt-4 grid gap-2.5 [&_a]:text-pen-600 [&_a]:underline [&_a]:decoration-neutral-200 [&_a]:underline-offset-3 [&_a:hover]:decoration-current [&_dd_small]:block [&_dd_small]:text-[12px] [&_dd_small]:font-normal [&_dd_small]:text-neutral-600">
          {facts.map(([label, value]) => (
            <div className="flex items-baseline justify-between gap-3 text-[13.5px]" key={label}>
              <dt className="text-neutral-600">{label}</dt>
              <dd className="min-w-0 text-right font-semibold wrap-anywhere text-neutral-950 tabular-nums">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}

const profileName = (url: string, other: string) =>
  url.startsWith("https://www.linkedin.com/")
    ? "LinkedIn"
    : url.startsWith("https://x.com/")
      ? "X"
      : other;

// The names come from the server for Pro only; everyone else gets the number. Nothing when we know none.
function Founders({ company }: { company: CompanyDetail }) {
  const { c, count: counted } = useWords();
  const { pro } = useViewer();
  const count = company.founders?.count ?? 0;
  const people = useFounders(company.slug, count > 0);
  if (count === 0 || people?.length === 0) return null;
  return (
    <section className={CARD} aria-label={c.founders.title}>
      <h2 className={SECTION_TITLE}>{c.founders.title}</h2>
      {people ? (
        <ul className="mt-3.5 grid gap-3.5 text-[14.5px]">
          {people.map((person) => (
            <li className="flex items-baseline justify-between gap-3" key={person.name}>
              <span>
                <b className="block font-semibold text-neutral-950">{person.name}</b>
                <small className="mt-0.5 block text-[13px] text-neutral-600">{person.role}</small>
              </span>
              {person.profile ? (
                <a
                  className="text-pen-600 underline decoration-neutral-200 underline-offset-3 hover:decoration-current"
                  href={person.profile}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label={fmt(c.founders.on, {
                    name: person.name,
                    site: profileName(person.profile, c.founders.profile),
                  })}
                >
                  {profileName(person.profile, c.founders.profile)}
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      ) : pro ? (
        // As high as their rows, so nothing below moves when they come.
        <p
          className="mt-2.5 text-[13.5px] leading-[1.5] text-neutral-600"
          style={{ minHeight: count * 57 - 10 }}
        >
          {c.founders.loading}
        </p>
      ) : (
        <>
          <p className="mt-1.5 text-[14px] leading-[1.5] text-pretty text-neutral-600 [&_b]:font-semibold [&_b]:text-neutral-950 [&_b]:tabular-nums">
            {counted(c.founders.know, count, { company: company.name })}
          </p>
          <button
            type="button"
            className={btn("light", "md", "mt-4")}
            onClick={() => openProSheet(c.founders.pro)}
          >
            <LockIcon />
            {counted(c.founders.see, count)}
          </button>
        </>
      )}
    </section>
  );
}

const WITH_THE = /^(?:United |Netherlands|Philippines|Czech Republic|Dominican Republic)/;
const named = (country: string) => (WITH_THE.test(country) ? `the ${country}` : country);

// Where a company hires, in one line from its own jobs.
function hiringLine(
  company: CompanyDetail,
  { hires }: Messages["boardCompany"],
  { count, country, locale }: BoardWords,
): string {
  const [first, second] = company.places;
  const how = company.jobs > 1 && company.workplaces.remote === company.jobs ? hires.remote : "";
  const line = () => {
    if (!first) return "";
    if (company.placesAre === "countries") {
      const name = country(first.country);
      const place = locale === "en" ? named(name) : name;
      return company.countries <= 1
        ? fmt(hires.country, { place })
        : count(hires.countries, company.countries, { place });
    }
    if (!second) return fmt(hires.city, { place: first.name });
    return fmt(company.places.length === 2 ? hires.two : hires.more, {
      first: first.name,
      second: second.name,
    });
  };
  return `${line()} ${how}`.trim();
}

function Similar({ company, wide = false }: { company: CompanyDetail; wide?: boolean }) {
  const linkTo = useBoardHref();
  const { c: words, t, count } = useWords();
  if (!company.similar.length) return null;
  return (
    <section
      className={cn(
        "rounded-2xl bg-white p-5.5 shadow-line [&_small]:text-[12.5px] [&_small]:text-soft",
        wide &&
          "[&>div]:grid [&>div]:grid-cols-2 [&>div]:gap-x-7 [&>div]:gap-y-2.5 max-sm:[&>div]:grid-cols-1",
      )}
    >
      <h2 className={SECTION_TITLE}>{words.similar}</h2>
      <div className="mt-4 flex flex-col gap-3 [&_.b-logo]:size-7 [&_.b-logo]:rounded-lg [&_.b-logo]:text-[13px]">
        {company.similar.map((c) => (
          <a
            key={c.slug}
            className="-mx-1.5 -my-1 flex items-center gap-3 rounded-lg px-1.5 py-1 text-[14.5px] transition-[background-color] duration-150 hover:bg-[#f4f6fb] [&_b]:tabular-nums [&>span:nth-child(2)]:flex-1"
            href={linkTo(`${BOARD_PATHS.company}/${c.slug}`)}
          >
            <Logo company={c.name} src={c.logo} />
            <span>{c.name}</span>
            <small>{count(t.search.count, c.jobs)}</small>
          </a>
        ))}
      </div>
    </section>
  );
}

// inHead: the page's heading already says what the company does and links to its site, and a small company's list
// is followed by the similar ones. picking: a click on a fact filters the jobs beside it.
export function Side({
  company,
  inHead = false,
  roles,
  picking,
}: {
  company: CompanyDetail;
  inHead?: boolean;
  roles?: BoardFacets["role"];
  picking?: Picking;
}) {
  const { c, kind, level, country } = useWords();
  const few = company.jobs <= FEW_JOBS;
  const inCities = company.placesAre !== "countries";
  const kinds = WORK_KINDS.filter((key) => roles?.[key])
    .sort(byJobs(roles ?? {}))
    .slice(0, KINDS_SHOWN)
    .map((key) => ({ key, n: roles?.[key] ?? 0 }));
  const levels = (Object.keys(LEVEL_TONE) as Seniority[]).filter((key) => company.levels[key]);
  return (
    <div className={cn("flex flex-col gap-4 max-wide:hidden", inHead && "max-wide:flex")}>
      <About company={company} inHead={inHead} />
      <Founders company={company} />
      <div className="rounded-2xl bg-white shadow-line [&>section+section]:border-t [&>section+section]:border-rule">
        <Speed company={company} />
        {!few && kinds.length > 1 ? (
          <Part title={c.hireFor}>
            <Breakdown
              rows={kinds.map(({ key, n }) => {
                const on = !!picking?.on.role?.includes(key);
                return {
                  key,
                  name: kind(key),
                  n,
                  on,
                  pick: picking && (() => picking.pick({ role: on ? [] : [key] })),
                };
              })}
            />
          </Part>
        ) : null}
        {company.places.length > 1 ? (
          <Part title={c.hireWhere}>
            <Breakdown
              bars={!few}
              rows={company.places.slice(0, PLACES_SHOWN).map((place) => {
                const where = place.name.toLowerCase();
                const on = inCities
                  ? picking?.on.where === where
                  : !!picking?.on.country?.includes(place.country);
                return {
                  key: `${place.name}-${place.country}`,
                  name: inCities ? place.name : country(place.country),
                  n: place.count,
                  on,
                  pick:
                    picking &&
                    (() =>
                      picking.pick(
                        inCities
                          ? { where: on ? "" : where, country: [] }
                          : { country: on ? [] : [place.country], where: "" },
                      )),
                };
              })}
            />
          </Part>
        ) : null}
        {!few && levels.length > 1 ? (
          <Part title={c.levels}>
            <Breakdown
              rows={levels.map((key) => {
                const on = !!picking?.on.level.includes(key);
                return {
                  key,
                  name: level(key),
                  n: company.levels[key] ?? 0,
                  tone: LEVEL_TONE[key],
                  on,
                  pick: picking && (() => picking.pick({ level: on ? [] : [key] })),
                };
              })}
            />
          </Part>
        ) : null}
        <Workplaces company={company} picking={picking} />
        <Pay company={company} />
      </div>
      {inHead && few ? null : <Similar company={company} />}
    </div>
  );
}

type Narrowed = { key: string; label: string; patch: Partial<Narrow> };

// The filters on, each to take off with a click.
function onNow(on: Narrow, company: CompanyDetail, words: BoardWords): Narrowed[] {
  const place = company.places.find(
    (each) => each.name.toLowerCase() === on.where || on.country?.includes(each.country),
  );
  return [
    ...(on.where || on.country?.length
      ? [
          {
            key: "where",
            label:
              place && company.placesAre === "countries"
                ? words.country(place.country)
                : (place?.name ?? on.where),
            patch: { where: "", country: [] },
          },
        ]
      : []),
    ...(on.role ?? []).map((key): Narrowed => ({
      key,
      label: words.kind(key),
      patch: { role: [] },
    })),
    ...on.level.map((key): Narrowed => ({
      key,
      label: words.levelChoice(key),
      patch: { level: [] },
    })),
    ...on.workplace.map((key): Narrowed => ({
      key,
      label: words.workplaceChoice(key),
      patch: { workplace: [] },
    })),
  ];
}

function Missing() {
  const linkTo = useBoardHref();
  const { c } = useWords();
  return (
    <div className="max-w-155 pb-35 max-sm:pb-20">
      <h1 className={H1}>{c.gone.title}</h1>
      <p className="mt-2.5 text-[16px] leading-[1.55] text-pretty text-neutral-600">
        {c.gone.text}
      </p>
      <div className="mt-7 flex flex-wrap gap-2.5">
        <a className={btn("ink", "lg")} href={linkTo(BOARD_PATHS.companies)}>
          {c.gone.companies}
        </a>
        <a className={btn("light", "lg")} href={linkTo(BOARD_PATHS.jobs)}>
          {c.browse}
        </a>
      </div>
    </div>
  );
}

function KeyFacts({ company }: { company: CompanyDetail }) {
  const { c, t, n, count, yearly, workplace } = useWords();
  const { pay } = company;
  const month = company.new30 ?? 0;
  const some = PLACES.filter((key) => company.workplaces[key]).length > 1;
  const facts: [string, string][] = [[count(c.openJobs, company.jobs), n(company.jobs)]];
  if (company.newThisWeek) facts.push([t.panel.newWeek, n(company.newThisWeek)]);
  else if (month) facts.push([c.newMonth, n(month)]);
  if (pay) facts.push([c.usualPay, yearly(pay.median, pay.currency)]);
  if (some && company.remoteShare)
    facts.push([workplace("remote"), `${Math.round(company.remoteShare * 100)}%`]);
  return <Facts items={facts} />;
}

// Pages kept as one static file, whose last word is in the address: the browser reads it once the page is shown.
// /company/<slug>, in any language: the last part of the path.
const slugOf = () =>
  decodeURIComponent(window.location.pathname.replace(/\/+$/, "").split("/").at(-1) ?? "")
    .toLowerCase()
    .slice(0, 100);

export function CompanyFromAddress() {
  const slug = useAddress(slugOf);
  return slug === null ? null : <CompanyPage key={slug} slug={slug} />;
}

function CompanyPage({ slug }: { slug: string }) {
  const linkTo = useBoardHref();
  const { c, t, words } = useWords();
  const company = useCompany(slug);
  const board = useBoard(null, { company: slug });
  const { state, setQuery } = board;
  const { openJob, show } = useOpenJob(board);
  const [roles, setRoles] = useState<BoardFacets["role"]>();
  const viewer = useViewer();
  const narrow = useNarrow();
  const { data, openId, applied } = state;
  const jobs = data?.jobs ?? [];
  const waiting = useSlow(state.loading);
  const fit = useFit(
    data || !state.loading ? jobs.map((job) => job.id) : null,
    viewer.user?.id ?? null,
    slug,
  );
  const ready = company && typeof company === "object" ? company : null;
  const name = ready?.name ?? c.thisCompany;

  // The kinds of work of all its jobs, kept while the list is filtered.
  if (data && !roles) setRoles(data.facets.role ?? {});

  const on: Narrow = {
    where: applied.where,
    country: applied.country,
    level: applied.level,
    role: applied.role,
    workplace: applied.workplace,
  };
  const ask = (patch: Partial<BoardQuery>) => {
    show(null);
    void setQuery(patch);
  };
  const picking: Picking = {
    on,
    pick: (patch) => {
      ask(patch);
      // The facts run longer than a filtered list: back up to its top when that is off the screen.
      const list = document.getElementById("board-list");
      if (list && (narrow || list.getBoundingClientRect().top < 0))
        list.scrollIntoView({ block: "start" });
    },
  };
  const chips = ready ? onNow(on, ready, words) : [];
  const all = ready?.jobs ?? 0;
  const filtered = chips.length > 0 || !!applied.q;
  const panel = openJob ? (
    <LazyJobPanel job={openJob} fit={fit.fits.get(openJob.id) ?? null} onClose={() => show(null)} />
  ) : null;

  return (
    <div className="board">
      <SiteNav active="companies" />
      <main id="main" className={PAGE}>
        <BackLink label={c.breadcrumb} href={linkTo(BOARD_PATHS.companies)}>
          {c.allCompanies}
        </BackLink>
        {company === "missing" ? (
          <Missing />
        ) : (
          <>
            <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-6 pb-8.5 max-[861px]:grid-cols-1 max-sm:pb-5">
              <div>
                <div className="flex items-center gap-3.5 [&>:first-child]:size-11.5 [&>:first-child]:rounded-xl [&>:first-child_img]:size-8.5">
                  {ready ? (
                    <Logo company={ready.name} src={ready.logo} />
                  ) : (
                    <span className="grid size-12 flex-none place-items-center overflow-hidden rounded-xl bg-white shadow-line" />
                  )}
                  <h1 className={H1}>{ready?.name ?? "\u00a0"}</h1>
                </div>
                <p className={LEDE}>
                  {ready ? (
                    <>
                      {ready.about?.summary ? (
                        <b>{ready.about.summary.replace(/[.\s]*$/, ". ")}</b>
                      ) : null}
                      {hiringLine(ready, c, words)}
                      {ready.about?.website ? (
                        <a
                          className="ml-2 whitespace-nowrap text-pen-700 underline decoration-pen-200 underline-offset-3 hover:decoration-current"
                          href={ready.about.website}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                        >
                          {siteName(ready.about.website)}
                        </a>
                      ) : null}
                    </>
                  ) : company === "failed" ? (
                    c.failed
                  ) : (
                    "\u00a0"
                  )}
                </p>
                {ready ? (
                  <KeyFacts company={ready} />
                ) : company === "failed" ? null : (
                  <div className="h-20.5" />
                )}
              </div>
              <Drawing name="company" width={430} height={347} />
            </header>

            <div
              className={cn(
                "b-board b-co-board grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6 border-t-rule pb-24 data-open:grid-cols-[minmax(0,1fr)_clamp(480px,46vw,600px)] max-wide:grid-cols-1 max-wide:gap-4 max-wide:data-open:grid-cols-1 max-wide:data-open:gap-4",
                openJob && !narrow && "b-open",
              )}
              data-open={openJob && !narrow ? "" : undefined}
            >
              <div className="grid min-w-0 gap-4">
                <section
                  id="board-list"
                  aria-label={t.jobs.label}
                  className={cn(LIST_CARD, JOB_ROWS)}
                >
                  <div className="flex min-h-15 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-rule py-3 pr-4 pl-5 text-[14.5px] text-neutral-600 max-sm:min-h-0 max-sm:flex-wrap max-sm:px-(--edge) max-sm:py-2.5 [&_b]:font-semibold [&_b]:text-neutral-950 [&_b]:tabular-nums">
                    <span
                      className="mr-auto text-[14.5px] whitespace-nowrap sm:in-[.b-board:not(.b-co-board)]:text-[13.5px]"
                      aria-live="polite"
                    >
                      {!data
                        ? null
                        : filtered
                          ? words.countRich(c.ofAll, all, {}, { shown: words.n(data.total) })
                          : words.countRich(t.jobs.open, data.total)}
                    </span>
                    {all > FEW_JOBS ? (
                      <ListFind
                        label={fmt(c.findLabel, { company: name })}
                        applied={applied.q}
                        onFind={(q) => ask({ q })}
                      />
                    ) : null}
                  </div>
                  <Chips
                    className="border-b border-rule px-5 py-2.5 max-sm:px-4 max-sm:py-2.5"
                    chips={chips}
                    onRemove={ask}
                  />
                  {state.failed && !data ? (
                    <EmptyState alert>{state.refused ?? c.failed}</EmptyState>
                  ) : null}
                  {(!data || waiting) && !state.failed ? (
                    <ListWaiting label={words.t.jobs.loading} rows={5} plain />
                  ) : null}
                  {data && !waiting && data.total === 0 ? (
                    <EmptyState>
                      <p>
                        {fmt(
                          !applied.q ? c.none.filters : chips.length ? c.none.both : c.none.words,
                          { company: name, words: applied.q },
                        )}
                      </p>
                      <button
                        type="button"
                        className={btn("light", "sm", "mt-3 max-sm:h-11")}
                        onClick={() => ask({ q: "", ...ALL })}
                      >
                        {words.count(c.none.all, all)}
                      </button>
                    </EmptyState>
                  ) : null}
                  <div>
                    {board.locked && !waiting ? (
                      <PageLock
                        door={board.locked}
                        jobs={jobs}
                        total={data?.total ?? 0}
                        signedIn={!!viewer.user}
                        compact={!!openJob && !narrow}
                        own
                      />
                    ) : null}
                    {(waiting || board.locked ? [] : jobs).map((job) => (
                      <JobRow
                        key={job.id}
                        job={job}
                        fit={fit.fits.get(job.id)?.score ?? null}
                        selected={job.id === openId}
                        compact={!!openJob && !narrow}
                        own
                        onOpen={show}
                      />
                    ))}
                  </div>
                  {data && data.pages > 1 ? (
                    <Pages
                      page={board.page}
                      pages={data.pages}
                      onNear={board.near}
                      onTurn={(page) => {
                        show(null);
                        void board.turn(page);
                        document.getElementById("board-list")?.scrollIntoView({ block: "start" });
                      }}
                    />
                  ) : null}
                </section>
                {ready && ready.jobs <= FEW_JOBS ? <Similar company={ready} wide /> : null}
              </div>

              {panel && !narrow ? (
                panel
              ) : ready ? (
                <Side company={ready} inHead roles={roles} picking={picking} />
              ) : null}
            </div>
          </>
        )}
      </main>
      <JobSheet job={openJob} onClose={() => show(null)}>
        {panel}
      </JobSheet>
    </div>
  );
}
