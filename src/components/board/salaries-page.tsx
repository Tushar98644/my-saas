"use client";

import { useEffect, useState } from "react";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Seniority } from "@/lib/job-feed/types";
import { cn } from "@/lib/utils";
import { askBoard } from "./ask";
import s from "./board.module.css";
import { Drawing } from "./drawing";
import g from "./pages.module.css";
import f from "./fixes.module.css";
import e from "./jobs.module.css";
import { BOARD_PATHS, useBoardHref } from "./links";
import { SuggestBox } from "./search-bar";
import { SiteNav } from "./site-nav";
import type { SalariesResponse } from "./types";
import { useBoard } from "./use-board";
import { useSuggest } from "./use-suggest";
import { ListWaiting, useSlow } from "./waiting";
import { type BoardWords, useBoardWords } from "./words";

const POPULAR = 6;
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
const TONES = ["#9aafe6", "#6f8bdc", "#4d6bd6", "#2f4ec4", "#243ea0"];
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

function useSalaries(fixture: boolean, q: string, where: string) {
  // With the words it was asked with: the last answer stays under its own name while the next one loads.
  const [data, setData] = useState<{ q: string; where: string; pay: SalariesResponse } | null>(
    null,
  );
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        setFailed(false);
        if (fixture && process.env.NODE_ENV !== "production") {
          const { devSalaries } = await import("./dev-fixture");
          setData({ q, where, pay: devSalaries(q) });
          return;
        }
        const params = new URLSearchParams({
          ...(q ? { q: q.toLowerCase() } : {}),
          ...(where ? { where: where.toLowerCase() } : {}),
        }).toString();
        const pay = await askBoard<SalariesResponse>("salaries", params, controller.signal);
        if (!controller.signal.aborted) setData({ q, where, pay });
      } catch (error) {
        if ((error as Error).name !== "AbortError") setFailed(true);
      }
    })();
    return () => controller.abort();
  }, [fixture, q, where]);
  return { data, failed };
}

// Too few posts for a median: the ranges those posts state, as they are, and the way to the jobs themselves.
function PostedPay({ q, where, fixture }: { q: string; where: string; fixture: boolean }) {
  const linkTo = useBoardHref();
  const words = useBoardWords();
  const t = useMessages("boardSalaries").posted;
  const [start] = useState({ q, where, sort: "pay" as const });
  const { state } = useBoard(null, fixture, start, { correct: true });
  const { data, applied } = state;
  if (state.failed) return <p className={s.empty}>{t.failed}</p>;
  if (!data || state.loading) return null;
  const jobsHref = (job?: string) =>
    linkTo(BOARD_PATHS.jobs, fixture, {
      ...(applied.q ? { q: applied.q } : {}),
      ...(where ? { where } : {}),
      ...(job ? { job } : {}),
    });
  const search = searchName(words.t.jobs, applied.q, where);
  if (data.total === 0) return <p className={s.empty}>{fmt(t.none, { search })}</p>;
  const paid = data.jobs.filter((job) => job.pay).slice(0, POSTED);
  return (
    <section className={cn(s.card, s.side, f.posted)} aria-labelledby="posted-pay">
      <h2 id="posted-pay">{fmt(paid.length ? t.title : t.noPay, { search })}</h2>
      <p>{paid.length ? t.few : words.count(t.silent, data.total)}</p>
      {paid.length ? (
        <ul>
          {paid.map((job) => (
            <li key={job.id}>
              <a href={jobsHref(job.id)}>
                <b>{job.title}</b>
                <span>{job.place ? `${job.company}, ${job.place}` : job.company}</span>
                <strong>{words.pay(job.pay!, true)}</strong>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      <a className={cn(s.btn, s.line, s.small)} href={jobsHref()}>
        {words.count(t.see, data.total)}
      </a>
    </section>
  );
}

export function SalariesPage({ fixture = false }: { fixture?: boolean }) {
  const linkTo = useBoardHref();
  const format = useFormat();
  const words = useBoardWords();
  const { n: number } = words;
  const t = useMessages("boardSalaries");
  const [draft, setDraft] = useState({ q: "", where: "" });
  const [query, setQuery] = useState({ q: "", where: "" });
  const { data: answer, failed } = useSalaries(fixture, query.q, query.where);
  const waiting =
    !failed && (!answer || answer.q !== query.q.trim() || answer.where !== query.where.trim());
  const slow = useSlow(waiting);
  const data = slow ? undefined : answer?.pay;
  const asked = { q: answer?.q ?? "", where: answer?.where ?? "" };
  // Only titles the page has an answer for.
  const popular = useSuggest("what", "", true, fixture)
    .filter((item) => item.kind === "role" && item.pay)
    .slice(0, POPULAR);
  const look = (patch: { q?: string; where?: string }) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    setQuery({ q: next.q.trim(), where: next.where.trim() });
  };
  const money = (n: number) =>
    words.pay({ min: n, max: n, currency: data?.currency ?? "USD", period: "year" });
  const enough = data && data.n >= ENOUGH;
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
  const median =
    asked.q && asked.where
      ? t.median.titlePlace
      : asked.q
        ? t.median.title
        : asked.where
          ? t.median.place
          : t.median.all;

  return (
    <div className={s.root}>
      <SiteNav active="salaries" fixture={fixture} />
      <main id="main" className={cn(s.wrap, f.touch)}>
        <header className={cn(g.head, g.headArt)}>
          <div>
            <h1>{t.h1}</h1>
            <p>{t.lede}</p>

            <form
              role="search"
              className={cn(e.search, f.paySearch, g.paySearch)}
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
                className={e.what}
                fixture={fixture}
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
                className={e.where}
                fixture={fixture}
                onType={(where) => setDraft((d) => ({ ...d, where }))}
                onPick={(where) => look({ where })}
              />
              <button type="submit" className={e.go}>
                {t.see}
              </button>
            </form>
            {popular.length ? (
              <div className={cn(s.quick, s.quickLeft, f.popular)}>
                <span>{words.t.search.popular}</span>
                {popular.slice(0, 4).map(({ value }) => (
                  <button key={value} type="button" onClick={() => look({ q: value, where: "" })}>
                    {value}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <Drawing name="salaries" width={920} height={833} />
        </header>

        {failed ? <p className={s.empty}>{t.failed}</p> : null}
        {!data && !failed ? <ListWaiting label={words.t.jobs.loading} rows={5} /> : null}
        {data && !enough && !failed ? (
          <PostedPay
            key={`${asked.q}|${asked.where}`}
            q={asked.q}
            where={asked.where}
            fixture={fixture}
          />
        ) : null}

        {enough ? (
          <div className={cn(s.salGrid, g.pay)}>
            <section className={cn(s.card, s.side, s.salMain)}>
              <div className={s.payHead}>
                <h5>{fmt(median, { title: asked.q, place: asked.where })}</h5>
                <small>{fmt(t.perYear, { currency: data.currency })}</small>
              </div>
              <div className={s.salBig}>{money(data.median)}</div>
              <p className={s.payNote}>
                {words.countRich(
                  t.half,
                  data.n,
                  {},
                  { low: money(data.p25), high: money(data.p75) },
                )}
              </p>
              <div className={s.hist} aria-label={t.chart}>
                {data.histogram.map((b) => {
                  const middle = b.to > data.p25 && b.from < data.p75;
                  return (
                    <div
                      key={b.from}
                      className={s.histCol}
                      title={words.count(t.bar, b.count, {
                        low: money(b.from),
                        high: money(b.to),
                      })}
                    >
                      <i
                        style={{
                          height: `${Math.max(3, (b.count / peak) * 100)}%`,
                          background: middle ? "#2f4ec4" : "#c3cff1",
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className={s.sparkAxis}>
                <span>{money(data.histogram[0]?.from ?? 0)}</span>
                <span>{money(data.histogram.at(-1)?.to ?? 0)}</span>
              </div>
            </section>

            <section className={cn(s.card, s.side)}>
              <div className={s.payHead}>
                <h5>{t.byLevel}</h5>
                <small>{t.byLevelNote}</small>
              </div>
              <div className={s.ladder}>
                {levels.map(([level, v], i) => (
                  <div key={level} className={s.rung}>
                    <span>{words.level(level)}</span>
                    <span className={s.rungBar} style={{ position: "relative" }}>
                      <i
                        style={{
                          position: "absolute",
                          left: `${(v.p25 / levelTop) * 100}%`,
                          width: `${((v.p75 - v.p25) / levelTop) * 100}%`,
                          background: TONES[Math.min(i + 1, TONES.length - 1)],
                        }}
                      />
                    </span>
                    <b>{money(v.median)}</b>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {enough ? (
          <>
            <section className={cn(s.card, s.uTable)}>
              <div className={s.uTableHead}>
                <h2>{t.byRole}</h2>
                <label className={cn(s.find, s.uFind)}>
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
                    name="role"
                    autoComplete="off"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    placeholder={t.filterRoles}
                    aria-label={t.filterRoles}
                  />
                </label>
              </div>
              <div className={cn(s.uRow, s.uRowHead)} aria-hidden>
                <span>{t.role}</span>
                <span>{t.posts}</span>
                <span>{t.medianYear}</span>
                <span />
              </div>
              <ul className={s.uRows}>
                {roles.map((r) => (
                  <li key={r.title}>
                    <a
                      className={s.uRow}
                      href={linkTo(BOARD_PATHS.jobs, fixture, { q: r.title.toLowerCase() })}
                    >
                      <b>{r.title}</b>
                      <span>{number(r.n)}</span>
                      <span className={s.uMoney}>
                        {money(r.median)}
                        <i className={s.share} aria-hidden>
                          <i style={{ width: `${(r.median / roleTop) * 100}%` }} />
                        </i>
                      </span>
                      <span className={s.uGo}>{t.seeJobs}</span>
                    </a>
                  </li>
                ))}
              </ul>
              {roles.length === 0 ? (
                <p className={s.uMuted}>{fmt(t.noRole, { words: roleFilter })}</p>
              ) : null}
            </section>

            <section className={cn(s.card, s.uTable)}>
              <div className={s.uTableHead}>
                <h2>{t.byCountry}</h2>
                <small>{fmt(t.byCountryNote, { currency: data.currency })}</small>
              </div>
              <div className={cn(s.uRow, s.uRowCountry, s.uRowHead)} aria-hidden>
                <span>{t.country}</span>
                <span>{t.posts}</span>
                <span>{t.localMedian}</span>
                <span>{fmt(t.inCurrency, { currency: data.currency })}</span>
                <span />
              </div>
              <ul className={s.uRows}>
                {data.byCountry.map((c) => (
                  <li key={c.country}>
                    <a
                      className={cn(s.uRow, s.uRowCountry)}
                      href={linkTo(BOARD_PATHS.jobs, fixture, {
                        ...(asked.q ? { q: asked.q.toLowerCase() } : {}),
                        where: countryName(c.country),
                      })}
                    >
                      <b>{words.country(c.country)}</b>
                      <span>{number(c.n)}</span>
                      <span className={s.uMoney}>
                        {c.localMedian && c.currency
                          ? words.pay({
                              min: c.localMedian,
                              max: c.localMedian,
                              currency: c.currency,
                              period: "year",
                            })
                          : money(c.median)}
                      </span>
                      <span className={s.uSoft}>{money(c.median)}</span>
                      <span className={s.uGo}>{t.seeJobs}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section className={s.uHow}>
              <h2>{t.how.title}</h2>
              <p>
                {[
                  fmt(t.how.text, { least: ENOUGH }),
                  data.excluded ? words.count(t.how.left, data.excluded) : "",
                  data.ratesAsOf
                    ? fmt(t.how.rates, {
                        currency: data.currency,
                        month: format.date(new Date(data.ratesAsOf), {
                          month: "long",
                          year: "numeric",
                          timeZone: "UTC",
                        }),
                      })
                    : fmt(t.how.ratesPlain, { currency: data.currency }),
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
