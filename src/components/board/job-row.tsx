"use client";

import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { useViewer } from "./use-viewer";
import { titleText } from "./format";
import { Logo } from "./logo";
import type { BoardJob } from "./types";
import { useBoardWords } from "./words";

export function LockIcon() {
  return (
    <svg width="11" height="12" viewBox="0 0 11 12" aria-hidden>
      <rect
        x="1"
        y="5"
        width="9"
        height="6.5"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path d="M3 5V3.6a2.5 2.5 0 0 1 5 0V5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function FitRing({ fit, size = 18 }: { fit: number; size?: number }) {
  const r = size / 2 - 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }} aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f8" strokeWidth="2.6" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#2f4ec4"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeDasharray={`${(c * fit) / 100} ${c}`}
        style={{ transition: "stroke-dasharray 1s ease-out" }}
      />
    </svg>
  );
}

// Fit on a row only when it helps: 50% and up. Lower scores stay off the list; the panel says why.
export const FIT_SHOWN = 50;
export const fitLevel = (fit: number) => (fit >= 75 ? "strong" : fit >= FIT_SHOWN ? "good" : "low");

export function FitBadge({ fit }: { fit: number }) {
  const { t } = useBoardWords();
  return (
    <span className={cn(s.fit, fit >= 75 && s.fitStrong)} title={fmt(t.fit.title, { fit })}>
      {t.fit[fitLevel(fit)]} <b>{fit}%</b>
    </span>
  );
}

export function JobRow({
  job,
  fit,
  selected,
  seen = false,
  compact,
  onOpen,
  companyHref,
  own = false,
}: {
  job: BoardJob;
  fit: number | null;
  selected: boolean;
  seen?: boolean;
  compact: boolean;
  onOpen: () => void;
  companyHref?: string;
  // On the company's own page its name and logo aren't repeated on every row.
  own?: boolean;
}) {
  const words = useBoardWords();
  const { t, ago } = words;
  const viewer = useViewer();
  const isSaved = viewer.saved.has(job.id);
  const showFit = fit !== null && fit >= FIT_SHOWN;
  const chips = [
    job.workplace ? words.workplace(job.workplace) : null,
    !compact && job.level ? words.level(job.level) : null,
    !compact && job.type && job.type !== "full_time" ? words.type(job.type) : null,
    !compact && job.visa ? t.jobs.visa : null,
  ].filter((chip) => chip !== null);
  const history =
    !compact && job.history && (job.history.posts >= 2 || !job.isNew)
      ? words.history(job.history)
      : null;
  // "Remote" said by the place already isn't said twice.
  const wide = /^remote\b/i.test(job.place)
    ? chips.filter((chip) => chip !== words.workplace("remote"))
    : chips;
  const pay = job.pay ? words.pay(job.pay) : null;
  const payNote = job.pay?.ote ? t.pay.oteShort : undefined;
  return (
    <article
      data-flip={job.id}
      data-job={job.id}
      className={cn(s.row, own && s.rowOwn, selected && s.sel, seen && s.seen)}
    >
      {own ? null : <Logo company={job.company} src={job.logo} />}
      <div className={s.rowMain}>
        <h3 className={s.jt}>
          <button type="button" aria-current={selected || undefined} onClick={onOpen}>
            {titleText(job.title)}
          </button>
        </h3>
        <div className={s.js}>
          {own ? null : companyHref ? (
            <a className={s.coLink} href={companyHref}>
              {job.company}
            </a>
          ) : (
            <b>{job.company}</b>
          )}
          <span className={s.where}>
            {job.place}
            {job.places ? (
              <span className={s.plus}> {words.count(t.jobs.places, job.places)}</span>
            ) : null}
          </span>
          {/* Wide lists: one line of facts, with the pay in its own column on the right. */}
          {wide.length || history ? (
            <span className={s.wideFacts}>{[...wide, history].filter(Boolean).join(", ")}</span>
          ) : null}
        </div>
        <div className={s.tags}>
          {pay ? (
            <span className={s.payT} title={payNote}>
              {pay}
            </span>
          ) : null}
          {chips.length ? <span className={s.plain}>{chips.join(", ")}</span> : null}
          {/* Phones: the age sits on this line; wider screens show it on the right. */}
          <span className={cn(s.ageIn, job.isNew && s.fresh)}>{ago(job.postedAt)}</span>
          {history ? <span className={s.meta}>{history}</span> : null}
        </div>
      </div>
      <div className={cn(s.jx, !showFit && !viewer.pro && s.jxAge)}>
        {showFit ? <FitBadge fit={fit} /> : null}
        <span className={s.payAge}>
          {pay ? <b title={payNote}>{pay}</b> : null}
          <span className={cn(s.age, job.isNew && s.fresh)}>{ago(job.postedAt)}</span>
        </span>
        {viewer.pro ? (
          <button
            type="button"
            className={cn(s.rowSave, isSaved && s.isSaved)}
            aria-pressed={isSaved}
            aria-label={fmt(isSaved ? t.jobs.unsave : t.jobs.save, {
              title: job.title,
              company: job.company,
            })}
            onClick={() => void viewer.toggleSave(job.id)}
          >
            <BookmarkIcon />
          </button>
        ) : null}
      </div>
    </article>
  );
}

export function BookmarkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <path
        d="M3.5 1.75h7v10.5L7 9.8l-3.5 2.45z"
        fill="currentColor"
        fillOpacity="var(--fill, 0)"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
