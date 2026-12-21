"use client";

import type { ReactNode } from "react";
import { PRO_FROM_USD } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import type { Seniority } from "@/features/jobs/lib/feed/types";
import { Logo } from "./logo";
import { openProSheet } from "./pro-sheet";
import type { BoardResponse } from "./types";
import { useViewer } from "./use-viewer";
import { useBoardWords } from "./words";
import { btn, CARD, CardHead, PayBars } from "./ui";

const PAY_LEAST = 10;

// Light to dark ink, junior to lead: the deeper the blue, the more senior.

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
  const currency = pay[0]?.[1].currency ?? "USD";
  const money = (n: number, cur = currency) =>
    words.pay({ min: n, max: n, currency: cur, period: "year" });

  return (
    <div id="board-rail" className="flex flex-col gap-4 max-wide:hidden">
      {note}
      {pay.length ? (
        <div className={CARD}>
          <CardHead small title={t.title} note={t.note} />
          <PayBars
            small
            rows={pay.map(([level, v]) => ({
              key: level,
              label: t.short[level],
              title: words.count(t.level, v.n, { level: words.level(level) }),
              size: Math.round((v.median / top) * 100),
              value: money(v.median, v.currency),
            }))}
          />
          <p className="mt-4 border-t border-rule pt-3 text-[12px] leading-[1.45] text-soft [&_b]:font-semibold [&_b]:text-neutral-950">
            {words.count(t.from, posted, { currency })}
          </p>
        </div>
      ) : null}
      {hiring && data?.topCompanies?.length ? (
        <div className={CARD}>
          <CardHead small title={t.hiring} />
          <ol className="b-hire-list -mx-2 mt-3.5 [&_li+li]:border-t [&_li+li]:border-rule">
            {data.topCompanies.slice(0, 5).map((c) => (
              <li key={c.name}>
                <a
                  className="b-hire-row flex grid-cols-[28px_1fr_auto] items-center gap-3 rounded-[10px] px-2 py-2.5 text-[14.5px] transition-[background-color] duration-150 hover:bg-pen-50 [&_b]:font-semibold [&_b]:tabular-nums"
                  href={c.slug ? companyHref(c.slug) : undefined}
                >
                  <Logo company={c.name} src={c.logo} />
                  <span className="flex min-w-0 flex-1 flex-col gap-px">
                    <span className="truncate text-[14.5px] font-medium text-neutral-950">
                      {c.name}
                    </span>
                    <small className="text-[12.5px] text-soft tabular-nums">
                      {words.count(t.open, c.count)}
                    </small>
                  </span>
                  <svg
                    className="flex-none text-[var(--slate-3,#b4bac6)] transition-[color,transform] duration-150 in-[.b-hire-row:hover]:[transform:translateX(2px)] in-[.b-hire-row:hover]:text-neutral-950"
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    aria-hidden
                  >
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
            <a className={btn("light", "md", "mt-3.5 w-full")} href={companiesHref}>
              {t.companies}
            </a>
          ) : null}
        </div>
      ) : null}
      {more}
      {viewer.pro ? null : (
        <div className="rounded-2xl bg-neutral-950 p-5.5 text-white">
          <h5 className="font-title text-[26px] leading-[1.05] font-normal">
            {one ? t.applyOne : t.applyAny}
          </h5>
          <p className="mt-1.5 mb-3 text-[13.5px] text-[#a3a3a3]">{t.pro}</p>
          <button
            type="button"
            className={btn("light", "sm", "w-full shadow-none hover:shadow-none")}
            onClick={() => openProSheet()}
          >
            {fmt(t.seePro, { price: `$${PRO_FROM_USD}` })}
          </button>
        </div>
      )}
    </div>
  );
}
