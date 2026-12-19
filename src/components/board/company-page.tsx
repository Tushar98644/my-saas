"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { WORK_KINDS } from "@/lib/board/kinds";
import type { Seniority } from "@/lib/job-feed/types";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import g from "./pages.module.css";
import f from "./fixes.module.css";
import { ApplyWindow } from "./apply-window";
import { Drawing } from "./drawing";
import { JobPanel, type PanelTab } from "./job-panel";
import { JobRow, LockIcon } from "./job-row";
import { JobSheet } from "./job-sheet";
import { BOARD_PATHS, useBoardHref } from "./links";
import { ListFind } from "./list-find";
import { Logo } from "./logo";
import { Pages } from "./pages";
import { openProSheet } from "./pro-sheet";
import { CloseIcon, useNarrow } from "./sheet";
import { SiteNav } from "./site-nav";
import type { BoardFacets, BoardQuery, CompanyDetail, Workplace } from "./types";
import { useBoard } from "./use-board";
import { useCompany, useFounders } from "./use-companies";
import { useFit } from "./use-fit";
import { useViewer } from "./use-viewer";
import { useSlow } from "./waiting";
import { type BoardWords, useBoardWords } from "./words";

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

// A fact with its number of jobs and a bar; on the company's own page it is a button that filters the list.
function Facts({
  rows,
  bars = true,
}: {
  bars?: boolean;
  rows: { key: string; name: string; n: number; tone?: string; on?: boolean; pick?: () => void }[];
}) {
  const { c, n: count } = useWords();
  const top = Math.max(1, ...rows.map(({ n }) => n));
  return (
    <ul className={cn(g.factRows, !bars && g.noBars)}>
      {rows.map(({ key, name, n, tone, on, pick }) => {
        const row = (
          <>
            <span>{name}</span>
            {bars ? (
              <span className={g.factBar}>
                <i style={{ width: `${(n / top) * 100}%`, background: tone }} />
              </span>
            ) : null}
            <b>{count(n)}</b>
          </>
        );
        return (
          <li key={key}>
            {pick ? (
              <button
                type="button"
                aria-pressed={!!on}
                title={fmt(c.showOnly, { name })}
                onClick={pick}
              >
                {row}
              </button>
            ) : (
              <div>{row}</div>
            )}
          </li>
        );
      })}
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
  remote: "var(--paint-blue)",
  hybrid: "var(--paint-iris)",
  onsite: "var(--paint-coral)",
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
    <section className={s.side}>
      <h2 className={g.factH}>{c.speed.title}</h2>
      <p className={g.factLine}>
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
          <div className={s.spark} aria-hidden>
            {days.map((n, i) => (
              <i
                key={i}
                className={cn(!n && s.zero, n > 0 && i >= days.length - WEEK && g.thisWeek)}
                style={{ height: n ? `${Math.max(6, (n / peak) * 100)}%` : undefined }}
              />
            ))}
          </div>
          <div className={s.sparkAxis} aria-hidden>
            <span>{c.speed.start}</span>
            <span>{c.speed.today}</span>
          </div>
        </>
      ) : null}
    </section>
  );
}

// Remote, hybrid and on-site as parts of one bar. One kind only is a sentence, and the page's heading says it.
function Workplaces({ company, picking }: { company: CompanyDetail; picking?: Picking }) {
  const { c, n: count, workplace } = useWords();
  const rows = PLACES.map((key) => ({ key, n: company.workplaces[key] ?? 0 })).filter(
    ({ n }) => n > 0,
  );
  if (rows.length < 2) return null;
  return (
    <section className={s.side}>
      <h2 className={g.factH}>{c.workplaces}</h2>
      <div className={g.parts} aria-hidden>
        {rows.map(({ key, n }) => (
          <i key={key} style={{ flexGrow: n, background: PLACE_TONE[key] }} />
        ))}
      </div>
      <ul className={g.partRows}>
        {rows.map(({ key, n }) => {
          const on = !!picking?.on.workplace.includes(key);
          const row = (
            <>
              <i style={{ background: PLACE_TONE[key] }} aria-hidden />
              <span>{workplace(key)}</span>
              <b>{count(n)}</b>
            </>
          );
          return (
            <li key={key}>
              {picking ? (
                <button
                  type="button"
                  aria-pressed={on}
                  title={fmt(c.showOnly, { name: workplace(key) })}
                  onClick={() => picking.pick({ workplace: on ? [] : [key] })}
                >
                  {row}
                </button>
              ) : (
                <div>{row}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Pay from the company's own job posts that list it: the middle half of it, with the median marked.
function Pay({ company }: { company: CompanyDetail }) {
  const { c, rich, pay: payText, count } = useWords();
  const pay = company.pay;
  if (!pay)
    return company.jobs <= FEW_JOBS ? null : (
      <section className={s.side}>
        <h2 className={g.factH}>{c.pay.title}</h2>
        <p className={g.factLine}>{c.pay.few}</p>
      </section>
    );
  const money = (n: number) => payText({ min: n, max: n, currency: pay.currency, period: "year" });
  const all = pay.n >= company.jobs;
  return (
    <section className={s.side}>
      <h2 className={g.factH}>{c.pay.title}</h2>
      <p className={g.payBig}>
        {money(pay.median)} <small>{c.pay.middle}</small>
      </p>
      <p className={g.factLine}>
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
  const { c, t } = useWords();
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
  const summary = inHead ? undefined : about.summary;
  if (!summary && facts.length === 0) return null;
  const title = fmt(t.panel.aboutCompany, { company: company.name });
  return (
    <section className={cn(s.card, s.side)} aria-label={title}>
      <h2 className={g.factH}>{title}</h2>
      {summary ? <p className={s.coSummary}>{summary}</p> : null}
      {facts.length ? (
        <dl className={cn(s.coFacts, s.coAbout)}>
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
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
function Founders({ company, fixture }: { company: CompanyDetail; fixture: boolean }) {
  const { c, count: counted } = useWords();
  const { pro } = useViewer();
  const count = company.founders?.count ?? 0;
  const people = useFounders(fixture, company.slug, pro && count > 0);
  if (count === 0 || people?.length === 0) return null;
  return (
    <section className={cn(s.card, s.side)} aria-label={c.founders.title}>
      <h2 className={g.factH}>{c.founders.title}</h2>
      {people ? (
        <ul className={s.coPeople}>
          {people.map((person) => (
            <li key={person.name}>
              <span>
                <b>{person.name}</b>
                <small>{person.role}</small>
              </span>
              {person.profile ? (
                <a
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
        <p className={s.uMuted}>{c.founders.loading}</p>
      ) : (
        <>
          <p className={g.factLine}>{counted(c.founders.know, count, { company: company.name })}</p>
          <button
            type="button"
            className={cn(s.btn, s.line, s.small, s.coUnlock)}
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
  const all = PLACES.find((key) => company.workplaces[key] === company.jobs);
  const how =
    company.jobs > 1 && all === "remote"
      ? hires.remote
      : company.jobs > 1 && all === "onsite"
        ? hires.onsite
        : "";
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

function Similar({
  company,
  fixture,
  wide = false,
}: {
  company: CompanyDetail;
  fixture: boolean;
  wide?: boolean;
}) {
  const linkTo = useBoardHref();
  const { c: words, t, count } = useWords();
  if (!company.similar.length) return null;
  return (
    <section className={cn(s.card, s.side, wide && g.similarWide)}>
      <h2 className={g.factH}>{words.similar}</h2>
      <div className={s.top}>
        {company.similar.map((c) => (
          <a
            key={c.slug}
            className={s.topRow}
            href={linkTo(`${BOARD_PATHS.company}/${c.slug}`, fixture)}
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
  fixture,
  inHead = false,
  roles,
  picking,
}: {
  company: CompanyDetail;
  fixture: boolean;
  inHead?: boolean;
  roles?: BoardFacets["role"];
  picking?: Picking;
}) {
  const { c, kind, level, country } = useWords();
  const few = company.jobs <= FEW_JOBS;
  const inCities = company.placesAre !== "countries";
  const kinds = WORK_KINDS.map((key) => ({ key, n: roles?.[key] ?? 0 }))
    .filter(({ n }) => n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, KINDS_SHOWN);
  const levels = (Object.keys(LEVEL_TONE) as Seniority[]).filter((key) => company.levels[key]);
  return (
    <div className={cn(s.rail, inHead && g.always)}>
      <About company={company} inHead={inHead} />
      <div className={g.facts}>
        <Speed company={company} />
        {!few && kinds.length > 1 ? (
          <section className={s.side}>
            <h2 className={g.factH}>{c.hireFor}</h2>
            <Facts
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
          </section>
        ) : null}
        {company.places.length > 1 ? (
          <section className={s.side}>
            <h2 className={g.factH}>{c.hireWhere}</h2>
            <Facts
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
          </section>
        ) : null}
        {!few && levels.length > 1 ? (
          <section className={s.side}>
            <h2 className={g.factH}>{c.levels}</h2>
            <Facts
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
          </section>
        ) : null}
        <Workplaces company={company} picking={picking} />
        <Pay company={company} />
      </div>
      <Founders company={company} fixture={fixture} />
      {inHead && few ? null : <Similar company={company} fixture={fixture} />}
    </div>
  );
}

type Narrowed = { key: string; label: string; off: Partial<Narrow> };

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
            off: { where: "", country: [] },
          },
        ]
      : []),
    ...(on.role ?? []).map((key): Narrowed => ({
      key,
      label: words.kind(key),
      off: { role: [] },
    })),
    ...on.level.map((key): Narrowed => ({ key, label: words.level(key), off: { level: [] } })),
    ...on.workplace.map((key): Narrowed => ({
      key,
      label: words.workplace(key),
      off: { workplace: [] },
    })),
  ];
}

function Missing({ fixture }: { fixture: boolean }) {
  const linkTo = useBoardHref();
  const { c } = useWords();
  return (
    <div className={g.gone}>
      <h1>{c.gone.title}</h1>
      <p>{c.gone.text}</p>
      <div className={s.ctaRow}>
        <a className={cn(s.btn, s.fern, s.big)} href={linkTo(BOARD_PATHS.companies, fixture)}>
          {c.gone.companies}
        </a>
        <a className={cn(s.btn, s.line, s.big)} href={linkTo(BOARD_PATHS.jobs, fixture)}>
          {c.browse}
        </a>
      </div>
    </div>
  );
}

function KeyFacts({ company }: { company: CompanyDetail }) {
  const { c, t, n, count, pay: payText, workplace } = useWords();
  const { pay } = company;
  const month = company.new30 ?? 0;
  const some = PLACES.filter((key) => company.workplaces[key]).length > 1;
  const facts: [string, string][] = [
    [count(c.openJobs, company.jobs), n(company.jobs)],
    ...(company.newThisWeek
      ? [[t.panel.newWeek, n(company.newThisWeek)] as [string, string]]
      : month
        ? [[c.newMonth, n(month)] as [string, string]]
        : []),
    ...(pay
      ? [
          [
            c.usualPay,
            payText({ min: pay.median, max: pay.median, currency: pay.currency, period: "year" }),
          ] as [string, string],
        ]
      : []),
    ...(some && company.remoteShare
      ? [[workplace("remote"), `${Math.round(company.remoteShare * 100)}%`] as [string, string]]
      : []),
  ];
  return (
    <dl className={cn(s.uStats, g.keyFacts)}>
      {facts.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CompanyPage({ slug, fixture = false }: { slug: string; fixture?: boolean }) {
  const linkTo = useBoardHref();
  const { c, t, words } = useWords();
  const company = useCompany(fixture, slug);
  const { state, setQuery, open } = useBoard(null, fixture, { company: slug });
  const [tab, setTab] = useState<PanelTab>("job");
  const [applying, setApplying] = useState(false);
  const [roles, setRoles] = useState<BoardFacets["role"]>();
  const viewer = useViewer();
  const narrow = useNarrow();
  const { data, openId, applied } = state;
  const jobs = data?.jobs ?? [];
  const waiting = useSlow(state.loading);
  const fit = useFit(
    jobs.map((job) => job.id),
    !!viewer.user && !fixture,
  );
  const openJob = jobs.find((j) => j.id === openId) ?? null;
  const ready = company && company !== "missing" ? company : null;
  const name = ready?.name ?? c.thisCompany;

  // The kinds of work of all its jobs, kept while the list is filtered.
  if (data && !roles) setRoles(data.facets.role ?? {});

  // The open job stays in the address, so sign-in and checkout come back to it.
  const show = useCallback(
    (id: string | null) => {
      open(id);
      const url = new URL(window.location.href);
      if (id) url.searchParams.set("job", id);
      else url.searchParams.delete("job");
      window.history.replaceState(window.history.state, "", url);
    },
    [open],
  );
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("job");
    if (id) open(id);
  }, [open]);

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
    <JobPanel
      job={openJob}
      sample={false}
      fit={fit.fits.get(openJob.id) ?? null}
      tab={tab}
      onTab={setTab}
      onClose={() => show(null)}
      onApply={() => setApplying(true)}
      playing={false}
    />
  ) : null;

  return (
    <div className={s.root}>
      <SiteNav active="companies" fixture={fixture} />
      <main id="main" className={cn(s.wrap, f.touch)}>
        <nav className={cn(s.crumbs, g.crumb)} aria-label={c.breadcrumb}>
          <a href={linkTo(BOARD_PATHS.companies, fixture)}>{c.allCompanies}</a>
        </nav>
        {company === "missing" ? (
          <Missing fixture={fixture} />
        ) : (
          <>
            <header className={cn(g.head, g.headArt, g.under)}>
              <div>
                <div className={g.coName}>
                  {ready ? (
                    <Logo company={ready.name} src={ready.logo} />
                  ) : (
                    <span className={s.logo} />
                  )}
                  <h1>{ready?.name ?? "\u00a0"}</h1>
                </div>
                <p>
                  {ready ? (
                    <>
                      {ready.about?.summary ? (
                        <b>{ready.about.summary.replace(/[.\s]*$/, ". ")}</b>
                      ) : null}
                      {hiringLine(ready, c, words)}
                      {ready.about?.website ? (
                        <a
                          className={g.site}
                          href={ready.about.website}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                        >
                          {siteName(ready.about.website)}
                        </a>
                      ) : null}
                    </>
                  ) : (
                    "\u00a0"
                  )}
                </p>
                {ready ? <KeyFacts company={ready} /> : <div className={g.keyWait} />}
              </div>
              <Drawing name="company" width={920} height={742} />
            </header>

            <div
              className={cn(s.board, s.coBoard, g.co, openJob && !narrow && s.open)}
              data-open={openJob && !narrow ? "" : undefined}
            >
              <div className={g.coMain}>
                <section id="board-list" aria-label={t.jobs.label} className={cn(s.card, s.list)}>
                  <div className={cn(s.listH, g.coListH)}>
                    <span className={s.count} aria-live="polite">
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
                  {chips.length ? (
                    <div className={g.coOn}>
                      {chips.map((chip) => (
                        <button
                          key={chip.key}
                          type="button"
                          className={s.chip}
                          onClick={() => ask(chip.off)}
                          aria-label={fmt(t.jobs.removeFilter, { filter: chip.label })}
                        >
                          {chip.label}
                          <CloseIcon />
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {state.failed && !data ? <p className={s.empty}>{c.failed}</p> : null}
                  {(!data || waiting) && !state.failed ? (
                    <div className={s.skel} aria-hidden>
                      {[0, 1, 2, 3, 4].map((each) => (
                        <div key={each} className={cn(s.skelRow, g.ownWait)}>
                          <div>
                            <i />
                            <i />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {data && !waiting && data.total === 0 ? (
                    <div className={s.empty}>
                      <p>
                        {fmt(
                          !applied.q ? c.none.filters : chips.length ? c.none.both : c.none.words,
                          { company: name, words: applied.q },
                        )}
                      </p>
                      <button
                        type="button"
                        className={cn(s.btn, s.line)}
                        onClick={() => ask({ q: "", ...ALL })}
                      >
                        {words.count(c.none.all, all)}
                      </button>
                    </div>
                  ) : null}
                  <div>
                    {(waiting ? [] : jobs).map((job) => (
                      <JobRow
                        key={job.id}
                        job={job}
                        fit={fit.fits.get(job.id)?.score ?? null}
                        selected={job.id === openId}
                        compact={!!openJob && !narrow}
                        own
                        onOpen={() => {
                          setTab("job");
                          show(job.id);
                        }}
                      />
                    ))}
                  </div>
                  {data && data.pages > 1 ? (
                    <Pages
                      page={data.page}
                      pages={data.pages}
                      onTurn={(page) => {
                        ask({ page });
                        document.getElementById("board-list")?.scrollIntoView({ block: "start" });
                      }}
                    />
                  ) : null}
                </section>
                {ready && ready.jobs <= FEW_JOBS ? (
                  <Similar company={ready} fixture={fixture} wide />
                ) : null}
              </div>

              {panel && !narrow ? (
                panel
              ) : ready ? (
                <Side company={ready} fixture={fixture} inHead roles={roles} picking={picking} />
              ) : null}
            </div>
          </>
        )}
      </main>
      {narrow ? (
        <JobSheet open={!!openJob} onClose={() => show(null)} title={openJob?.title ?? t.jobs.job}>
          {panel}
        </JobSheet>
      ) : null}
      {applying && openJob ? (
        <ApplyWindow job={openJob} onClose={() => setApplying(false)} />
      ) : null}
    </div>
  );
}
