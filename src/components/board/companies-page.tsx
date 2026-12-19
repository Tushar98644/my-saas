"use client";

import { useEffect, useState } from "react";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { CompanyFilters, companyChips } from "./company-filters";
import { Drawing } from "./drawing";
import f from "./fixes.module.css";
import { Icon } from "./icons";
import { BOARD_PATHS, useBoardHref } from "./links";
import { Logo } from "./logo";
import g from "./pages.module.css";
import { CloseIcon, Sheet, useNarrow } from "./sheet";
import { SiteNav } from "./site-nav";
import tools from "./tools-page.module.css";
import type { CompaniesQuery, CompanySummary, CompaniesResponse } from "./types";
import {
  ALL_COMPANIES,
  companiesFrom,
  companiesParams,
  NO_FILTERS,
  useCompanies,
} from "./use-companies";
import { ListWaiting, useSlow } from "./waiting";
import { useBoardWords } from "./words";

const SORTS: CompaniesQuery["sort"][] = ["jobs", "new", "pay", "name"];

function Row({ company: c, href }: { company: CompanySummary; href: string }) {
  const words = useBoardWords();
  const t = useMessages("boardCompanies");
  const { n } = words;
  const remote = c.remoteShare > 0 ? `${Math.max(1, Math.round(c.remoteShare * 100))}%` : t.none;
  return (
    <a className={g.coRow} href={href}>
      <span className={g.who}>
        <Logo company={c.name} src={c.logo} className={g.logo} />
        <span>
          <span className={g.name}>
            {c.name}
            {c.startup ? <span className={g.tag}>{t.startup}</span> : null}
          </span>
          <span className={g.where}>
            {c.topPlaces.slice(0, 2).join(", ")}
            {c.countries > 1 ? `, ${words.count(t.countries, c.countries)}` : ""}
          </span>
        </span>
      </span>
      <span className={cn(g.soft, g.for)}>{(c.roles ?? []).map(words.kind).join(", ")}</span>
      <span className={g.jobs}>
        {n(c.jobs)}
        <span className={g.unit}> {words.count(words.t.jobs.count, c.jobs)}</span>
      </span>
      <span className={cn(g.soft, g.new)}>
        {c.newThisWeek ? n(c.newThisWeek) : t.none}
        <span className={g.unit}> {t.unitNew}</span>
      </span>
      <span className={cn(g.soft, g.usual)}>
        {c.pay
          ? words.pay({
              min: c.pay.median,
              max: c.pay.median,
              currency: c.pay.currency,
              period: "year",
            })
          : ""}
      </span>
      <span className={cn(g.soft, g.remote)}>
        {remote}
        <span className={g.unit}> {t.unitRemote}</span>
      </span>
    </a>
  );
}

export function CompaniesPage({
  fixture = false,
  initial = null,
  letters,
}: {
  fixture?: boolean;
  // The plain page's companies, already in its HTML.
  initial?: CompaniesResponse | null;
  // The A to Z directory, under the list.
  letters?: { label: string; links: { href: string; label: string }[] };
}) {
  const linkTo = useBoardHref();
  const words = useBoardWords();
  const t = useMessages("boardCompanies");
  const { n } = words;
  const { jobs: jobWords, filters: f2 } = words.t;
  // Null until the page's address is read, so a shared or reopened list starts with its filters on.
  const [query, setQuery] = useState<CompaniesQuery | null>(null);
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const narrow = useNarrow();
  const { data, failed, loading } = useCompanies(fixture, query, page, initial);
  // Another page is added under the list, so only a new search replaces it.
  const waiting = useSlow(loading && page === 1);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setQuery(companiesFrom(window.location.search));
  }, []);

  const now = query ?? ALL_COMPANIES;
  const change = (patch: Partial<CompaniesQuery>) => {
    const next = { ...now, ...patch };
    setQuery(next);
    setPage(1);
    const url = new URL(window.location.href);
    url.search = companiesParams(next);
    if (fixture) url.searchParams.set("fixture", "1");
    window.history.replaceState(window.history.state, "", url);
  };
  const chips = companyChips(now, words, t);
  const total = data?.total ?? 0;
  const facets = data?.facets ?? null;
  const remote = now.workplace.includes("remote");
  // The filters people reach for first, the same ones as in the sidebar.
  const quick: { label: string; on: boolean; n?: number; patch: Partial<CompaniesQuery> }[] = [
    {
      label: jobWords.found.remote,
      on: remote,
      n: facets?.workplace.remote,
      patch: {
        workplace: remote
          ? now.workplace.filter((each) => each !== "remote")
          : [...now.workplace, "remote"],
      },
    },
    { label: words.t.panel.newWeek, on: now.week, n: facets?.week, patch: { week: !now.week } },
    { label: f2.startups, on: now.startup, n: facets?.startup, patch: { startup: !now.startup } },
    { label: f2.pay, on: now.pay, n: facets?.pay, patch: { pay: !now.pay } },
  ];

  return (
    <div className={s.root}>
      <SiteNav active="companies" fixture={fixture} />
      <main id="main" className={cn(s.wrap, f.touch)}>
        <header className={cn(g.head, g.headArt)}>
          <div>
            <h1>{t.h1}</h1>
            <p>{t.lede}</p>
            <label className={tools.find}>
              <Icon name="search" size={18} />
              <input
                type="search"
                name="company"
                autoComplete="off"
                value={now.q}
                onChange={(e) => change({ q: e.target.value })}
                placeholder={t.find}
                aria-label={t.find}
              />
            </label>
            <div className={tools.kinds} role="group" aria-label={jobWords.quickFilters}>
              {quick.map(({ label, on, n: found, patch }) => (
                <button key={label} type="button" aria-pressed={on} onClick={() => change(patch)}>
                  {label} {found === undefined ? null : <small>{n(found)}</small>}
                </button>
              ))}
            </div>
          </div>
          <Drawing name="companies" width={920} height={783} />
        </header>

        <div className={g.coBoard}>
          <CompanyFilters query={now} facets={facets} onChange={change} />
          <section aria-label={t.label}>
            <div className={cn(s.toolbar, g.tools)}>
              <button
                type="button"
                className={g.filtersBtn}
                aria-haspopup="dialog"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen(true)}
              >
                {f2.title}
                {chips.length ? <span className={s.onN}>{chips.length}</span> : null}
              </button>
              <span className={s.count} aria-live="polite">
                {data ? words.countRich(t.count, total) : null}
              </span>
              <label className={cn(s.uSelect, g.sortBy)}>
                <span className="sr-only">{jobWords.sort}</span>
                <select
                  value={now.sort}
                  onChange={(e) => change({ sort: e.target.value as CompaniesQuery["sort"] })}
                >
                  {SORTS.map((value) => (
                    <option key={value} value={value}>
                      {t.sort[value]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {chips.length ? (
              <div className={g.on}>
                {chips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    className={s.chip}
                    onClick={() => change(chip.patch)}
                    aria-label={fmt(jobWords.removeFilter, { filter: chip.label })}
                  >
                    {chip.label}
                    <CloseIcon />
                  </button>
                ))}
              </div>
            ) : null}

            {waiting || (!data && !failed) ? <ListWaiting label={jobWords.loading} /> : null}
            {data?.companies.length && !waiting ? (
              <div className={g.list}>
                <div className={cn(g.coRow, g.coHead)} aria-hidden>
                  <span>{t.head.company}</span>
                  <span className={g.for}>{t.head.mostly}</span>
                  <span>{chips.length ? t.head.matching : t.head.open}</span>
                  <span>{words.t.panel.newWeek}</span>
                  <span>{t.head.pay}</span>
                  <span>{words.workplace("remote")}</span>
                </div>
                <ul>
                  {data.companies.map((c) => (
                    <li key={c.slug}>
                      <Row company={c} href={linkTo(`${BOARD_PATHS.company}/${c.slug}`, fixture)} />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {failed && !data ? <p className={s.empty}>{t.failed}</p> : null}
            {data && !waiting && data.companies.length === 0 ? (
              <div className={g.none}>
                <p>{now.q.trim() ? t.noName : t.noFilters}</p>
                <button
                  type="button"
                  className={cn(s.btn, s.line)}
                  onClick={() => change({ q: "", ...NO_FILTERS })}
                >
                  {t.every}
                </button>
              </div>
            ) : null}
            {data && !waiting && data.page < data.pages ? (
              <div className={cn(s.uMore, g.more)}>
                <span>{fmt(t.showing, { shown: n(data.companies.length), total: n(total) })}</span>
                <button
                  type="button"
                  className={cn(s.btn, s.line, s.big)}
                  onClick={() => setPage(data.page + 1)}
                >
                  {t.more}
                </button>
              </div>
            ) : null}
          </section>
        </div>
        {letters ? (
          <nav className={g.letters} aria-label={letters.label}>
            <p>{letters.label}</p>
            <ul>
              {letters.links.map(({ href, label }) => (
                <li key={href}>
                  <a href={href}>{label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </main>
      <Sheet open={filtersOpen && narrow} onClose={() => setFiltersOpen(false)} label={f2.title}>
        <div className={s.sheetIn}>
          <div className={s.sheetH}>
            <h2>{f2.title}</h2>
            {chips.length ? (
              <button type="button" className={s.clear} onClick={() => change(NO_FILTERS)}>
                {words.t.clearAll}
              </button>
            ) : null}
            <button
              type="button"
              className={s.x}
              onClick={() => setFiltersOpen(false)}
              aria-label={f2.close}
            >
              <CloseIcon />
            </button>
          </div>
          <div className={s.sheetBody}>
            <CompanyFilters inSheet query={now} facets={facets} onChange={change} />
          </div>
          <div className={s.sheetFoot}>
            <button
              type="button"
              className={cn(s.btn, s.fern, s.big, s.wide)}
              onClick={() => setFiltersOpen(false)}
            >
              {data ? words.count(t.show, total) : t.showAny}
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
