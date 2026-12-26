"use client";

import { useEffect, useRef, useState } from "react";
import { useMessages } from "@/i18n/client";
import { CompanyFilters, companyChips } from "./company-filters";
import { Drawing } from "../ui/drawing";
import { Icon } from "../ui/icons";
import { useCompanyHref } from "../ui/links";
import { Logo } from "../ui/logo";
import { Chips, toggleRemote } from "../search/filter-chips";
import { lockOf } from "../search/lock";
import { ListLock } from "../search/page-lock";
import { Pages } from "../search/pages";
import { type Picture, Picks } from "../search/picks";
import { FilterSheet, useNarrow } from "../ui/sheet";
import { SiteNav } from "../ui/site-nav";
import { nearCompany } from "../data/queries";
import type { CompaniesQuery, CompanySummary, CompaniesResponse } from "../data/types";
import { useAppQueryClient } from "@/lib/queries/client";
import {
  ALL_COMPANIES,
  companiesFrom,
  companiesPageFrom,
  companiesParams,
  NO_FILTERS,
  useCompanies,
} from "./use-companies";
import { useViewer } from "../search/use-viewer";
import { refreshMe } from "@/features/account/components/use-me";
import { keptRows, ListWaiting, useSlow } from "../ui/waiting";
import { cn } from "@/lib/utils";
import { useBoardWords } from "../ui/words";
import { btn, PAGE, BADGE, PageHead, EmptyState } from "../ui/ui";

const SORTS: CompaniesQuery["sort"][] = ["jobs", "new", "pay", "name"];

const Unit = ({ children }: { children: string }) => (
  <span className="absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)] max-sm:static max-sm:size-auto max-sm:font-normal max-sm:[clip-path:none]">
    {" "}
    {children}
  </span>
);

function Row({ company: c, href }: { company: CompanySummary; href: string }) {
  const client = useAppQueryClient();
  const words = useBoardWords();
  const t = useMessages("boardCompanies");
  const { n } = words;
  const remote = c.remoteShare > 0 ? `${Math.max(1, Math.round(c.remoteShare * 100))}%` : t.none;
  return (
    <a
      className="pg-co-row grid grid-cols-[minmax(0,1fr)_168px_92px_100px_76px_60px] items-center gap-x-3.5 gap-y-1 py-3.25 pr-5.5 pl-4.5 text-right text-[15px] text-neutral-950 tabular-nums in-[.pg-list_li]:border-t in-[.pg-list_li]:border-rule in-[.pg-list_li+li]:border-t in-[.pg-list_li+li]:border-rule in-[.pg-list]:hover:bg-[#f4f6fb] max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-3 max-sm:gap-y-px max-sm:px-4 max-sm:py-3 sm:max-[821px]:grid-cols-[minmax(0,1fr)_92px_100px_60px] [&>:first-child]:text-left max-sm:[.pg-list_li:first-child_&]:border-t-0"
      href={href}
      {...nearCompany(client, c.slug, c)}
    >
      <span className="flex min-w-0 items-center gap-3.5 max-sm:row-[1/3] [&>span:last-child]:grid [&>span:last-child]:min-w-0">
        <Logo company={c.name} src={c.logo} className="size-10 rounded-[10px] [&_img]:size-7.5" />
        <span>
          <span className="truncate text-[15.5px] leading-[1.35] font-semibold tracking-[-0.01em] in-[.pg-list]:in-[a.pg-co-row:hover]:underline in-[.pg-list]:in-[a.pg-co-row:hover]:decoration-[#c9c9c9] in-[.pg-list]:in-[a.pg-co-row:hover]:underline-offset-3">
            {c.name}
            {c.startup ? (
              <span className="ml-2 rounded-full bg-pen-50 px-1.75 py-px text-[12px] font-medium tracking-normal text-pen-700">
                {t.startup}
              </span>
            ) : null}
          </span>
          <span className="truncate text-[13.5px] leading-[1.45] text-neutral-600">
            {c.topPlaces.slice(0, 2).join(", ")}
            {c.countries > 1 ? `, ${words.count(t.countries, c.countries)}` : ""}
          </span>
        </span>
      </span>
      <span className="text-left text-[14px] leading-[1.4] text-[#616161] max-[821px]:hidden">
        {(c.roles ?? []).map(words.kind).join(", ")}
      </span>
      <span className="font-semibold max-sm:self-end max-sm:text-[14.5px]">
        {n(c.jobs)}
        <Unit>{words.count(words.t.jobs.count, c.jobs)}</Unit>
      </span>
      <span className="text-[#616161] max-sm:self-start max-sm:text-[13.5px]">
        {c.newThisWeek ? n(c.newThisWeek) : t.none}
        <Unit>{t.unitNew}</Unit>
      </span>
      <span className="text-[#616161] max-[821px]:hidden">
        {c.pay ? words.yearly(c.pay.median, c.pay.currency) : ""}
      </span>
      <span className="text-[#616161] max-sm:hidden">
        {remote}
        <Unit>{t.unitRemote}</Unit>
      </span>
    </a>
  );
}

export function CompaniesPage({
  initial = null,
  letters,
}: {
  initial?: CompaniesResponse | null;
  letters?: { label: string; links: { href: string; label: string }[] };
}) {
  const companyHref = useCompanyHref();
  const words = useBoardWords();
  const t = useMessages("boardCompanies");
  const { n } = words;
  const { jobs: jobWords, filters: f2 } = words.t;
  // Null until the page's address is read, so a shared or reopened list starts with its filters on.
  const [query, setQuery] = useState<CompaniesQuery | null>(null);
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const narrow = useNarrow();
  // The server said no to this page, whatever the account read earlier says.
  const [denied, setDenied] = useState(false);
  const { user, pro, loading: unknown } = useViewer();
  const { question, holding, locked } = lockOf(
    { page },
    { signedIn: user !== null, pro, loading: unknown },
    denied,
  );
  const { data, failed, refused, closed, loading } = useCompanies(query, question.page, initial);
  if (closed && !denied) setDenied(true);
  useEffect(() => {
    if (denied) void refreshMe();
  }, [denied]);
  const slow = useSlow(loading || holding);
  const kept = slow && !!data?.companies.length;
  const waiting = slow && !kept;
  const list = useRef<HTMLElement>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setQuery(companiesFrom(window.location.search));
    setPage(companiesPageFrom(window.location.search));
  }, []);

  const now = query ?? ALL_COMPANIES;
  const show = (next: CompaniesQuery, to: number) => {
    setQuery(next);
    setPage(to);
    setDenied(false);
    const url = new URL(window.location.href);
    url.search = companiesParams(next, to);
    window.history.replaceState(window.history.state, "", url);
  };
  const change = (patch: Partial<CompaniesQuery>) => show({ ...now, ...patch }, 1);
  const turn = (to: number) => {
    show(now, to);
    const top = list.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollBy({ top: top - 88, behavior: "instant" });
  };
  const chips = companyChips(now, words, t);
  const row = (c: CompanySummary) => (
    <li key={c.slug}>
      <Row company={c} href={companyHref(c.slug, c.page)} />
    </li>
  );
  const total = data?.total ?? 0;
  const facets = data?.facets ?? null;
  const quick: {
    picture: Picture;
    label: string;
    on: boolean;
    n?: number;
    patch: Partial<CompaniesQuery>;
  }[] = [
    {
      picture: "remote",
      label: jobWords.found.remote,
      on: now.workplace.includes("remote"),
      n: facets?.workplace.remote,
      patch: toggleRemote(now),
    },
    {
      picture: "week",
      label: words.t.panel.newWeek,
      on: now.week,
      n: facets?.week,
      patch: { week: !now.week },
    },
    {
      picture: "startup",
      label: f2.startups,
      on: now.startup,
      n: facets?.startup,
      patch: { startup: !now.startup },
    },
    { picture: "pay", label: f2.pay, on: now.pay, n: facets?.pay, patch: { pay: !now.pay } },
  ];

  return (
    <div className="board">
      <SiteNav active="companies" />
      <main id="main" className={PAGE}>
        <PageHead
          title={t.h1}
          lede={t.lede}
          aside={<Drawing name="companies" width={430} height={366} />}
        >
          <label className="relative mt-5.5 block max-w-130 [&_svg]:pointer-events-none [&_svg]:absolute [&_svg]:top-[50%] [&_svg]:left-5 [&_svg]:[translate:0_-50%] [&_svg]:text-neutral-600">
            <Icon name="search" size={18} />
            <input
              className="h-13 w-full rounded-full bg-white pr-5 pl-12.5 text-[16px] text-neutral-950 shadow-[0_0_0_1px_#dedede,0_10px_28px_-18px_rgb(0_0_0/0.28)] placeholder:text-[#737373]"
              type="search"
              name="company"
              autoComplete="off"
              value={now.q}
              onChange={(e) => change({ q: e.target.value })}
              placeholder={t.find}
              aria-label={t.find}
            />
          </label>
          <Picks
            label={jobWords.quickFilters}
            picks={quick.map(({ n: found, patch, ...pick }) => ({
              ...pick,
              count: found === undefined ? undefined : n(found),
              onPick: () => change(patch),
            }))}
          />
        </PageHead>

        <div className="grid grid-cols-[232px_minmax(0,1fr)] items-start gap-8 pb-24 max-wide:grid-cols-1 max-wide:gap-0">
          <CompanyFilters query={now} facets={facets} onChange={change} />
          <section ref={list} aria-label={t.label}>
            <div className="flex items-center gap-4 border-t-rule pb-4 text-[14.5px] text-neutral-600 max-[761px]:flex-wrap max-[761px]:gap-2.5 max-sm:flex-wrap">
              <button
                type="button"
                className="hidden max-wide:inline-flex max-wide:h-11 max-wide:cursor-pointer max-wide:items-center max-wide:gap-2 max-wide:rounded-full max-wide:border-0 max-wide:bg-white max-wide:px-4.5 max-wide:py-0 max-wide:font-[inherit] max-wide:text-[15px] max-wide:leading-[inherit] max-wide:font-medium max-wide:text-neutral-950 max-wide:shadow-[inset_0_0_0_1px_#d4d4d4]"
                aria-haspopup="dialog"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen(true)}
              >
                {f2.title}
                {chips.length ? <span className={BADGE}>{chips.length}</span> : null}
              </button>
              <span
                className="mr-auto ml-1 text-[14.5px] whitespace-nowrap max-[761px]:order-3 max-[761px]:m-0 max-[761px]:w-full [&_b]:font-semibold [&_b]:text-neutral-950"
                aria-live="polite"
              >
                {data ? words.countRich(t.count, total) : null}
              </span>
              <label className="ml-auto max-[761px]:flex-1">
                <span className="sr-only">{jobWords.sort}</span>
                <select
                  className={
                    "field-select h-11.5 rounded-full bg-white bg-[position:right_16px_center] pr-9.5 pl-4.5 text-[14.5px] text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:shadow-[inset_0_0_0_1px_#c9c9c9] max-[761px]:h-11 max-[761px]:w-full"
                  }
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
            <Chips className="pb-3.5" chips={chips} onRemove={change} />

            {waiting || (!data && !failed) ? <ListWaiting label={jobWords.loading} /> : null}
            {data?.companies.length && !waiting ? (
              <div
                aria-busy={kept || undefined}
                className={cn(
                  "pg-list list-none overflow-hidden rounded-2xl bg-white shadow-line",
                  keptRows(kept),
                )}
              >
                <div
                  className="pg-co-row grid grid-cols-[minmax(0,1fr)_168px_92px_100px_76px_60px] items-center gap-x-3.5 gap-y-1 py-2.75 pr-5.5 pl-4.5 text-right text-[13px] text-[#616161] tabular-nums in-[.pg-list_li]:border-t in-[.pg-list_li]:border-rule in-[.pg-list_li+li]:border-t in-[.pg-list_li+li]:border-rule max-sm:hidden max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-3 max-sm:gap-y-px max-sm:px-4 max-sm:py-3 sm:max-[821px]:grid-cols-[minmax(0,1fr)_92px_100px_60px] [&>:first-child]:text-left max-sm:[.pg-list_li:first-child_&]:border-t-0"
                  aria-hidden
                >
                  <span>{t.head.company}</span>
                  <span className="text-left text-[13px] leading-[1.4] max-[821px]:hidden">
                    {t.head.mostly}
                  </span>
                  <span>{chips.length ? t.head.matching : t.head.open}</span>
                  <span>{words.t.panel.newWeek}</span>
                  <span>{t.head.pay}</span>
                  <span>{words.workplace("remote")}</span>
                </div>
                {locked ? (
                  <ListLock door={locked} proLine={t.lockLine} signedIn={user !== null}>
                    <ul>{data.companies.slice(0, 8).map(row)}</ul>
                  </ListLock>
                ) : (
                  <ul>{data.companies.map(row)}</ul>
                )}
              </div>
            ) : null}
            {failed && !data ? <EmptyState alert>{refused ?? t.failed}</EmptyState> : null}
            {data && !waiting && data.companies.length === 0 ? (
              <div className="grid justify-items-start gap-3.5 rounded-2xl bg-white px-6 py-8.5 text-neutral-600 shadow-line">
                <p>{now.q.trim() ? t.noName : t.noFilters}</p>
                <button
                  type="button"
                  className={btn("light", "sm")}
                  onClick={() => change({ q: "", ...NO_FILTERS })}
                >
                  {t.every}
                </button>
              </div>
            ) : null}
            {data && !waiting && data.pages > 1 ? (
              <Pages page={page} pages={data.pages} onTurn={turn} />
            ) : null}
          </section>
        </div>
        {letters ? (
          <nav
            className="my-10 grid gap-2.5 border-t border-neutral-200 pt-6"
            aria-label={letters.label}
          >
            <p className="text-[14px] font-semibold">{letters.label}</p>
            <ul className="-ml-2 flex flex-wrap gap-1">
              {letters.links.map(({ href, label }) => (
                <li key={href}>
                  <a
                    className="grid h-8 min-w-8 place-items-center rounded-full px-2 text-[14px] text-neutral-600 hover:bg-white hover:text-neutral-950"
                    href={href}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </main>
      <FilterSheet
        open={filtersOpen && narrow}
        onClose={() => setFiltersOpen(false)}
        onClear={chips.length ? () => change(NO_FILTERS) : null}
        show={data ? words.count(t.show, total) : t.showAny}
      >
        <CompanyFilters inSheet query={now} facets={facets} onChange={change} />
      </FilterSheet>
    </div>
  );
}
