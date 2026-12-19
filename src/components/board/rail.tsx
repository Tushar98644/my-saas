"use client";

import type { ReactNode } from "react";
import { PRO_FROM_USD } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import type { Seniority } from "@/lib/job-feed/types";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { Logo } from "./logo";
import { openProSheet } from "./pro-sheet";
import type { BoardResponse } from "./types";
import { useViewer } from "./use-viewer";
import { useBoardWords } from "./words";

const PAY_LEAST = 10;

// Light to dark ink, junior to lead: the deeper the blue, the more senior.
const TONES = ["#9aafe6", "#6f8bdc", "#4d6bd6", "#2f4ec4", "#243ea0"];

export function Rail({
  data,
  note,
  companyHref,
  companiesHref,
  hiring = true,
  more,
  one = false,
}: {
  data: BoardResponse | null;
  // Otto's word to the reader, above the rest (the Jobs page only).
  note?: ReactNode;
  companyHref: (slug: string) => string;
  companiesHref?: string;
  // A city's page lists every company beside its jobs already.
  hiring?: boolean;
  // A last card of the page's own, before the one about Pro.
  more?: ReactNode;
  // The list beside it holds a single job.
  one?: boolean;
}) {
  const viewer = useViewer();
  const words = useBoardWords();
  const t = words.t.rail;
  // A level with only a few jobs posting pay says little about it, so it is left out.
  const pay = (
    Object.entries(data?.payByLevel ?? {}) as [
      Seniority,
      { median: number; currency: string; n: number },
    ][]
  ).filter(([, v]) => v.n >= PAY_LEAST);
  const top = pay.reduce((m, [, v]) => Math.max(m, v.median), 0) || 1;
  const posted = pay.reduce((sum, [, v]) => sum + v.n, 0);
  const low = pay.reduce((m, [, v]) => Math.min(m, v.median), Infinity);
  const high = pay.reduce((m, [, v]) => Math.max(m, v.median), 0);
  const currency = pay[0]?.[1].currency ?? "USD";
  const money = (n: number, cur = currency) =>
    words.pay({ min: n, max: n, currency: cur, period: "year" });

  return (
    <div id="board-rail" className={s.rail}>
      {note}
      {pay.length ? (
        <div className={cn(s.card, s.side)}>
          <div className={s.payHead}>
            <h5>{t.title}</h5>
            <small>{t.note}</small>
          </div>
          <div className={s.payRange}>
            {low === high ? money(low) : fmt(t.range, { low: money(low), high: money(high) })}
          </div>
          <div className={s.payNote}>{words.count(t.from, posted, { currency })}</div>
          <div className={s.ladder}>
            {pay.map(([level, v], i) => (
              <div key={level} className={s.rung}>
                <span title={words.count(t.level, v.n, { level: words.level(level) })}>
                  {t.short[level]}
                </span>
                <span className={s.rungBar}>
                  <i
                    style={{
                      width: `${Math.round((v.median / top) * 100)}%`,
                      background: TONES[Math.min(i, TONES.length - 1)],
                    }}
                  />
                </span>
                <b>{money(v.median, v.currency)}</b>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {hiring && data?.topCompanies?.length ? (
        <div className={cn(s.card, s.side)}>
          <div className={s.payHead}>
            <h5>{t.hiring}</h5>
          </div>
          <ol className={s.hireList}>
            {data.topCompanies.slice(0, 5).map((c) => (
              <li key={c.name}>
                <a className={s.hireRow} href={c.slug ? companyHref(c.slug) : undefined}>
                  <Logo company={c.name} src={c.logo} />
                  <span className={s.hireName}>
                    <span>{c.name}</span>
                    <small>{words.count(t.open, c.count)}</small>
                  </span>
                  <svg className={s.hireGo} width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                    <path
                      d="M6 3.5 10.5 8 6 12.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              </li>
            ))}
          </ol>
          {companiesHref ? (
            <a className={cn(s.btn, s.line, s.small, s.wideBtn, s.hireAll)} href={companiesHref}>
              {t.companies}
            </a>
          ) : null}
        </div>
      ) : null}
      {more}
      {viewer.pro ? null : (
        <div className={cn(s.card, s.side, s.pro)}>
          <h5>{one ? t.applyOne : t.applyAny}</h5>
          <p>{t.pro}</p>
          <button type="button" className={s.btn} onClick={() => openProSheet()}>
            {fmt(t.seePro, { price: `$${PRO_FROM_USD}` })}
          </button>
        </div>
      )}
    </div>
  );
}
