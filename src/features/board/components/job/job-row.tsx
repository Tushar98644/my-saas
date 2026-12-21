"use client";

import { memo } from "react";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { BookmarkIcon } from "../icons";
import { useSavedJob } from "./use-saved";
import { useViewer } from "../use-viewer";
import { titleText } from "../format";
import { Logo } from "../logo";
import type { BoardJob } from "../types";
import { useBoardWords } from "../words";

// The open job's second button.
export const PILL =
  "inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-[13.5px] font-medium text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:shadow-[inset_0_0_0_1px_var(--color-pen-300)] max-sm:in-[.b-job-sheet]:h-11.5";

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
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.25 rounded-full bg-white px-2.25 text-[12.5px] font-medium whitespace-nowrap text-pen-700 tabular-nums shadow-[inset_0_0_0_1px_var(--color-pen-200)] max-sm:in-[.b-job-sheet_.b-p-acts]:hidden",
        fit >= 75 && "bg-pen-600 text-white shadow-none",
      )}
      title={fmt(t.fit.title, { fit })}
    >
      {t.fit[fitLevel(fit)]} <b className="font-bold">{fit}%</b>
    </span>
  );
}

// A job's bookmark, for Pro alone: only they have saved jobs to ask for. `full` is the open job's button, with its word.
export function SaveButton({ job, full = false }: { job: BoardJob; full?: boolean }) {
  const { t } = useBoardWords();
  const { saved, toggle } = useSavedJob(job.id);
  const names = { title: job.title, company: job.company };
  return (
    <button
      type="button"
      className={
        full
          ? cn(
              PILL,
              saved &&
                "bg-pen-50 text-pen-700 shadow-[inset_0_0_0_1px_var(--color-pen-200)] [--fill:1] hover:shadow-[inset_0_0_0_1px_var(--color-pen-200)]",
            )
          : cn(
              "grid size-8 cursor-pointer place-items-center rounded-lg text-soft hover:bg-pen-50 hover:text-neutral-950 in-[.b-board.b-open]:ml-auto max-sm:-my-2.5 max-sm:ml-auto max-sm:size-11",
              saved && "text-pen-700 [--fill:1] hover:text-pen-700",
            )
      }
      aria-pressed={saved}
      aria-label={full ? undefined : fmt(saved ? t.jobs.unsave : t.jobs.save, names)}
      onClick={toggle}
    >
      <BookmarkIcon />
      {full ? (saved ? t.panel.saved : t.panel.save) : null}
    </button>
  );
}

// Kept as it is while the board around it changes (typing in the search box): give it an onOpen that stays the same.
export const JobRow = memo(function JobRow({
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
  onOpen: (id: string) => void;
  companyHref?: string;
  // On the company's own page its name and logo aren't repeated on every row.
  own?: boolean;
}) {
  const words = useBoardWords();
  const { t, ago } = words;
  const { pro } = useViewer();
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
      className={cn(
        "b-row relative grid grid-cols-[40px_minmax(0,1fr)_auto] items-start gap-3.5 border-b border-rule bg-white px-5 py-3.75 transition-[background-color] duration-150 hover:bg-[#f7f8fc] in-[.b-board.b-open]:grid-cols-[40px_minmax(0,1fr)] max-sm:grid-cols-[36px_minmax(0,1fr)] max-sm:gap-3 max-sm:px-(--edge) sm:in-[.b-board:not(.b-open)]:py-4.25 [&:has(.b-jt_button:focus-visible)]:shadow-[inset_0_0_0_2px_var(--color-pen-500)] [@media(hover:none)]:hover:bg-transparent",
        own &&
          "b-row-own grid-cols-[minmax(0,1fr)_auto] in-[.b-board.b-open]:grid-cols-[minmax(0,1fr)_auto] max-sm:grid-cols-1",
        selected &&
          "b-sel bg-pen-50 before:absolute before:inset-y-0 before:left-0 before:hidden before:w-0.75 before:rounded-none before:bg-pen-600 hover:bg-pen-50",
        seen && "b-seen",
      )}
    >
      {own ? null : <Logo company={job.company} src={job.logo} />}
      <div className="min-w-0">
        <h3 className="b-jt line-clamp-2 text-[15.5px] leading-[1.3] font-semibold tracking-[-0.01em] max-sm:text-[15.5px] sm:in-[.b-board:not(.b-co-board)]:text-[14.5px]">
          <button
            className="cursor-pointer text-left after:absolute after:inset-0 focus-visible:outline-none in-[.b-row:hover]:underline in-[.b-row:hover]:decoration-[#c9c9c9] in-[.b-row:hover]:underline-offset-3 in-[.b-seen]:text-[#616161] [.b-seen.b-sel_&]:text-neutral-950 [@media(hover:none)]:in-[.b-row:hover]:no-underline"
            type="button"
            aria-current={selected || undefined}
            onClick={() => onOpen(job.id)}
          >
            {titleText(job.title)}
          </button>
        </h3>
        <div className="mt-0.5 flex items-baseline gap-3 truncate text-[13.5px] text-neutral-600 max-sm:line-clamp-2 max-sm:block max-sm:whitespace-normal sm:in-[.b-board:not(.b-co-board)]:text-[12.5px] max-sm:[&>*+*]:ml-2">
          {own ? null : companyHref ? (
            <a
              className="relative z-1 max-w-[46%] flex-none overflow-hidden font-medium text-ellipsis text-neutral-950 underline decoration-transparent underline-offset-3 transition-[text-decoration-color] duration-150 hover:decoration-current max-sm:max-w-none"
              href={companyHref}
            >
              {job.company}
            </a>
          ) : (
            <b className="max-w-[46%] flex-none overflow-hidden font-medium text-ellipsis text-neutral-950 max-sm:max-w-none">
              {job.company}
            </b>
          )}
          <span className="min-w-0 flex-[0_1_auto] overflow-hidden text-ellipsis max-sm:[grid-area:where]">
            {job.place}
            {job.places ? (
              <span className="text-[#616161]"> {words.count(t.jobs.places, job.places)}</span>
            ) : null}
          </span>
          {/* Wide lists: one line of facts, with the pay in its own column on the right. */}
          {wide.length || history ? (
            <span className="flex-none text-[#616161] in-[.b-board.b-open]:hidden in-[.b-city-board]:hidden max-sm:hidden">
              {[...wide, history].filter(Boolean).join(", ")}
            </span>
          ) : null}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-neutral-600 max-sm:mt-1 max-sm:gap-x-3 max-sm:gap-y-1 max-sm:text-[13px] max-sm:leading-5 sm:in-[.b-board:not(.b-co-board)]:text-[12.5px] sm:in-[.b-board:not(.b-open)]:hidden">
          {pay ? (
            <span
              className="inline-flex h-auto flex-none items-center rounded-md text-[13.5px] font-semibold whitespace-nowrap text-neutral-950 tabular-nums max-sm:h-auto max-sm:rounded-none max-sm:bg-transparent max-sm:p-0 max-sm:text-[13px] max-sm:font-semibold sm:in-[.b-board:not(.b-co-board)]:text-[12.5px] sm:in-[.b-city-board]:hidden"
              title={payNote}
            >
              {pay}
            </span>
          ) : null}
          {chips.length ? (
            <span className="flex-none text-[13.5px] whitespace-nowrap text-[#5a5a5a] sm:in-[.b-board:not(.b-co-board)]:text-[12.5px]">
              {chips.join(", ")}
            </span>
          ) : null}
          {/* Phones: the age sits on this line; wider screens show it on the right. */}
          <span
            className={cn(
              "hidden flex-none whitespace-nowrap max-sm:inline max-sm:text-[#616161] wide:in-[.b-board.b-open]:inline wide:in-[.b-board.b-open]:text-[13px] sm:[.b-board:not(.b-co-board)_&]:text-[12px]",
              job.isNew && "font-medium text-pen-600 max-sm:text-pen-600",
            )}
          >
            {ago(job.postedAt)}
          </span>
          {history ? (
            <span className="flex-none text-[12.5px] whitespace-nowrap text-[#616161] sm:in-[.b-board:not(.b-co-board)]:text-[12.5px]">
              {history}
            </span>
          ) : null}
        </div>
      </div>
      <div
        className={cn(
          "pointer-events-none relative z-1 flex min-h-10 flex-row items-center gap-2.5 text-right in-[.b-board.b-open]:col-start-2 in-[.b-board.b-open]:-mt-0.5 in-[.b-board.b-open]:min-h-0 in-[.b-board.b-open]:justify-start in-[.b-board.b-open]:gap-2 in-[.b-board.b-open]:in-[.b-row.b-row-own]:col-start-1 max-sm:col-start-2 max-sm:-mt-0.5 max-sm:min-h-0 max-sm:justify-start max-sm:gap-2 [&>*]:pointer-events-auto max-sm:[.b-row.b-row-own_&]:col-start-1",
          !showFit && !pro && "max-sm:hidden wide:in-[.b-board.b-open]:hidden",
        )}
      >
        {showFit ? <FitBadge fit={fit} /> : null}
        <span className="grid justify-items-end gap-0.5">
          {pay ? (
            <b
              className="text-[14.5px] font-semibold tracking-[-0.005em] whitespace-nowrap text-neutral-950 tabular-nums in-[.b-board.b-open]:hidden max-sm:hidden sm:in-[.b-board:not(.b-co-board)]:text-[13.5px]"
              title={payNote}
            >
              {pay}
            </b>
          ) : null}
          <span
            className={cn(
              "text-[13px] whitespace-nowrap text-[#616161] max-sm:hidden wide:in-[.b-board.b-open]:hidden sm:in-[.b-board:not(.b-co-board)]:text-[12px] [&::first-letter]:uppercase",
              job.isNew && "font-medium text-pen-600",
            )}
          >
            {ago(job.postedAt)}
          </span>
        </span>
        {pro ? <SaveButton job={job} /> : null}
      </div>
    </article>
  );
});
