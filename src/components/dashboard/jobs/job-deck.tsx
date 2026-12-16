"use client";

import { ArrowUpRight, Check, History, Info, Plane, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTryProLabel } from "@/components/account/pro-tools";
import { openUpgradePrompt } from "@/components/account/upgrade-prompt";
import { Button, buttonClasses } from "@/components/ui/button";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { JobLike, JobLikeKind } from "@/lib/api/types";
import type { Application } from "@/lib/applications/schema";
import { applicationHref } from "@/lib/applications/thread";
import { readJsonItem, writeItem } from "@/lib/browser-storage";
import {
  NOT_FIT_REASONS,
  type LearnedSkips,
  type MatchedJob,
  type NotFitReason,
} from "@/lib/job-feed/types";
import { keepLikes, readLikes } from "@/lib/job-likes";
import { cn } from "@/lib/utils";
import { StatusIcon } from "../applications/status-menu";
import { MatchBadge, SkillChips } from "./job-card";
import { TEXT_BUTTON } from "./job-filters";
import type { JobsMessages } from "../i18n";
import { historyLabel, matchLead, placeParts, postedLabel } from "./view";

type Label = { applied: Application | null; tailoredTitle: string | null };

export type JobDeckProps = {
  jobs: MatchedJob[];
  now: number;
  free: boolean;
  userId: string;
  labels: ReadonlyMap<string, Label>;
  tailoringId: string | null;
  loggingId: string | null;
  // Pro: another page of matches follows this one.
  morePages: boolean;
  // Free: how many more jobs match than the 5 shown, so the end of the deck can say so.
  hidden?: number;
  // What the person's passes taught the ranking to leave out.
  learned?: LearnedSkips;
  onNext: () => void;
  onSave: (job: MatchedJob) => void;
  onPass: (job: MatchedJob, reason: NotFitReason) => void;
  onTailor: (job: MatchedJob) => void;
  onOpenTailored: (job: MatchedJob) => void;
  onMarkApplied: (job: MatchedJob) => void;
  onOpen: (job: MatchedJob) => void;
};

// How far a card is dragged before letting go sends it.
const THRESHOLD = 110;
// A drag shorter than this is a tap, so links on the card still work.
const SLOP = 8;
const LEAVE_MS = 200;
const PICKS_KEPT = 100;
const FOUND_SHOWN = 4;
const MISSING_SHOWN = 3;

// Free can't save jobs (a Pro tool), so a right swipe on Free is kept in this browser as a pick.
export const picksKey = (userId: string) => `otto-deck-picks-v1:${userId}`;

export function readPicks(userId: string): string[] {
  const parsed = readJsonItem(picksKey(userId));
  return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
}

function keepPicks(userId: string, ids: readonly string[]): void {
  writeItem(picksKey(userId), JSON.stringify(ids.slice(-PICKS_KEPT)));
}

// The parts of a job a person can like on its card, each with the words the letter gets.
export function likeParts(job: MatchedJob, t: JobsMessages): JobLike[] {
  const place = placeParts(job, t)[0] ?? "";
  const skills = job.match.found.slice(0, 3).join(", ");
  const parts: JobLike[] = [
    { kind: "role", text: job.title },
    { kind: "company", text: job.company },
  ];
  if (place) parts.push({ kind: "place", text: place });
  if (skills) parts.push({ kind: "skills", text: skills });
  return parts.filter((part) => part.text.trim().length > 0);
}

function likeLabel(like: JobLike, t: JobsMessages): string {
  return like.kind === "role" ? t.deck.likeRole : like.text;
}

function stillMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function JobDeck({
  jobs,
  now,
  free,
  userId,
  labels,
  tailoringId,
  loggingId,
  morePages,
  hidden = 0,
  learned,
  onNext,
  onSave,
  onPass,
  onTailor,
  onOpenTailored,
  onMarkApplied,
  onOpen,
}: JobDeckProps) {
  const t = useMessages("jobs");
  const { deck: d } = t;
  const format = useFormat();
  const tryPro = useTryProLabel();
  const [picks, setPicks] = useState<string[]>(() => (free ? readPicks(userId) : []));
  const [passed, setPassed] = useState<ReadonlySet<string>>(() => new Set());
  const [asking, setAsking] = useState<MatchedJob | null>(null);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState("");
  const [likes, setLikes] = useState<Record<string, JobLike[]>>({});
  // The last job kept, so one tap can take it back.
  const [kept, setKept] = useState<string | null>(null);
  const start = useRef<{ x: number; moved: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleId = useId();

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const picked = (job: MatchedJob) => (free ? picks.includes(job.id) : job.saved);
  const likesOf = (job: MatchedJob) => likes[job.url] ?? readLikes(job.url);

  function toggleLike(target: MatchedJob, like: JobLike) {
    const current = likesOf(target);
    const next = current.some((item) => item.kind === like.kind)
      ? current.filter((item) => item.kind !== like.kind)
      : [...current, like];
    setLikes((all) => ({ ...all, [target.url]: next }));
    keepLikes(target.url, next);
  }
  const deck = jobs.filter(
    (job) =>
      !passed.has(job.id) &&
      !picked(job) &&
      !job.closed &&
      !labels.get(job.id)?.applied &&
      job.id !== asking?.id,
  );
  const job = asking ? null : (deck[0] ?? null);
  const chosen = jobs.filter(picked);
  const keptJob = kept ? (jobs.find((item) => item.id === kept) ?? null) : null;

  function send(direction: "left" | "right") {
    if (!job || leaving) return;
    const target = job;
    const finish = () => {
      setLeaving(null);
      setDx(0);
      if (direction === "left") {
        setAsking(target);
        return;
      }
      setKept(target.id);
      if (free) {
        const next = [...picks.filter((id) => id !== target.id), target.id];
        setPicks(next);
        keepPicks(userId, next);
        setStatus(fmt(d.picked, { company: target.company }));
      } else {
        onSave(target);
        setStatus(fmt(d.saved, { company: target.company }));
      }
    };
    if (stillMotion()) {
      finish();
      return;
    }
    setLeaving(direction);
    timer.current = setTimeout(finish, LEAVE_MS);
  }

  function undo() {
    const id = kept;
    setKept(null);
    setStatus("");
    if (!id) return;
    if (free) {
      const next = picks.filter((pick) => pick !== id);
      setPicks(next);
      keepPicks(userId, next);
      return;
    }
    const current = jobs.find((item) => item.id === id);
    if (current?.saved) onSave(current);
  }

  function pass(reason: NotFitReason) {
    if (!asking) return;
    setKept(null);
    onPass(asking, reason);
    setPassed((current) => new Set(current).add(asking.id));
    setStatus(fmt(d.passed, { company: asking.company }));
    setAsking(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (asking || event.altKey || event.ctrlKey || event.metaKey) return;
    if ((event.target as Element).closest("input, textarea, select")) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      send("right");
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      send("left");
    }
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || (event.target as Element).closest("a, button")) return;
    start.current = { x: event.clientX, moved: false };
    setDragging(true);
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const from = start.current;
    if (!from) return;
    const moved = event.clientX - from.x;
    if (!from.moved && Math.abs(moved) > SLOP) {
      from.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (from.moved) setDx(moved);
  }

  function onPointerUp() {
    const from = start.current;
    start.current = null;
    setDragging(false);
    if (!from?.moved) return;
    if (dx > THRESHOLD) send("right");
    else if (dx < -THRESHOLD) send("left");
    else setDx(0);
  }

  const total = deck.length + passed.size + chosen.length;
  const done = total - deck.length;
  const offset = leaving === "right" ? 560 : leaving === "left" ? -560 : dx;
  const lean = Math.max(-1, Math.min(1, offset / THRESHOLD));

  return (
    <div className="grid gap-8 px-4 py-5 sm:px-5 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
      <section aria-labelledby={titleId} onKeyDown={onKeyDown} className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id={titleId} className="text-base/6 font-semibold text-ink">
            {d.title}
          </h2>
          {job ? (
            <p className="font-mono text-xs/5 text-muted tabular-nums">
              {format.plural(d.left, deck.length)}
            </p>
          ) : null}
        </div>
        {job && total > 0 ? (
          <div aria-hidden className="-mt-2 h-1 overflow-hidden rounded-full bg-(--surface-3)">
            <div
              className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-300"
              style={{ width: `${Math.round((done / total) * 100)}%` }}
            />
          </div>
        ) : null}

        {learned ? (
          <p className="text-[length:var(--text-13,0.8125rem)]/5 text-pretty text-muted">
            {fmt(d.learned, {
              items: format.list([
                ...learned.levels.map((level) => d.levelNames[level]),
                ...learned.places,
                ...learned.roles.map((role) => role.name),
              ]),
            })}
          </p>
        ) : null}

        {asking ? (
          <PassQuestion job={asking} onPick={pass} onCancel={() => setAsking(null)} />
        ) : job ? (
          <>
            <div className="relative">
              {deck.length > 1 ? (
                <div
                  aria-hidden
                  className="absolute inset-x-3 top-3 -bottom-2.5 rounded-2xl border border-border bg-surface"
                />
              ) : null}
              <article
                key={job.id}
                aria-labelledby={`${titleId}-${job.id}`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                style={{
                  transform: `translateX(${offset}px) rotate(${offset / 24}deg)`,
                  transition: dragging ? "none" : `transform ${LEAVE_MS}ms ease`,
                }}
                className="relative flex min-h-96 touch-pan-y flex-col gap-4 rounded-2xl border border-border bg-surface px-5 py-5 select-none motion-safe:animate-fade-in"
              >
                <Stamp shown={lean} label={d.stampYes} side="right" />
                <Stamp shown={-lean} label={d.stampNo} side="left" />
                <Card
                  job={job}
                  now={now}
                  titleId={`${titleId}-${job.id}`}
                  liked={new Set(likesOf(job).map((like) => like.kind))}
                  onLike={(like) => toggleLike(job, like)}
                  onOpen={onOpen}
                />
              </article>
            </div>

            <div className="flex items-start justify-center gap-10 pt-3">
              <button
                type="button"
                onClick={() => send("left")}
                aria-label={fmt(d.passOn, { title: job.title })}
                className="group flex flex-col items-center gap-2 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <span className="flex size-15 items-center justify-center rounded-full border border-border bg-surface text-fail transition-colors group-hover:border-fail group-hover:bg-fail-soft">
                  <X aria-hidden className="size-6" strokeWidth={2.25} />
                </span>
                <span className="text-[length:var(--text-13,0.8125rem)] font-medium text-muted group-hover:text-ink">
                  {d.passButton}
                </span>
              </button>
              <button
                type="button"
                onClick={() => send("right")}
                aria-label={fmt(free ? d.pickOf : d.saveOf, { title: job.title })}
                className="group flex flex-col items-center gap-2 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                <span className="flex size-15 items-center justify-center rounded-full bg-primary text-white transition-transform group-hover:scale-[1.04] motion-reduce:group-hover:scale-100">
                  <Check aria-hidden className="size-6" strokeWidth={2.5} />
                </span>
                <span className="text-[length:var(--text-13,0.8125rem)] font-medium text-ink">
                  {free ? d.pickButton : d.saveButton}
                </span>
              </button>
            </div>
            {status ? (
              <p className="flex flex-wrap items-center justify-center gap-x-2 text-center text-[length:var(--text-13,0.8125rem)]/5 text-muted">
                {status}
                {kept ? (
                  <button type="button" onClick={undo} className={TEXT_BUTTON}>
                    {d.undo}
                  </button>
                ) : null}
              </p>
            ) : null}
            {keptJob && !labels.get(keptJob.id)?.tailoredTitle ? (
              <div className="flex justify-center">
                <Button
                  size="sm"
                  variant="secondary"
                  loading={tailoringId === keptJob.id}
                  onClick={() => onTailor(keptJob)}
                >
                  {fmt(d.tailorNow, { company: keptJob.company })}
                </Button>
              </div>
            ) : null}
            {status ? null : (
              <p className="text-center text-xs/5 text-subtle">
                {d.hint} <span className="pointer-coarse:hidden">{d.keys}</span>
              </p>
            )}
          </>
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-surface px-5 py-6">
            <p className="font-mono text-xs/5 text-fail-ink">{d.doneLabel}</p>
            <p className="text-lg/7 font-semibold text-pretty text-ink">
              {free ? d.freeDone : morePages ? d.pageDone : d.allDone}
            </p>
            <p className="text-sm/6 text-muted">
              {free ? (hidden > 0 ? format.plural(d.freeHidden, hidden) : d.freeMore) : d.tomorrow}
            </p>
            {free ? (
              <Button size="sm" onClick={() => openUpgradePrompt("jobs")}>
                {tryPro}
              </Button>
            ) : null}
            {!free && morePages ? (
              <Button size="sm" onClick={onNext}>
                {d.next}
              </Button>
            ) : null}
          </div>
        )}
        <p aria-live="polite" className="sr-only">
          {status}
        </p>
      </section>

      <section aria-labelledby={`${titleId}-picks`} className="flex flex-col gap-3">
        <h2 id={`${titleId}-picks`} className="text-base/6 font-semibold text-ink">
          {chosen.length > 0 ? fmt(d.picks, { count: format.number(chosen.length) }) : d.picksNone}
        </h2>
        {chosen.length === 0 ? (
          <p className="max-w-prose text-sm/6 text-muted">{free ? d.picksHintFree : d.picksHint}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-surface">
            {chosen.map((pick) => (
              <Pick
                key={pick.id}
                job={pick}
                label={labels.get(pick.id) ?? null}
                likes={likesOf(pick)}
                tailoring={tailoringId === pick.id}
                logging={loggingId === pick.id}
                onTailor={onTailor}
                onOpenTailored={onOpenTailored}
                onMarkApplied={onMarkApplied}
                onOpen={onOpen}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// Why pass: big tiles, so a reason is one tap; "Just pass" asks nothing (it teaches the ranking nothing).
function PassQuestion({
  job,
  onPick,
  onCancel,
}: {
  job: MatchedJob;
  onPick: (reason: NotFitReason) => void;
  onCancel: () => void;
}) {
  const t = useMessages("jobs");
  const { notFit } = t;
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
  }, []);
  const reasons = NOT_FIT_REASONS.filter((reason) => reason !== "other");
  return (
    <div
      role="group"
      aria-label={fmt(notFit.label, { title: job.title })}
      className="flex min-h-96 flex-col gap-4 rounded-2xl border border-border bg-surface px-5 py-5 motion-safe:animate-fade-in"
    >
      <div className="flex flex-col gap-1">
        <p className="font-mono text-xs/5 text-fail-ink">{t.deck.passTitle}</p>
        <p className="text-base/6 font-semibold text-pretty text-ink">{job.title}</p>
        <p className="text-[length:var(--text-13,0.8125rem)]/5 text-muted">{job.company}</p>
      </div>
      <p className="text-sm/6 font-medium text-ink">{notFit.question}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {reasons.map((reason, index) => (
          <button
            key={reason}
            ref={index === 0 ? first : undefined}
            type="button"
            onClick={() => onPick(reason)}
            className="flex min-h-11 items-center rounded-xl border border-border bg-surface px-3.5 text-left text-sm font-medium text-ink transition-colors hover:border-fail hover:bg-fail-soft hover:text-fail-ink focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {notFit.reasons[reason]}
          </button>
        ))}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
        <Button variant="ghost" size="sm" onClick={onCancel} className="text-muted hover:text-ink">
          {notFit.cancel}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onPick("other")}>
          {t.deck.noReason}
        </Button>
      </div>
    </div>
  );
}

function Stamp({ shown, label, side }: { shown: number; label: string; side: "left" | "right" }) {
  return (
    <span
      aria-hidden
      style={{ opacity: Math.max(0, shown) }}
      className={cn(
        "pointer-events-none absolute top-5 rounded-lg border-2 px-2.5 py-1 font-mono text-sm/5 font-medium",
        side === "right"
          ? "right-5 rotate-6 border-primary text-primary"
          : "left-5 -rotate-6 border-fail text-fail",
      )}
    >
      {label}
    </span>
  );
}

function Card({
  job,
  now,
  titleId,
  liked,
  onLike,
  onOpen,
}: {
  job: MatchedJob;
  now: number;
  titleId: string;
  liked: ReadonlySet<JobLikeKind>;
  onLike: (like: JobLike) => void;
  onOpen: (job: MatchedJob) => void;
}) {
  const t = useMessages("jobs");
  const { card } = t;
  const format = useFormat();
  const posted = postedLabel(job.postedAt, now, t, format);
  const place = placeParts(job, t).join(" · ");
  const lead = matchLead(job.match, card.notFound);
  const past = historyLabel(job.history, now, t, format);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <MatchBadge match={job.match} />
        {posted ? <span className="font-mono text-xs/5 text-muted">{posted}</span> : null}
      </div>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-(--surface-3) font-mono text-base font-medium text-ink uppercase shadow-[inset_0_0_0_1px_var(--line)]"
        >
          {Array.from(job.company.trim())[0] ?? "?"}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3
            id={titleId}
            className="text-xl/7 font-semibold tracking-[-0.01em] text-pretty text-ink"
          >
            {job.title}
          </h3>
          <p className="text-sm/6 text-muted">
            <span className="font-medium text-ink">{job.company}</span>
            {place ? ` · ${place}` : ""}
          </p>
        </div>
      </div>
      {past ? (
        <p className="flex gap-2 font-mono text-xs/5 text-fail-ink">
          <History aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          {past}
        </p>
      ) : null}
      {lead ? <p className="text-sm/6 font-medium text-pretty text-pass-ink">{lead}</p> : null}
      <div className="flex flex-col gap-1">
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
      <div className="flex flex-col gap-2">
        <p className="font-mono text-[11px]/5 tracking-[0.02em] text-subtle">{t.deck.likeTitle}</p>
        <ul className="flex flex-wrap gap-1.5">
          {likeParts(job, t).map((like) => (
            <li key={like.kind}>
              <button
                type="button"
                aria-pressed={liked.has(like.kind)}
                onClick={() => onLike(like)}
                className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-[length:var(--text-13,0.8125rem)] text-ink transition-colors hover:border-border-strong aria-pressed:border-fail aria-pressed:bg-fail-soft aria-pressed:text-fail-ink pointer-coarse:min-h-10"
              >
                {liked.has(like.kind) ? <Check aria-hidden className="size-3.5 shrink-0" /> : null}
                <span className="truncate">{likeLabel(like, t)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {job.visa.length > 0 ? (
        <ul className="mt-auto flex flex-col gap-1">
          {job.visa.map((line) => (
            <li
              key={line}
              className="flex gap-2 text-[length:var(--text-13,0.8125rem)]/5 text-muted"
            >
              <Plane aria-hidden className="mt-0.5 size-3.5 shrink-0 text-subtle" />
              {line}
            </li>
          ))}
        </ul>
      ) : null}
      <a
        href={job.url}
        target="_blank"
        rel="noopener"
        onClick={() => onOpen(job)}
        className={cn(
          "inline-flex items-center gap-1 self-start text-sm font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink",
          job.visa.length > 0 ? "" : "mt-auto",
        )}
      >
        {t.deck.openPost}
        <ArrowUpRight aria-hidden className="size-4" />
        <span className="sr-only">{fmt(card.opensPosting, { company: job.company })}</span>
      </a>
    </>
  );
}

function Pick({
  job,
  label,
  likes,
  tailoring,
  logging,
  onTailor,
  onOpenTailored,
  onMarkApplied,
  onOpen,
}: {
  job: MatchedJob;
  label: Label | null;
  likes: readonly JobLike[];
  tailoring: boolean;
  logging: boolean;
  onTailor: (job: MatchedJob) => void;
  onOpenTailored: (job: MatchedJob) => void;
  onMarkApplied: (job: MatchedJob) => void;
  onOpen: (job: MatchedJob) => void;
}) {
  const t = useMessages("jobs");
  const { card } = t;
  const { statuses } = useMessages("applications");
  return (
    <li className="flex flex-col gap-3 px-4 py-4">
      <div className="min-w-0">
        <p className="text-sm/6 font-semibold text-pretty text-ink">{job.title}</p>
        <p className="text-[length:var(--text-13,0.8125rem)]/5 text-muted">{job.company}</p>
        {likes.length > 0 ? (
          <p className="mt-1 text-[length:var(--text-13,0.8125rem)]/5 text-fail-ink">
            {fmt(t.deck.liked, { parts: likes.map((like) => likeLabel(like, t)).join(", ") })}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {label?.tailoredTitle ? (
          <Button size="sm" onClick={() => onOpenTailored(job)}>
            {card.openTailored}
          </Button>
        ) : job.closed ? null : (
          <Button size="sm" loading={tailoring} onClick={() => onTailor(job)}>
            {card.tailor}
          </Button>
        )}
        {label?.applied ? (
          <Link
            href={applicationHref(label.applied.id)}
            className={buttonClasses({ variant: "ghost", size: "sm", className: "text-muted" })}
          >
            <StatusIcon status={label.applied.status} />
            {statuses[label.applied.status]}
            <span className="sr-only">{card.openApplication}</span>
          </Link>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            loading={logging}
            onClick={() => onMarkApplied(job)}
          >
            {card.markApplied}
          </Button>
        )}
        <a
          href={job.url}
          target="_blank"
          rel="noopener"
          onClick={() => onOpen(job)}
          className={buttonClasses({ variant: "ghost", size: "sm", className: "ml-auto" })}
        >
          {card.openJob}
          <ArrowUpRight aria-hidden />
          <span className="sr-only">{fmt(card.opensPosting, { company: job.company })}</span>
        </a>
      </div>
    </li>
  );
}
