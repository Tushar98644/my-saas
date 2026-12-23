"use client";

import { memo, type PointerEvent } from "react";
import { fmt } from "@/i18n/fmt";
import { useAppQueryClient } from "@/lib/queries/client";
import { cn } from "@/lib/utils";
import { postQuery } from "../data/queries";
import { BookmarkIcon } from "../ui/icons";
import { useSavedJob } from "./use-saved";
import { useViewer } from "../search/use-viewer";
import { titleText } from "../ui/format";
import { Logo } from "../ui/logo";
import { asksPost, type BoardJob } from "../data/types";
import { useBoardWords } from "../ui/words";

// The open job's second button.
export const PILL =
  "inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-[13.5px] font-medium text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:shadow-[inset_0_0_0_1px_var(--color-pen-300)] max-sm:in-[.b-job-sheet]:h-11.5";

export function FitRing({ fit }: { fit: number }) {
  const c = 2 * Math.PI * 7;
  return (
    <svg width={18} height={18} style={{ transform: "rotate(-90deg)" }} aria-hidden>
      <circle cx={9} cy={9} r={7} fill="none" stroke="#e2e8f8" strokeWidth="2.6" />
      <circle
        cx={9}
        cy={9}
        r={7}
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
      {/* Next to an open job a row has room for the number alone, or the place is cut to a letter. */}
      <span className="sm:in-[.b-open_.b-row]:sr-only">{t.fit[fitLevel(fit)]}</span>{" "}
      <b className="font-bold">{fit}%</b>
    </span>
  );
}

// A job's bookmark, for anyone signed in. `full` is the open job's button, with its word.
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
              "grid size-8 cursor-pointer place-items-center rounded-lg text-soft hover:bg-pen-50 hover:text-neutral-950 max-sm:-my-2.5 max-sm:ml-auto max-sm:size-11",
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

// The looks of the rows, written once on the list around them: on each row they were a third of the home page. A list of
// <JobRow> puts this on its box; the rows name their parts (b-…) and their state (b-sel, b-seen, b-new, b-row-own).
export const JOB_ROWS = cn(
  "[&_.b-row]:relative [&_.b-row]:grid [&_.b-row]:grid-cols-[40px_minmax(0,1fr)_auto] [&_.b-row]:items-start [&_.b-row]:gap-3.5 [&_.b-row]:border-b [&_.b-row]:border-rule [&_.b-row]:bg-white [&_.b-row]:px-5 [&_.b-row]:py-3.75 [&_.b-row]:transition-[background-color] [&_.b-row]:duration-150 [&_.b-row]:hover:bg-[#f7f8fc] max-sm:[&_.b-row]:grid-cols-[36px_minmax(0,1fr)] max-sm:[&_.b-row]:gap-3 max-sm:[&_.b-row]:px-(--edge) sm:[&_.b-row]:py-4.25 [&_.b-row:has(.b-jt_button:focus-visible)]:shadow-[inset_0_0_0_2px_var(--color-pen-500)] [&_.b-row.b-row-own]:grid-cols-[minmax(0,1fr)_auto] max-sm:[&_.b-row.b-row-own]:grid-cols-1 [&_.b-row.b-sel]:bg-pen-50",
  // Its logo.
  "[&_.b-logo]:mt-px [&_.b-logo]:size-10 [&_.b-logo]:rounded-[10px] [&_.b-logo]:text-[15px] max-sm:[&_.b-logo]:size-9 [&_.b-logo_img]:size-7 [&_.b-sel_.b-logo]:bg-white",
  // The title.
  "[&_.b-jt]:flex [&_.b-jt]:items-baseline [&_.b-jt]:gap-3 [&_.b-jt]:text-[15.5px] [&_.b-jt]:leading-[1.3] [&_.b-jt]:font-semibold [&_.b-jt]:tracking-[-0.01em] sm:in-[.b-board:not(.b-co-board)]:[&_.b-jt]:text-[14.5px] [&_.b-jt_button]:line-clamp-2 [&_.b-jt_button]:min-w-0 [&_.b-jt_button]:flex-1 [&_.b-jt_button]:cursor-pointer [&_.b-jt_button]:text-left [&_.b-jt_button]:after:absolute [&_.b-jt_button]:after:inset-0 [&_.b-jt_button]:focus-visible:outline-none sm:[&_.b-jt_button]:line-clamp-1 [&_.b-row:hover_.b-jt_button]:underline [&_.b-row:hover_.b-jt_button]:decoration-[#c9c9c9] [&_.b-row:hover_.b-jt_button]:underline-offset-3 [@media(hover:none)]:[&_.b-row:hover_.b-jt_button]:no-underline [&_.b-seen_.b-jt_button]:text-[#616161] [&_.b-seen.b-sel_.b-jt_button]:text-neutral-950",
  // The age and the pay, wherever they stand.
  "[&_.b-age]:whitespace-nowrap [&_.b-age]:text-[#616161] [&_.b-new_.b-age]:text-pen-600 [&_.b-pay]:font-semibold [&_.b-pay]:whitespace-nowrap [&_.b-pay]:text-neutral-950 [&_.b-pay]:tabular-nums",
  // Next to an open job the list is narrow: they close its two lines.
  "[&_.b-jt_.b-age]:hidden [&_.b-jt_.b-age]:flex-none [&_.b-jt_.b-age]:text-[12.5px] [&_.b-jt_.b-age]:tabular-nums in-[.b-open]:[&_.b-jt_.b-age]:inline [&_.b-line_.b-pay]:ml-auto [&_.b-line_.b-pay]:hidden [&_.b-line_.b-pay]:flex-none max-sm:[&_.b-line_.b-pay]:ml-2 in-[.b-open]:[&_.b-line_.b-pay]:inline",
  // The company, the place and the facts.
  "[&_.b-line]:mt-0.5 [&_.b-line]:flex [&_.b-line]:items-baseline [&_.b-line]:gap-3 [&_.b-line]:truncate [&_.b-line]:text-[13.5px] [&_.b-line]:text-neutral-600 max-sm:[&_.b-line]:line-clamp-2 max-sm:[&_.b-line]:block max-sm:[&_.b-line]:whitespace-normal sm:in-[.b-board:not(.b-co-board)]:[&_.b-line]:text-[12.5px] max-sm:[&_.b-line>*+*]:ml-2 [&_.b-by]:max-w-[46%] [&_.b-by]:flex-none [&_.b-by]:overflow-hidden [&_.b-by]:font-medium [&_.b-by]:text-ellipsis [&_.b-by]:text-neutral-950 max-sm:[&_.b-by]:max-w-none [&_a.b-by]:relative [&_a.b-by]:z-1 [&_a.b-by]:underline [&_a.b-by]:decoration-transparent [&_a.b-by]:underline-offset-3 [&_a.b-by]:transition-[text-decoration-color] [&_a.b-by]:duration-150 [&_a.b-by]:hover:decoration-current [&_.b-place]:min-w-0 [&_.b-place]:overflow-hidden [&_.b-place]:text-ellipsis [&_.b-line_.b-facts]:flex-none [&_.b-line_.b-facts]:text-[#616161] max-sm:[&_.b-line_.b-facts]:hidden in-[.b-open]:[&_.b-line_.b-facts]:hidden",
  // Phones: the third line.
  "[&_.b-phone]:mt-1 [&_.b-phone]:flex [&_.b-phone]:flex-wrap [&_.b-phone]:items-center [&_.b-phone]:gap-x-3 [&_.b-phone]:gap-y-1 [&_.b-phone]:text-[13px] [&_.b-phone]:leading-5 [&_.b-phone]:text-neutral-600 sm:[&_.b-phone]:hidden [&_.b-phone>*]:flex-none [&_.b-phone>*]:whitespace-nowrap [&_.b-phone_.b-facts]:text-[13.5px] [&_.b-phone_.b-facts]:text-[#5a5a5a] [&_.b-new_.b-phone_.b-age]:font-medium",
  // The right column.
  "[&_.b-end]:pointer-events-none [&_.b-end]:relative [&_.b-end]:z-1 [&_.b-end]:flex [&_.b-end]:min-h-10 [&_.b-end]:items-center [&_.b-end]:gap-2.5 [&_.b-end]:text-right max-sm:[&_.b-end]:col-start-2 max-sm:[&_.b-end]:-mt-0.5 max-sm:[&_.b-end]:min-h-0 max-sm:[&_.b-end]:justify-start max-sm:[&_.b-end]:gap-2 [&_.b-end>*]:pointer-events-auto max-sm:[&_.b-row-own_.b-end]:col-start-1 max-sm:[&_.b-end.b-bare]:hidden in-[.b-open]:[&_.b-end.b-bare]:hidden [&_.b-sum]:grid [&_.b-sum]:justify-items-end [&_.b-sum]:gap-0.5 in-[.b-open]:[&_.b-sum]:hidden [&_.b-sum_.b-pay]:text-[14.5px] [&_.b-sum_.b-pay]:tracking-[-0.005em] max-sm:[&_.b-sum_.b-pay]:hidden sm:in-[.b-board:not(.b-co-board)]:[&_.b-sum_.b-pay]:text-[13.5px] [&_.b-sum_.b-age]:text-[13px] max-sm:[&_.b-sum_.b-age]:hidden sm:in-[.b-board:not(.b-co-board)]:[&_.b-sum_.b-age]:text-[12px] [&_.b-sum_.b-age::first-letter]:uppercase [&_.b-new_.b-sum_.b-age]:font-medium",
);

// A row is as tall beside an open job as without one, so opening a job moves nothing in the list.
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
  const { user, loading, pro } = useViewer();
  const client = useAppQueryClient();
  // The mouse going down is already a choice, so the description is asked for before the click ends. A finger may only
  // be scrolling, and a pointer passing over chooses nothing.
  const ask = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0 || event.ctrlKey) return;
    if (loading || !asksPost(job, !!user)) return;
    void client.prefetchQuery(postQuery(job.id, user ? { id: user.id, pro } : null));
  };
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
      data-job={job.id}
      className={cn(
        "b-row",
        own && "b-row-own",
        selected && "b-sel",
        seen && "b-seen",
        job.isNew && "b-new",
      )}
    >
      {own ? null : <Logo company={job.company} src={job.logo} />}
      <div className="min-w-0">
        <h3 className="b-jt">
          <button
            type="button"
            aria-current={selected || undefined}
            onPointerDown={ask}
            onClick={() => onOpen(job.id)}
          >
            {titleText(job.title)}
          </button>
          {/* Next to an open job the list is narrow: the age and the pay close its two lines. */}
          <span className="b-age">{ago(job.postedAt)}</span>
        </h3>
        <div className="b-line">
          {own ? null : companyHref ? (
            <a className="b-by" href={companyHref}>
              {job.company}
            </a>
          ) : (
            <b className="b-by">{job.company}</b>
          )}
          <span className="b-place">
            {job.place}
            {job.places ? (
              <span className="text-[#616161]"> {words.count(t.jobs.places, job.places)}</span>
            ) : null}
          </span>
          {/* Wide lists: one line of facts, with the pay in its own column on the right. */}
          {wide.length || history ? (
            <span className="b-facts">{[...wide, history].filter(Boolean).join(", ")}</span>
          ) : null}
          {pay ? (
            <b className="b-pay" title={payNote}>
              {pay}
            </b>
          ) : null}
        </div>
        {/* Phones: the rest of the facts, and the age, on a third line. */}
        <div className="b-phone">
          {pay ? (
            <span className="b-pay" title={payNote}>
              {pay}
            </span>
          ) : null}
          {chips.length ? <span className="b-facts">{chips.join(", ")}</span> : null}
          <span className="b-age">{ago(job.postedAt)}</span>
          {history ? <span className="text-[12.5px] text-[#616161]">{history}</span> : null}
        </div>
      </div>
      <div className={cn("b-end", !showFit && !user && "b-bare")}>
        {showFit ? <FitBadge fit={fit} /> : null}
        <span className="b-sum">
          {pay ? (
            <b className="b-pay" title={payNote}>
              {pay}
            </b>
          ) : null}
          <span className="b-age">{ago(job.postedAt)}</span>
        </span>
        {user ? <SaveButton job={job} /> : null}
      </div>
    </article>
  );
});
