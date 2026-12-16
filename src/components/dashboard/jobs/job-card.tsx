"use client";

import {
  ArrowUpRight,
  Bookmark,
  Ellipsis,
  History,
  Info,
  Plane,
  ScanSearch,
  Send,
  ThumbsDown,
} from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, type CSSProperties } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { companyInitial } from "@/components/ui/company-mark";
import { Menu, type MenuEntry } from "@/components/ui/menu";
import { ProMark } from "@/components/ui/pro-mark";
import { StatusPill } from "@/components/ui/status";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Application } from "@/lib/applications/schema";
import { applicationHref } from "@/lib/applications/thread";
import { SOURCE_INFO } from "@/lib/job-feed/sources";
import {
  type AskedAppliedAnswer,
  type JobMatch,
  type MatchedJob,
  type NotFitReason,
} from "@/lib/job-feed/types";
import { cn } from "@/lib/utils";
import { StatusIcon } from "../applications/status-menu";
import { midSentence } from "../i18n";
import { CardAppliedQuestion } from "./applied-question";
import { EmployerLine } from "./employer";
import { NotFitQuestion } from "./not-fit-question";
import { historyLabel, matchLead, placeParts, postedLabel, skillList } from "./view";

export type JobCardProps = {
  job: MatchedJob;
  now: number;
  applied: Application | null;
  tailoredTitle: string | null;
  logging: boolean;
  tailoring: boolean;
  free: boolean;
  onTailor: (job: MatchedJob) => void;
  onOpenTailored: (job: MatchedJob) => void;
  onToggleSave: (job: MatchedJob) => void;
  onMarkApplied: (job: MatchedJob) => void;
  onOpen?: (job: MatchedJob) => void;
  onOutreach?: (job: MatchedJob) => void;
  onCompany?: (job: MatchedJob) => void;
  asking?: boolean;
  onAnswer?: (job: MatchedJob, answer: AskedAppliedAnswer) => void;
  onNotFit?: (job: MatchedJob, reason: NotFitReason) => void;
  // Aim the map at this row: while the pointer is on it, and once it's clicked or reached by keyboard.
  onHover?: (job: MatchedJob | null) => void;
  onPick?: (job: MatchedJob) => void;
  // The row the map is showing.
  selected?: boolean;
  index?: number;
};

// A click on one of the card's own controls does that control's job, not the map's.
const CONTROL = "a, button, input, select, textarea, [role='menuitem'], [role='dialog']";

// The same caps as the reason sentence, so the chips never show more than it says.
const FOUND_SHOWN = 5;
const MISSING_SHOWN = 3;
const STAGGER_MS = 45;
const STAGGERED = 6;

const META_PART =
  "relative min-w-0 pl-4 before:absolute before:top-1/2 before:left-1.5 before:size-0.75 before:-translate-y-1/2 before:rounded-full before:bg-border-strong";

// The home page's match pill (hero MatchPill), with a small ring for how close the fit is.
const PILL =
  "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg pr-2.5 pl-2 text-xs/none font-medium whitespace-nowrap";
const PILL_TONE = {
  strong: "bg-pass-soft text-pass-ink",
  good: "bg-(--surface-3) text-ink",
  stretch: "bg-(--surface-3) text-muted",
} as const;

// The row's actions: the site's buttons a step smaller, so they sit on one line beside the map.
const ROW_BUTTON = "h-8 px-2.5 text-[length:var(--text-13,0.8125rem)]";

// How much of the ring each match fills.
const FILL = { strong: 1, good: 0.7, stretch: 0.35 } as const;

function FitRing({ fill, strong }: { fill: number; strong: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 shrink-0 -rotate-90">
      <circle
        cx={8}
        cy={8}
        r={6}
        fill="none"
        strokeWidth={2.25}
        className={strong ? "stroke-(--accent-line)" : "stroke-(--line-2)"}
      />
      {fill > 0 ? (
        <circle
          cx={8}
          cy={8}
          r={6}
          fill="none"
          strokeWidth={2.25}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - fill}
          className={fill < FILL.good ? "stroke-(--ink-3)" : "stroke-accent"}
        />
      ) : null}
    </svg>
  );
}

export function MatchBadge({ match }: { match: JobMatch }) {
  const { card } = useMessages("jobs");
  const label = match.label;
  if (label === null) {
    return (
      <span className={cn(PILL, "bg-(--surface-3) text-subtle")}>
        <FitRing fill={0} strong={false} />
        {card.noOverlap}
      </span>
    );
  }
  const words = { strong: card.strong, good: card.good, stretch: card.stretch }[label];
  return (
    <span className={cn(PILL, PILL_TONE[label])}>
      <FitRing fill={FILL[label]} strong={label === "strong"} />
      {words}
    </span>
  );
}

export function SkillChips({
  label,
  items,
  max,
  found,
}: {
  label: string;
  items: readonly string[];
  max: number;
  found: boolean;
}) {
  const { card } = useMessages("jobs");
  const format = useFormat();
  const { shown, more } = skillList(items, max);
  if (shown.length === 0) return null;
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
      <p className="shrink-0 font-mono text-[11px]/6 tracking-[0.02em] text-subtle">{label}</p>
      <ul className="flex flex-wrap items-baseline gap-x-1 text-[length:var(--text-13,0.8125rem)]/6">
        {shown.map((skill) => (
          <li
            key={skill}
            className={cn(
              "max-w-full after:text-subtle after:content-[','] last:after:content-none",
              found ? "font-medium text-pass-ink" : "text-muted",
            )}
          >
            <span>{skill}</span>
          </li>
        ))}
        {more > 0 ? (
          <li className="pl-1 text-xs/6 text-subtle tabular-nums">
            {fmt(card.andMore, { count: format.number(more) })}
          </li>
        ) : null}
      </ul>
    </div>
  );
}

export function JobCard({
  job,
  now,
  applied,
  tailoredTitle,
  logging,
  tailoring,
  free,
  onTailor,
  onOpenTailored,
  onToggleSave,
  onMarkApplied,
  onOpen,
  onOutreach,
  onCompany,
  asking = false,
  onAnswer,
  onNotFit,
  onHover,
  onPick,
  selected = false,
  index = 0,
}: JobCardProps) {
  const t = useMessages("jobs");
  const { card } = t;
  const { statuses } = useMessages("applications");
  const format = useFormat();
  const [notFit, setNotFit] = useState<NotFitReason | "asking" | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const reasonId = useId();
  const posted = postedLabel(job.postedAt, now, t, format);
  const meta = [...placeParts(job, t).flatMap((part) => part.split(/\s+·\s+/)), posted].filter(
    Boolean,
  );
  const lead = matchLead(job.match, card.notFound);
  const past = historyLabel(job.history, now, t, format);
  const more: MenuEntry[] = [];
  if (onOutreach && !job.closed) {
    more.push({
      label: card.outreach,
      icon: Send,
      pro: free,
      onSelect: () => onOutreach(job),
    });
  }
  if (onNotFit && notFit === null) {
    more.push({ label: card.notFit, icon: ThumbsDown, onSelect: () => setNotFit("asking") });
  }

  return (
    <li
      data-job-id={job.id}
      className="motion-safe:animate-fade-in [&:last-child>article]:rounded-b-[19px]"
      style={
        index < STAGGERED
          ? ({ animationDelay: `${index * STAGGER_MS}ms` } as CSSProperties)
          : undefined
      }
    >
      {/* The pointer and focus handlers only aim the map; every action is its own button or link. */}
      <article
        aria-labelledby={titleId}
        aria-describedby={reasonId}
        onMouseEnter={onHover ? () => onHover(job) : undefined}
        onMouseLeave={onHover ? () => onHover(null) : undefined}
        onFocus={
          onPick
            ? (event) => {
                if (event.target.matches(":focus-visible")) onPick(job);
              }
            : undefined
        }
        onClick={
          onPick
            ? (event) => {
                if (!(event.target as Element).closest(CONTROL)) onPick(job);
              }
            : undefined
        }
        data-selected={selected || undefined}
        className={cn(
          "flex flex-col gap-3.5 px-4 py-4 transition-colors duration-200 hover:bg-(--surface-2) has-focus-visible:bg-(--surface-2) data-selected:bg-(--surface-2) data-selected:shadow-[inset_3px_0_0_var(--accent)] sm:px-5 sm:py-5",
          onPick && "cursor-pointer",
        )}
      >
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4">
          <span
            aria-hidden
            className="flex size-9 items-center justify-center rounded-[10px] bg-(--surface-2) text-[length:var(--text-13,0.8125rem)] font-semibold text-muted shadow-(--ring)"
          >
            {companyInitial(job.company)}
          </span>
          <div className="min-w-0">
            <h3
              ref={titleRef}
              id={titleId}
              tabIndex={-1}
              className="pt-px text-[length:var(--text-15,0.9375rem)]/6 font-semibold tracking-[-0.01em] text-pretty text-ink outline-none sm:text-base/6"
            >
              {job.title}
            </h3>
            {/* Each part's dot sits in its own left padding, clipped at the line's start, so no line opens with one. */}
            <div className="mt-1 overflow-hidden">
              <ul className="-ml-4 flex flex-wrap font-mono text-xs/5 text-muted">
                <li className={cn(META_PART, "font-medium text-ink")}>{job.company}</li>
                {job.startup ? (
                  <li className={META_PART}>
                    {job.yc ? fmt(card.yc, { batch: job.yc }) : card.startup}
                  </li>
                ) : null}
                {meta.map((part, at) => (
                  <li key={`${at}-${part}`} className={META_PART}>
                    {part}
                  </li>
                ))}
                {job.closed ? (
                  <li className={cn(META_PART, "font-medium text-ink")}>{card.closed}</li>
                ) : null}
                <li className={cn(META_PART, "text-subtle")}>
                  {fmt(card.via, { source: SOURCE_INFO[job.source].name })}
                </li>
              </ul>
            </div>
            {past ? (
              <p className="mt-1 flex gap-1.5 font-mono text-xs/5 text-fail-ink">
                <History aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                {past}
              </p>
            ) : null}
            {job.employer ? (
              <EmployerLine
                employer={job.employer}
                onOpen={onCompany ? () => onCompany(job) : undefined}
              />
            ) : null}
            {job.visa.length > 0 ? (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {job.visa.map((line) => (
                  <li
                    key={line}
                    className="inline-flex min-h-6 items-center gap-1.5 rounded-lg bg-(--surface-2) px-2 py-0.5 text-[12.5px]/5 text-muted shadow-[inset_0_0_0_1px_var(--line)]"
                  >
                    <Plane aria-hidden className="size-3 shrink-0 text-subtle" />
                    {line}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="col-start-2 mt-2.5 flex flex-wrap items-center gap-2 sm:col-start-3 sm:row-start-1 sm:mt-0 sm:justify-end">
            <MatchBadge match={job.match} />
            {job.match.blocked ? <StatusPill status="fail">{card.blocked}</StatusPill> : null}
          </div>
          <div className="col-start-2 mt-2.5 flex flex-col gap-1.5 sm:col-end-4">
            <p id={reasonId} className="sr-only">
              {job.match.reason}
            </p>
            {/* Why it fits, in green as on the home page: the kind of work, or the skills it shares. */}
            <div aria-hidden className="flex flex-col gap-0.5">
              {lead ? (
                <p className="text-sm/6 font-medium text-pretty text-pass-ink">{lead}</p>
              ) : null}
              <SkillChips label={card.found} items={job.match.found} max={FOUND_SHOWN} found />
              <SkillChips
                label={card.notFound}
                items={job.match.missing}
                max={MISSING_SHOWN}
                found={false}
              />
            </div>
            {job.match.notes.map((note) => (
              <p key={note} className="flex gap-2 text-sm/6 text-pretty text-muted">
                <Info aria-hidden className="mt-1 size-3.5 shrink-0 text-subtle" />
                {note}
              </p>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tailoredTitle ? (
            <Button
              size="sm"
              onClick={() => onOpenTailored(job)}
              className={cn(ROW_BUTTON, "max-sm:flex-1")}
            >
              {card.openTailored}
            </Button>
          ) : job.closed ? null : (
            <Button
              size="sm"
              loading={tailoring}
              onClick={() => onTailor(job)}
              className={cn(ROW_BUTTON, "max-sm:flex-1")}
            >
              <ScanSearch aria-hidden />
              {card.tailor}
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            aria-pressed={job.saved}
            onClick={() => onToggleSave(job)}
            className={ROW_BUTTON}
          >
            <Bookmark
              key={job.saved ? "saved" : "save"}
              aria-hidden
              className={cn(job.saved && "fill-primary text-primary motion-safe:animate-pop")}
            />
            {job.saved ? card.saved : card.save}
            {free && !job.saved ? <ProMark /> : null}
          </Button>
          {applied ? (
            <Link
              href={applicationHref(applied.id)}
              className={buttonClasses({
                variant: "ghost",
                size: "sm",
                className: cn(ROW_BUTTON, "text-muted hover:text-ink"),
              })}
            >
              <StatusIcon status={applied.status} />
              {statuses[applied.status]}
              <span className="sr-only">{card.openApplication}</span>
            </Link>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              loading={logging}
              onClick={() => onMarkApplied(job)}
              className={ROW_BUTTON}
            >
              {card.markApplied}
            </Button>
          )}
          <div className="ml-auto flex items-center gap-0.5">
            {/* A plain followed link: Remote OK's terms ask for one. */}
            <a
              href={job.url}
              target="_blank"
              rel="noopener"
              onClick={() => onOpen?.(job)}
              onAuxClick={(event) => {
                if (event.button === 1) onOpen?.(job);
              }}
              className={buttonClasses({
                variant: "ghost",
                size: "sm",
                className: cn(
                  ROW_BUTTON,
                  "[&_svg]:text-muted [&_svg]:transition-transform hover:[&_svg]:translate-x-0.5 hover:[&_svg]:-translate-y-0.5 hover:[&_svg]:text-ink",
                ),
              })}
            >
              {card.openJob}
              <ArrowUpRight aria-hidden />
              <span className="sr-only">{fmt(card.opensPosting, { company: job.company })}</span>
            </a>
            {more.length > 0 ? (
              <Menu
                label={fmt(card.moreFor, { title: job.title })}
                align="end"
                triggerLabel={fmt(card.moreFor, { title: job.title })}
                triggerClassName={buttonClasses({
                  variant: "ghost",
                  size: "icon-sm",
                  className: "size-8 text-muted hover:text-ink",
                })}
                trigger={<Ellipsis aria-hidden />}
                items={more}
              />
            ) : null}
          </div>
        </div>

        {notFit === "asking" && onNotFit ? (
          <NotFitQuestion
            title={job.title}
            onPick={(reason) => {
              setNotFit(reason);
              onNotFit(job, reason);
              titleRef.current?.focus();
            }}
            onCancel={() => {
              setNotFit(null);
              titleRef.current?.focus();
            }}
          />
        ) : notFit && notFit !== "asking" ? (
          <p className="text-sm/6 text-muted" role="status">
            {fmt(card.noted, { reason: midSentence(format, t.notFit.reasons[notFit]) })}
          </p>
        ) : null}

        {onAnswer ? (
          <CardAppliedQuestion
            open={asking && !applied}
            company={job.company}
            logging={logging}
            onAnswer={(answer) => onAnswer(job, answer)}
            focusAfter={titleRef}
          />
        ) : null}
      </article>
    </li>
  );
}
