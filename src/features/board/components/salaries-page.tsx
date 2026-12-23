"use client";

import { refusedWith } from "./data/ask";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Seniority } from "@/features/jobs/lib/types";
import { refreshMe } from "@/features/account/components/use-me";
import { isApiError } from "@/lib/api/client";
import { useAppQueryClient } from "@/lib/queries/client";
import { payQuery, showsPay } from "./data/queries";
import { Drawing } from "./ui/drawing";
import { BOARD_PATHS, useBoardHref } from "./ui/links";
import { LockLine } from "./search/lock-line";
import { SuggestBox } from "./search/search-bar";
import { SiteNav } from "./ui/site-nav";
import type { SalariesResponse } from "./data/types";
import { useBoard } from "./search/use-board";
import { useViewer } from "./search/use-viewer";
import { ListWaiting, useSlow } from "./ui/waiting";
import { type BoardWords, useBoardWords } from "./ui/words";
import { btn, CARD, PAGE, CardHead, PayBars, PageHead, EmptyState } from "./ui/ui";

const POPULAR = 4;
const ROLES = ["role"] as const;
// The country's English name, as the board's search reads it from an address.
const regionNames =
  typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;
function countryName(code: string): string {
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}
// Fewer posts than this and a median says more about luck than about the job.
const ENOUGH = 5;
// Posted ranges listed when there is no median.
const POSTED = 10;

// "Data analyst jobs in Berlin", from whichever of the two was searched for.
function searchName({ found }: BoardWords["t"]["jobs"], title: string, place: string): string {
  if (title && place) return fmt(found.titlePlace, { title, place });
  if (title) return fmt(found.title, { title });
  return place ? fmt(found.place, { place }) : found.all;
}

// `full`: with every role and country, which the server gives only to an account. `initial` is what anyone sees, and
// stays up when the full answer doesn't come.
function useSalaries(q: string, where: string, initial: SalariesResponse | null, full = false) {
  const open = initial && !q && !where ? { q, where, pay: initial } : undefined;
  const { data, isError, error, refetch } = useQuery(
    {
      ...payQuery(q, where, full),
      initialData: full ? undefined : open,
      placeholderData: (before) => before ?? open,
    },
    useAppQueryClient(),
  );
  // Signed out since: the page shows a visitor's answer once it knows.
  const ended = isApiError(error) && error.status === 401;
  useEffect(() => {
    if (ended) void refreshMe();
  }, [ended]);
  return { data: data ?? open ?? null, failed: isError, refused: refusedWith(error), refetch };
}

// Too few posts for a median: the ranges those posts state, as they are, and the way to the jobs themselves.
function PostedPay({ q, where }: { q: string; where: string }) {
  const linkTo = useBoardHref();
  const words = useBoardWords();
  const t = useMessages("boardSalaries").posted;
  const [start] = useState({ q, where, sort: "pay" as const });
  const { state } = useBoard(null, start, { correct: true });
  const { data, applied } = state;
  if (state.failed) return <EmptyState alert>{state.refused ?? t.failed}</EmptyState>;
  if (!data || state.loading) return null;
  const jobsHref = (job?: string) =>
    linkTo(BOARD_PATHS.jobs, {
      ...(applied.q ? { q: applied.q } : {}),
      ...(where ? { where } : {}),
      ...(job ? { job } : {}),
    });
  const search = searchName(words.t.jobs, applied.q, where);
  if (data.total === 0) return <EmptyState>{fmt(t.none, { search })}</EmptyState>;
  const paid = data.jobs.filter((job) => job.pay).slice(0, POSTED);
  return (
    <section
      className="mb-12 max-w-190 rounded-2xl bg-white p-5.5 shadow-line [&_h5]:m-0 [&_h5]:text-[15.5px] [&_h5]:font-semibold [&_small]:text-[12.5px] [&_small]:text-soft"
      aria-labelledby="posted-pay"
    >
      <h2 className="text-[15px] font-semibold" id="posted-pay">
        {fmt(paid.length ? t.title : t.noPay, { search })}
      </h2>
      <p className="mt-1 text-[13.5px] leading-[1.5] text-neutral-600">
        {paid.length ? t.few : words.count(t.silent, data.total)}
      </p>
      {paid.length ? (
        <ul className="mt-3 mb-3.5">
          {paid.map((job) => (
            <li className="border-t border-rule" key={job.id}>
              <a
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-px py-2.25 text-[13.5px] text-neutral-950 max-sm:min-h-11"
                href={jobsHref(job.id)}
              >
                <b className="font-medium in-[a:hover]:underline in-[a:hover]:underline-offset-3">
                  {job.title}
                </b>
                <span className="row-start-2 text-neutral-600">
                  {job.place ? `${job.company}, ${job.place}` : job.company}
                </span>
                <strong className="col-start-2 row-[1/3] self-center font-semibold whitespace-nowrap tabular-nums">
                  {words.pay(job.pay!, true)}
                </strong>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      <a className={btn("light")} href={jobsHref()}>
        {words.count(t.see, data.total)}
      </a>
    </section>
  );
}

const CELL =
  "max-[721px]:nth-[2]:col-start-1 max-[721px]:nth-[2]:row-start-2 max-[721px]:nth-[2]:text-[13px] max-[721px]:nth-[2]:text-soft max-[721px]:nth-[2]:after:content-['_posts_with_pay']";
const ROW =
  "b-u-row grid items-center gap-4 px-6 py-2 tabular-nums max-[721px]:grid-cols-[minmax(0,1fr)_auto] max-[721px]:gap-x-3 max-[721px]:gap-y-0.5 max-[721px]:px-4 max-[721px]:py-2.5";

type PayRow = { name: string; href: string; n: number; pay: ReactNode; converted?: string };

// What each role or country pays, one to a line, each a link to its jobs.
function PayTable({
  columns,
  title,
  tool,
  head,
  rows,
  lock,
  children,
}: {
  columns: string;
  title: string;
  // Beside the title.
  tool: ReactNode;
  head: string[];
  rows: PayRow[];
  // What a free account adds to these rows.
  lock?: ReactNode;
  children?: ReactNode;
}) {
  const { n } = useBoardWords();
  const t = useMessages("boardSalaries");
  return (
    <section className="mt-5 rounded-2xl bg-white pt-2 pb-1.5 shadow-line">
      <div className="flex items-center justify-between gap-4 px-6 pt-4.5 pb-3.5 max-[721px]:flex-col max-[721px]:items-stretch max-[721px]:px-4 max-[721px]:pt-4 max-[721px]:pb-3">
        <h2 className="font-title text-[28px] font-normal tracking-[-0.01em]">{title}</h2>
        {tool}
      </div>
      {lock && rows.length === 0 ? null : (
        <div
          className={`${ROW} ${columns} min-h-9 border-t-rule text-[12.5px] text-soft max-[721px]:hidden [&_b]:font-semibold`}
          aria-hidden
        >
          {head.map((name) => (
            <span className={CELL} key={name}>
              {name}
            </span>
          ))}
          <span className={CELL} />
        </div>
      )}
      <ul>
        {rows.map((row) => (
          <li key={row.name}>
            <a
              className={`${ROW} ${columns} min-h-13 border-t border-rule text-[14.5px] hover:bg-[#f4f6fb]`}
              href={row.href}
            >
              <b className="font-semibold">{row.name}</b>
              <span className={CELL}>{n(row.n)}</span>
              <span
                className={`font-semibold max-[721px]:col-start-2 max-[721px]:row-start-1 max-[721px]:text-right ${CELL}`}
              >
                {row.pay}
              </span>
              {row.converted ? (
                <span
                  className={`text-neutral-600 max-[721px]:col-start-2 max-[721px]:row-start-2 max-[721px]:text-right max-[721px]:text-[13px] ${CELL}`}
                >
                  {row.converted}
                </span>
              ) : null}
              <span
                className={`justify-self-end text-[13.5px] text-pen-600 in-[a.b-u-row:hover]:text-neutral-950 in-[a.b-u-row:hover]:underline in-[a.b-u-row:hover]:underline-offset-3 max-[721px]:hidden ${CELL}`}
              >
                {t.seeJobs}
              </span>
            </a>
          </li>
        ))}
      </ul>
      {lock}
      {children}
    </section>
  );
}

export function SalariesPage({
  initial = null,
}: {
  // What all the jobs pay, already in the page.
  initial?: SalariesResponse | null;
}) {
  const linkTo = useBoardHref();
  const format = useFormat();
  const words = useBoardWords();
  const t = useMessages("boardSalaries");
  const [draft, setDraft] = useState({ q: "", where: "" });
  const [query, setQuery] = useState({ q: "", where: "" });
  const { user, loading: unknown } = useViewer();
  const member = user !== null;
  // Before any effect asks who is looking (use-me.ts), so the first question is one for both.
  useLayoutEffect(() => showsPay(query.q, query.where), [query.q, query.where]);
  const {
    data: answer,
    failed,
    refused,
    refetch,
  } = useSalaries(query.q, query.where, initial, member);
  const waiting =
    !failed && (!answer || answer.q !== query.q.trim() || answer.where !== query.where.trim());
  const slow = useSlow(waiting);
  const data = slow ? undefined : answer?.pay;
  const asked = { q: answer?.q ?? "", where: answer?.where ?? "" };
  // The most common of all the jobs' titles, from the answer the page opens with.
  const { data: all } = useSalaries("", "", initial);
  const popular = all?.q || all?.where ? [] : (all?.pay.roles ?? []).slice(0, POPULAR);
  // The search stands in the address, as on the board: a reload, a shared link and Back keep it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const start = { q: params.get("q") ?? "", where: params.get("where") ?? "" };
    if (!start.q && !start.where) return;
    /* eslint-disable react-hooks/set-state-in-effect -- the address is only known in the browser */
    setDraft(start);
    setQuery(start);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const look = (patch: { q?: string; where?: string }) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    const wanted = { q: next.q.trim(), where: next.where.trim() };
    // The same words again after a failure ask again.
    if (failed && wanted.q === query.q && wanted.where === query.where) void refetch();
    else setQuery(wanted);
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(wanted))
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    window.history.replaceState(window.history.state, "", url);
  };
  const currency = data?.currency ?? "USD";
  const money = (n: number) => words.yearly(n, currency);
  // Null when too few jobs post pay.
  const { median: middle, p25: low, p75: high } = data ?? {};
  const enough = data && middle != null && low != null && high != null;
  const peak = Math.max(1, ...(data?.histogram ?? []).map((b) => b.count));
  const levels = Object.entries(data?.byLevel ?? {}).filter(([, v]) => v && v.n >= ENOUGH) as [
    Seniority,
    { median: number; p25: number; p75: number; n: number },
  ][];
  const levelTop = Math.max(1, ...levels.map(([, v]) => v.p75));
  const [roleFilter, setRoleFilter] = useState("");
  const roles = (data?.roles ?? []).filter((r) =>
    r.title.toLowerCase().includes(roleFilter.trim().toLowerCase()),
  );
  const roleTop = Math.max(1, ...(data?.roles ?? []).map((r) => r.median));
  // How many roles and countries the answer leaves out: a visitor reads what opens them.
  const more = data?.more;
  const every = {
    roles: (data?.roles.length ?? 0) + (more?.roles ?? 0),
    countries: more?.countries,
  };
  const both = more && more.roles > 0 && more.countries > 1 ? fmt(t.lock.both, every) : null;
  const lock = (line: string) => <LockLine line={line} shown={!unknown && !member} />;
  const median =
    asked.q && asked.where
      ? t.median.titlePlace
      : asked.q
        ? t.median.title
        : asked.where
          ? t.median.place
          : t.median.all;

  return (
    <div className="board">
      <SiteNav active="salaries" />
      <main id="main" className={PAGE}>
        <PageHead
          title={t.h1}
          lede={t.lede}
          aside={<Drawing name="salaries" width={430} height={389} />}
        >
          <form
            role="search"
            className={
              'relative z-35 mt-4 grid max-w-190 grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] items-center rounded-full bg-white p-1.75 shadow-[0_0_0_1px_#dedede,0_10px_28px_-18px_rgb(0_0_0/0.28)] max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:rounded-[26px] max-sm:p-1.5 [&_button[type="submit"]]:rounded-full'
            }
            onSubmit={(event) => {
              event.preventDefault();
              look({});
            }}
          >
            <SuggestBox
              field="what"
              id="pay-q"
              label={t.job}
              placeholder={t.jobHint}
              value={draft.q}
              className="max-sm:col-span-full"
              kinds={ROLES}
              withPay
              onType={(q) => setDraft((d) => ({ ...d, q }))}
              onPick={(q) => look({ q })}
            />
            <SuggestBox
              field="where"
              id="pay-where"
              label={t.place}
              placeholder={t.place}
              value={draft.where}
              className="j-where before:absolute before:inset-y-3 before:left-0 before:w-px before:bg-[#d7dce6] max-sm:border-t max-sm:border-[#e0e5ee] max-sm:before:hidden"
              onType={(where) => setDraft((d) => ({ ...d, where }))}
              onPick={(where) => look({ where })}
            />
            <button
              type="submit"
              className="h-12.5 cursor-pointer rounded-[10px] bg-neutral-950 px-7 text-[15px] font-medium text-white hover:bg-neutral-800 max-sm:mt-0.5 max-sm:h-11 max-sm:rounded-xl max-sm:px-5 max-sm:py-0 max-sm:[&_span]:hidden"
            >
              {t.see}
            </button>
          </form>
          {popular.length ? (
            <div className="mt-3.5 flex flex-wrap items-center justify-start gap-x-1 gap-y-1.5 text-[14px] text-soft max-wide:mx-0 max-wide:mb-0 max-wide:px-0 max-wide:pt-1 max-wide:pb-6 max-wide:text-center max-sm:mt-1 max-sm:hidden max-sm:[scrollbar-width:none] max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:pb-0">
              <span className="mr-1.5 max-sm:flex-none">{words.t.search.popular}</span>
              {popular.map(({ title }) => (
                <button
                  className="cursor-pointer rounded-full px-2.75 py-1 text-neutral-600 transition-[color,background-color] duration-150 hover:bg-[#eaecf5] hover:text-neutral-950 hover:shadow-none max-sm:flex-none"
                  key={title}
                  type="button"
                  onClick={() => look({ q: title, where: "" })}
                >
                  {title}
                </button>
              ))}
            </div>
          ) : null}
        </PageHead>

        {failed ? <EmptyState alert>{refused ?? t.failed}</EmptyState> : null}
        {!data && !failed ? <ListWaiting label={words.t.jobs.loading} rows={5} /> : null}
        {data && !enough && !failed ? (
          <PostedPay key={`${asked.q}|${asked.where}`} q={asked.q} where={asked.where} />
        ) : null}

        {enough ? (
          <div className="grid grid-cols-2 gap-5 pt-3 pb-5 max-wide:grid-cols-[1fr]">
            <section className="rounded-2xl bg-white p-5.5 shadow-line">
              <CardHead
                title={fmt(median, { title: asked.q, place: asked.where })}
                note={fmt(t.perYear, { currency })}
              />
              <div className="mt-4.5 font-board text-[52px] leading-none font-medium tracking-[-0.035em] tabular-nums [font-size-adjust:none]">
                {money(middle)}
              </div>
              <p className="mt-1.5 text-[12.5px] text-soft [&_b]:font-semibold [&_b]:text-neutral-950">
                {words.countRich(t.half, data.n, {}, { low: money(low), high: money(high) })}
              </p>
              <div className="mt-5.5 flex h-27.5 items-end gap-1" aria-label={t.chart}>
                {data.histogram.map((b) => {
                  const inside = b.to > low && b.from < high;
                  return (
                    <div
                      key={b.from}
                      className="flex h-full flex-1 items-end"
                      title={words.count(t.bar, b.count, {
                        low: money(b.from),
                        high: money(b.to),
                      })}
                    >
                      <i
                        className="block w-full rounded-t-sm rounded-b-none"
                        style={{
                          height: `${Math.max(3, (b.count / peak) * 100)}%`,
                          background: inside ? "#2f4ec4" : "#c3cff1",
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-1.5 flex justify-between text-[12px] text-soft">
                <span>{money(data.histogram[0]?.from ?? 0)}</span>
                <span>{money(data.histogram.at(-1)?.to ?? 0)}</span>
              </div>
            </section>

            <section className={CARD}>
              <CardHead title={t.byLevel} note={t.byLevelNote} />
              <PayBars
                start={1}
                rows={levels.map(([level, v]) => ({
                  key: level,
                  label: words.level(level),
                  from: (v.p25 / levelTop) * 100,
                  size: ((v.p75 - v.p25) / levelTop) * 100,
                  value: money(v.median),
                }))}
              />
            </section>
          </div>
        ) : null}

        {enough ? (
          <>
            <PayTable
              columns="grid-cols-[minmax(0,1.6fr)_120px_minmax(0,1fr)_90px]"
              title={t.byRole}
              lock={more?.roles ? lock(both ?? fmt(t.lock.roles, every)) : null}
              tool={
                more && !member ? null : (
                  <label className="flex h-11 w-70 items-center gap-2.5 rounded-full px-4.5 text-soft shadow-[inset_0_0_0_1px_var(--color-neutral-200)] transition-[box-shadow] duration-150 max-[721px]:w-full">
                    <svg width="16" height="16" viewBox="0 0 19 19" aria-hidden>
                      <circle
                        cx="8"
                        cy="8"
                        r="6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                      />
                      <path
                        d="M12.5 12.5L17 17"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />
                    </svg>
                    <input
                      className="w-full text-[15px] text-neutral-950 outline-none placeholder:text-[#6b6b6b]"
                      name="role"
                      autoComplete="off"
                      value={roleFilter}
                      onChange={(e) => setRoleFilter(e.target.value)}
                      placeholder={t.filterRoles}
                      aria-label={t.filterRoles}
                    />
                  </label>
                )
              }
              head={[t.role, t.posts, t.medianYear]}
              rows={roles.map((r) => ({
                name: r.title,
                href: linkTo(BOARD_PATHS.jobs, { q: r.title.toLowerCase() }),
                n: r.n,
                pay: (
                  <>
                    {money(r.median)}
                    <i
                      className="mt-1.5 block h-0.75 max-w-45 overflow-hidden rounded-[3px] bg-pen-50 max-[721px]:hidden"
                      aria-hidden
                    >
                      <i
                        className="block h-full rounded-[3px] bg-pen-500"
                        style={{ width: `${(r.median / roleTop) * 100}%` }}
                      />
                    </i>
                  </>
                ),
              }))}
            >
              {roles.length === 0 ? (
                <p className="mt-2.5 text-[13.5px] leading-[1.5] text-neutral-600">
                  {fmt(t.noRole, { words: roleFilter })}
                </p>
              ) : null}
            </PayTable>

            <PayTable
              columns="grid-cols-[minmax(0,1.4fr)_120px_minmax(0,1fr)_minmax(0,0.8fr)_90px]"
              title={t.byCountry}
              lock={more?.countries ? lock(both ?? t.lock.countries) : null}
              tool={
                more ? null : (
                  <small className="text-[13px] text-soft">
                    {fmt(t.byCountryNote, { currency })}
                  </small>
                )
              }
              head={[t.country, t.posts, t.localMedian, fmt(t.inCurrency, { currency })]}
              rows={data.byCountry.map((c) => ({
                name: words.country(c.country),
                href: linkTo(BOARD_PATHS.jobs, {
                  ...(asked.q ? { q: asked.q.toLowerCase() } : {}),
                  where: countryName(c.country),
                }),
                n: c.n,
                pay:
                  c.localMedian && c.currency
                    ? words.yearly(c.localMedian, c.currency)
                    : money(c.median),
                converted: money(c.median),
              }))}
            />

            <section className="mt-7 mb-24 max-w-190">
              <h2 className="mb-2 text-[15.5px] font-semibold">{t.how.title}</h2>
              <p className="text-[14.5px] leading-[1.6] text-neutral-600">
                {[
                  fmt(t.how.text, { least: ENOUGH }),
                  data.excluded ? words.count(t.how.left, data.excluded) : "",
                  data.ratesAsOf
                    ? fmt(t.how.rates, {
                        currency,
                        month: format.date(new Date(data.ratesAsOf), {
                          month: "long",
                          year: "numeric",
                          timeZone: "UTC",
                        }),
                      })
                    : fmt(t.how.ratesPlain, { currency }),
                  t.how.end,
                ]
                  .filter(Boolean)
                  .join(" ")}
              </p>
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
