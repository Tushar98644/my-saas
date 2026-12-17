"use client";

import {
  ArrowUpRight,
  BatteryFull,
  Check,
  Flame,
  Heart,
  History,
  Info,
  MapPin,
  Plane,
  Signal,
  Star,
  Wifi,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useTryProLabel } from "@/components/account/pro-tools";
import { openUpgradePrompt } from "@/components/account/upgrade-prompt";
import { Otto } from "@/components/mascot/otto";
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
import type { PointKind, PointsSummary } from "@/lib/points/types";
import { cn } from "@/lib/utils";
import { StatusIcon } from "../applications/status-menu";
import { MatchBadge } from "./job-card";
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
  // The streak, null until read (the page shows it at its top right).
  points?: PointsSummary | null;
  // A step that earns points, so the count moves at once.
  onEarn?: (kind: PointKind) => void;
  // Free: a right swipe, kept in this browser but noted for the ranking and points.
  onPick?: (job: MatchedJob) => void;
  // The first ♥ on a job.
  onLike?: (job: MatchedJob) => void;
  // Shown first beside the phone: the page's filters card.
  side?: ReactNode;
  // In a page that sets its own height (the home page's sample): a fixed screen, not one sized to the window.
  embed?: boolean;
  // What the screen says when the deck is done, in place of the matches' own ending.
  done?: ReactNode;
};

// How far a card is dragged before letting go sends it.
const THRESHOLD = 110;
// A drag shorter than this is a tap, so links on the card still work.
const SLOP = 8;
const LEAVE_MS = 200;
const PICKS_KEPT = 100;
// Most skills drawn as segments on the card's meter.
const SEGMENTS = 10;
// Soft paper tints, one per company, so each card looks like its own.
const TINTS = ["#edf2ec", "#f3eee4", "#eceff3", "#f4ebe8", "#eaf0ee", "#f1eef3"];

function tintOf(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TINTS[hash % TINTS.length] ?? TINTS[0]!;
}

// Free can't save jobs (a Pro tool), so a right swipe on Free is kept in this browser as a pick.
export const picksKey = (userId: string) => `otto-deck-picks-v1:${userId}`;
// The "It's a fit" moment shows once, on the first strong match kept; after that the picks' own Tailor buttons do.
const fitSeenKey = (userId: string) => `otto-deck-fit-seen-v1:${userId}`;

export function readPicks(userId: string): string[] {
  const parsed = readJsonItem(picksKey(userId));
  return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
}

function keepPicks(userId: string, ids: readonly string[]): void {
  writeItem(picksKey(userId), JSON.stringify(ids.slice(-PICKS_KEPT)));
}

// The phone's clock, in the page's time.
function clockOf(now: number): string {
  const date = new Date(now);
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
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

const noChange = () => () => {};
const onClient = () => true;
const onServer = () => false;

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
  points = null,
  onEarn,
  onPick,
  onLike,
  side,
  embed = false,
  done: doneScreen,
}: JobDeckProps) {
  const t = useMessages("jobs");
  const { deck: d } = t;
  const format = useFormat();
  // What this browser kept (picks, likes, the streak) is read only once on the client, so the server's HTML matches.
  const mounted = useSyncExternalStore(noChange, onClient, onServer);
  const [pickState, setPicks] = useState<string[] | null>(null);
  const picks = pickState ?? (free && mounted ? readPicks(userId) : []);
  const [passed, setPassed] = useState<ReadonlySet<string>>(() => new Set());
  const [asking, setAsking] = useState<MatchedJob | null>(null);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState("");
  const [likes, setLikes] = useState<Record<string, JobLike[]>>({});
  // The last job kept, so one tap can take it back.
  const [kept, setKept] = useState<string | null>(null);
  // A strong match just kept: the moment to offer its tailored resume.
  const [fit, setFit] = useState<MatchedJob | null>(null);
  const streak = points?.streak ?? 0;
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
  const likesOf = (job: MatchedJob) => likes[job.url] ?? (mounted ? readLikes(job.url) : []);

  function toggleLike(target: MatchedJob, like: JobLike) {
    const current = likesOf(target);
    const next = current.some((item) => item.kind === like.kind)
      ? current.filter((item) => item.kind !== like.kind)
      : [...current, like];
    setLikes((all) => ({ ...all, [target.url]: next }));
    keepLikes(target.url, next);
    if (current.length === 0 && next.length > 0) {
      onLike?.(target);
      onEarn?.("like");
    }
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

  function send(direction: "left" | "right") {
    if (!job || leaving) return;
    const target = job;
    navigator.vibrate?.(8);
    const finish = () => {
      setLeaving(null);
      setDx(0);
      if (direction === "left") {
        setAsking(target);
        return;
      }
      setKept(target.id);
      onEarn?.("swipe");
      if (target.match.label === "strong" && readJsonItem(fitSeenKey(userId)) !== true) {
        writeItem(fitSeenKey(userId), "true");
        setFit(target);
      }
      if (free) {
        onPick?.(target);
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
    onEarn?.("swipe");
    setPassed((current) => new Set(current).add(asking.id));
    setStatus(fmt(d.passed, { company: asking.company }));
    setAsking(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (fit && event.key === "Escape") {
      setFit(null);
      return;
    }
    if (asking || fit || event.altKey || event.ctrlKey || event.metaKey) return;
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

  const learnedLine = learned
    ? fmt(d.learned, {
        items: format.list([
          ...learned.levels.map((level) => d.levelNames[level]),
          ...learned.places,
          ...learned.roles.map((role) => role.name),
        ]),
      })
    : null;
  const clock = mounted ? clockOf(now) : "";

  const next = deck[1] ?? null;
  const screen = "absolute inset-0 overflow-hidden rounded-[28px] lg:rounded-[2.9rem]";

  return (
    <div className="grid gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start lg:gap-10">
      {/* On wide screens the deck sits in a black phone; on a phone, the screen is the phone. */}
      <div className="relative mx-auto w-full max-w-[25rem] lg:mx-0 lg:w-[24rem] lg:max-w-none lg:rounded-[3.55rem] lg:bg-[#0c0c0d] lg:p-[0.65rem] lg:shadow-[0_0_0_1px_#2b2b2e,inset_0_0_0_1.5px_#3c3c40,0_50px_100px_-40px_rgba(15,23,20,0.6)]">
        <span
          aria-hidden
          className="absolute top-[7.5rem] -left-[3px] hidden h-8 w-[3px] rounded-l-sm bg-[#1d1d20] lg:block"
        />
        <span
          aria-hidden
          className="absolute top-[10.5rem] -left-[3px] hidden h-14 w-[3px] rounded-l-sm bg-[#1d1d20] lg:block"
        />
        <span
          aria-hidden
          className="absolute top-[14.5rem] -left-[3px] hidden h-14 w-[3px] rounded-l-sm bg-[#1d1d20] lg:block"
        />
        <span
          aria-hidden
          className="absolute top-[12rem] -right-[3px] hidden h-20 w-[3px] rounded-r-sm bg-[#1d1d20] lg:block"
        />
        <section
          aria-labelledby={titleId}
          onKeyDown={onKeyDown}
          className={cn(
            "relative rounded-[28px] bg-(--surface-2) lg:rounded-[2.9rem]",
            embed
              ? "h-[34rem]"
              : "h-[calc(100dvh-7rem)] min-h-[34rem] lg:h-[min(46rem,calc(100dvh-8.5rem))]",
          )}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 z-30 hidden h-12 items-center justify-between px-8 pt-1 text-[13px] font-semibold text-ink tabular-nums lg:flex"
          >
            <span className="w-14">{clock}</span>
            <span className="h-[1.75rem] w-[6.3rem] rounded-full bg-black" />
            <span className="flex w-14 items-center justify-end gap-1">
              <Signal className="size-3.5" strokeWidth={2.5} />
              <Wifi className="size-3.5" strokeWidth={2.5} />
              <BatteryFull className="size-4" strokeWidth={2} />
            </span>
          </div>
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-2 left-1/2 z-30 hidden h-[5px] w-32 -translate-x-1/2 rounded-full bg-ink/85 lg:block"
          />

          {asking ? (
            <div className={screen}>
              <PassQuestion job={asking} onPick={pass} onCancel={() => setAsking(null)} />
            </div>
          ) : fit ? (
            <div className={screen}>
              <FitMoment
                job={fit}
                tailoring={tailoringId === fit.id}
                tailored={Boolean(labels.get(fit.id)?.tailoredTitle)}
                onTailor={() => {
                  onTailor(fit);
                  setFit(null);
                }}
                onClose={() => setFit(null)}
              />
            </div>
          ) : job ? (
            <>
              {next ? (
                <div
                  aria-hidden
                  inert
                  style={{
                    transform: `scale(${0.93 + 0.07 * Math.abs(lean)})`,
                    transition: dragging ? "none" : `transform ${LEAVE_MS}ms ease`,
                  }}
                  className={cn(screen, "bg-surface")}
                >
                  <Card
                    job={next}
                    topPick={false}
                    now={now}
                    titleId={`${titleId}-next`}
                    liked={new Set(likesOf(next).map((like) => like.kind))}
                    onLike={() => {}}
                    onOpen={onOpen}
                  />
                </div>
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
                className={cn(
                  screen,
                  "z-10 flex cursor-grab touch-pan-y flex-col bg-surface shadow-[0_0_0_1px_var(--line),0_22px_44px_-22px_rgba(15,23,20,0.35)] select-none active:cursor-grabbing motion-safe:animate-deck-in lg:shadow-none",
                )}
              >
                <Stamp shown={lean} label={d.stampYes} side="right" />
                <Stamp shown={-lean} label={d.stampNo} side="left" />
                <Card
                  job={job}
                  topPick={jobs[0]?.id === job.id && job.match.label === "strong"}
                  now={now}
                  titleId={`${titleId}-${job.id}`}
                  liked={new Set(likesOf(job).map((like) => like.kind))}
                  onLike={(like) => toggleLike(job, like)}
                  onOpen={onOpen}
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-surface via-surface/90 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-start justify-center gap-12 pb-6 lg:pb-8">
                  <button
                    type="button"
                    onClick={() => send("left")}
                    aria-label={fmt(d.passOn, { title: job.title })}
                    className="group flex flex-col items-center gap-1.5 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
                    <span className="flex size-16 items-center justify-center rounded-full bg-surface text-fail shadow-[0_0_0_1px_var(--line),0_10px_24px_-12px_rgba(15,23,20,0.35)] transition-[background-color,transform] group-hover:bg-fail-soft group-active:scale-95">
                      <X aria-hidden className="size-7" strokeWidth={2.25} />
                    </span>
                    <span className="text-[length:var(--text-13,0.8125rem)] font-medium text-muted group-hover:text-ink">
                      {d.passButton}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => send("right")}
                    aria-label={fmt(free ? d.pickOf : d.saveOf, { title: job.title })}
                    className="group flex flex-col items-center gap-1.5 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
                    <span className="flex size-16 items-center justify-center rounded-full bg-primary text-white shadow-[0_12px_26px_-10px_rgba(14,59,46,0.6)] transition-transform group-hover:scale-[1.05] group-active:scale-95 motion-reduce:group-hover:scale-100">
                      <Check aria-hidden className="size-7" strokeWidth={2.5} />
                    </span>
                    <span className="text-[length:var(--text-13,0.8125rem)] font-medium text-ink">
                      {free ? d.pickButton : d.saveButton}
                    </span>
                  </button>
                </div>
              </article>
            </>
          ) : (
            <div
              className={cn(
                screen,
                "flex flex-col items-start justify-center gap-3 bg-surface px-7 shadow-[0_0_0_1px_var(--line)] lg:shadow-none",
              )}
            >
              {doneScreen ?? (
                <>
                  <p className="font-mono text-xs/5 text-fail-ink">{d.doneLabel}</p>
                  <p className="text-xl/7 font-semibold text-pretty text-ink">
                    {free ? d.freeDone : morePages ? d.pageDone : d.allDone}
                  </p>
                  <p className="text-sm/6 text-muted">
                    {free
                      ? hidden > 0
                        ? format.plural(d.freeHidden, hidden)
                        : d.freeMore
                      : d.tomorrow}
                  </p>
                  {streak ? (
                    <p className="flex items-center gap-1.5 text-sm/6 font-medium text-fail-ink">
                      <Flame aria-hidden className="size-4" />
                      {format.plural(d.keepStreak, streak)}
                    </p>
                  ) : null}
                  {free ? <TryProButton /> : null}
                  {!free && morePages ? (
                    <Button size="sm" onClick={onNext}>
                      {d.next}
                    </Button>
                  ) : null}
                </>
              )}
            </div>
          )}
          <p aria-live="polite" className="sr-only">
            {status}
          </p>
        </section>
      </div>

      {/* As tall as the phone on wide screens, so a long list of picks scrolls in its box, not down the page. */}
      <div
        className={cn(
          "flex min-w-0 flex-col gap-8",
          embed ? "lg:h-[35.3rem]" : "lg:h-[min(47.3rem,calc(100dvh-7.2rem))]",
        )}
      >
        {side}
        <div className="flex shrink-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 id={titleId} className="text-xl/7 font-semibold tracking-[-0.01em] text-ink">
              {d.phoneTitle}
            </h2>
            {job ? (
              <span className="font-mono text-xs/5 text-muted tabular-nums">
                {format.plural(d.left, deck.length)}
              </span>
            ) : null}
          </div>
          {total > 0 ? (
            <div aria-hidden className="h-1 max-w-sm overflow-hidden rounded-full bg-(--surface-3)">
              <div
                className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-300"
                style={{ width: `${Math.round((done / total) * 100)}%` }}
              />
            </div>
          ) : null}
          {status ? (
            <p className="flex flex-wrap items-center gap-x-2 text-sm/6 text-ink">
              {status}
              {kept ? (
                <button type="button" onClick={undo} className={TEXT_BUTTON}>
                  {d.undo}
                </button>
              ) : null}
            </p>
          ) : null}
          <div className="flex max-w-prose flex-col gap-2 text-sm/6 text-pretty text-muted">
            <p>{d.likeTitle}</p>
            {learnedLine ? <p className="text-fail-ink">{learnedLine}</p> : null}
          </div>
        </div>
        <section
          aria-labelledby={`${titleId}-picks`}
          className="flex min-h-0 flex-col gap-3 lg:flex-1"
        >
          <h2 id={`${titleId}-picks`} className="text-base/6 font-semibold text-ink">
            {chosen.length > 0
              ? fmt(d.picks, { count: format.number(chosen.length) })
              : d.picksNone}
          </h2>
          {chosen.length === 0 ? (
            <p className="max-w-prose text-sm/6 text-muted">
              {free ? d.picksHintFree : d.picksHint}
            </p>
          ) : (
            <ul className="flex max-h-[32rem] min-h-0 flex-col divide-y divide-border overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface lg:max-h-none lg:flex-1">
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
    </div>
  );
}

// Its own part, so only Free's ending reads the plan (the home page's sample never does).
function TryProButton() {
  const tryPro = useTryProLabel();
  return (
    <Button size="sm" onClick={() => openUpgradePrompt("jobs")}>
      {tryPro}
    </Button>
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
      className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto bg-surface px-6 pt-7 pb-8 motion-safe:animate-fade-in lg:pt-16 lg:pb-10"
    >
      <div className="flex flex-col gap-1">
        <p className="font-mono text-xs/5 text-fail-ink">{t.deck.passTitle}</p>
        <p className="text-base/6 font-semibold text-pretty text-ink">{job.title}</p>
        <p className="text-[length:var(--text-13,0.8125rem)]/5 text-muted">{job.company}</p>
      </div>
      <p className="text-sm/6 font-medium text-ink">{notFit.question}</p>
      <div className="grid gap-2">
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
        "pointer-events-none absolute top-5 z-20 rounded-lg border-2 px-2.5 py-1 font-mono text-sm/5 font-medium lg:top-16",
        side === "right"
          ? "right-5 rotate-6 border-primary text-primary"
          : "left-5 -rotate-6 border-fail text-fail",
      )}
    >
      {label}
    </span>
  );
}

function HeartButton({
  pressed,
  label,
  onClick,
  className,
}: {
  pressed: boolean;
  label: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-subtle shadow-[0_0_0_1px_var(--line),0_4px_10px_-6px_rgba(15,23,20,0.3)] transition-[color,background-color,transform] hover:text-fail active:scale-90 aria-pressed:bg-fail-soft aria-pressed:text-fail pointer-coarse:size-11",
        className,
      )}
    >
      <Heart aria-hidden className={cn("size-[18px]", pressed && "fill-current")} strokeWidth={2} />
    </button>
  );
}

function Card({
  job,
  topPick,
  now,
  titleId,
  liked,
  onLike,
  onOpen,
}: {
  job: MatchedJob;
  topPick: boolean;
  now: number;
  titleId: string;
  liked: ReadonlySet<JobLikeKind>;
  onLike: (like: JobLike) => void;
  onOpen: (job: MatchedJob) => void;
}) {
  const t = useMessages("jobs");
  const { card, deck: d } = t;
  const format = useFormat();
  const posted = postedLabel(job.postedAt, now, t, format);
  const place = placeParts(job, t).join(" · ");
  const why = matchLead(job.match, card.notFound) ?? job.match.reason;
  const past = historyLabel(job.history, now, t, format);
  const parts = new Map(likeParts(job, t).map((part) => [part.kind, part]));
  const have = job.match.found.length;
  const asked = have + job.match.missing.length;
  const heart = (kind: JobLikeKind, className?: string) => {
    const part = parts.get(kind);
    return part ? (
      <HeartButton
        pressed={liked.has(kind)}
        label={d.likeAria[kind]}
        onClick={() => onLike(part)}
        className={className}
      />
    ) : null;
  };
  return (
    <div className="flex h-full flex-col overflow-y-auto overscroll-contain">
      <div
        className="relative h-36 shrink-0 lg:h-44"
        style={{
          backgroundColor: tintOf(job.company),
          backgroundImage: "radial-gradient(rgba(15, 23, 20, 0.08) 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
      >
        <div className="absolute top-4 right-16 left-5 flex flex-col items-start gap-1.5 lg:top-14">
          <div className="flex flex-wrap items-center gap-2">
            <MatchBadge match={job.match} />
            {posted ? (
              <span className="rounded-md bg-surface/80 px-1.5 font-mono text-xs/5 text-muted">
                {posted}
              </span>
            ) : null}
          </div>
          {topPick ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-xs/5 font-medium text-fail-ink shadow-[0_0_0_1px_var(--line)]">
              <Star aria-hidden className="size-3 fill-current" />
              {d.topPick}
            </span>
          ) : null}
        </div>
        <span
          aria-hidden
          className="absolute -bottom-7 left-5 flex size-16 items-center justify-center rounded-2xl bg-surface font-mono text-2xl font-medium text-ink uppercase shadow-[0_0_0_1px_var(--line),0_8px_18px_-10px_rgba(15,23,20,0.35)]"
        >
          {Array.from(job.company.trim())[0] ?? "?"}
        </span>
        {heart("company", "absolute right-4 bottom-3")}
      </div>

      <div className="flex flex-1 flex-col gap-3.5 px-5 pt-10 pb-40">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h3
              id={titleId}
              className="text-2xl/8 font-semibold tracking-[-0.015em] text-pretty text-ink"
            >
              {job.title}
            </h3>
            <p className="text-[15px]/6 font-medium text-muted">{job.company}</p>
          </div>
          {heart("role")}
        </div>

        {past ? (
          <p className="flex gap-2 font-mono text-xs/5 text-fail-ink">
            <History aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {past}
          </p>
        ) : null}

        <section className="relative flex flex-col gap-1 rounded-2xl bg-(--surface-2) px-4 py-3.5 pr-14">
          <p className="font-mono text-[11px]/5 tracking-[0.06em] text-subtle uppercase">
            {d.whyLabel}
          </p>
          {why ? <p className="text-[15px]/6 font-medium text-pretty text-ink">{why}</p> : null}
          {asked > 0 ? (
            <>
              <div aria-hidden className="mt-2 flex gap-1">
                {Array.from({ length: Math.min(asked, SEGMENTS) }, (_, index) => (
                  <span
                    key={index}
                    className={cn(
                      "h-1.5 flex-1 rounded-full",
                      index < Math.round((have / asked) * Math.min(asked, SEGMENTS))
                        ? "bg-primary"
                        : "bg-(--surface-3)",
                    )}
                  />
                ))}
              </div>
              <p className="mt-1 text-[length:var(--text-13,0.8125rem)]/5 text-pretty text-muted">
                {fmt(d.skillsHave, { have: format.number(have), total: format.number(asked) })}
                {job.match.missing.length > 0
                  ? ` ${fmt(d.missingList, { items: format.list(job.match.missing.slice(0, 3)) })}`
                  : ""}
              </p>
            </>
          ) : null}
          {heart("skills", "absolute top-3 right-3")}
        </section>

        {place || job.visa.length > 0 ? (
          <section className="relative flex flex-col gap-1.5 rounded-2xl bg-(--surface-2) px-4 py-3.5 pr-14">
            <p className="font-mono text-[11px]/5 tracking-[0.06em] text-subtle uppercase">
              {d.whereLabel}
            </p>
            {place ? (
              <p className="flex gap-2 text-[15px]/6 font-medium text-ink">
                <MapPin aria-hidden className="mt-1 size-4 shrink-0 text-subtle" />
                {place}
              </p>
            ) : null}
            {job.visa.map((line) => (
              <p
                key={line}
                className="flex gap-2 text-[length:var(--text-13,0.8125rem)]/5 text-muted"
              >
                <Plane aria-hidden className="mt-0.5 size-3.5 shrink-0 text-subtle" />
                {line}
              </p>
            ))}
            {heart("place", "absolute top-3 right-3")}
          </section>
        ) : null}

        {job.match.notes.map((note) => (
          <p key={note} className="flex gap-2 text-sm/6 text-pretty text-muted">
            <Info aria-hidden className="mt-1 size-3.5 shrink-0 text-subtle" />
            {note}
          </p>
        ))}

        <a
          href={job.url}
          target="_blank"
          rel="noopener"
          onClick={() => onOpen(job)}
          className="mt-auto inline-flex items-center gap-1 self-start pt-1 text-sm font-medium text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink"
        >
          {d.openPost}
          <ArrowUpRight aria-hidden className="size-4" />
          <span className="sr-only">{fmt(card.opensPosting, { company: job.company })}</span>
        </a>
      </div>
    </div>
  );
}

// Right after a strong match is kept: a cheer, and its tailored resume one tap away.
function FitMoment({
  job,
  tailoring,
  tailored,
  onTailor,
  onClose,
}: {
  job: MatchedJob;
  tailoring: boolean;
  tailored: boolean;
  onTailor: () => void;
  onClose: () => void;
}) {
  const t = useMessages("jobs");
  const { deck: d } = t;
  const format = useFormat();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
  }, []);
  const have = job.match.found.length;
  const total = have + job.match.missing.length;
  return (
    <div
      role="group"
      aria-label={d.fitTitle}
      className={cn(
        "relative flex h-full flex-col items-center justify-center gap-3 overflow-hidden px-6 text-center motion-safe:animate-pop",
      )}
      style={{
        backgroundColor: tintOf(job.company),
        backgroundImage: "radial-gradient(rgba(15, 23, 20, 0.08) 1px, transparent 1px)",
        backgroundSize: "14px 14px",
      }}
    >
      <Otto pose="cheer" size={128} />
      <p className="text-3xl/9 font-semibold tracking-[-0.02em] text-ink">{d.fitTitle}</p>
      <p className="max-w-xs text-[15px]/6 text-pretty text-muted">
        <span className="font-medium text-ink">{job.title}</span> · {job.company}
      </p>
      {total > 0 ? (
        <p className="max-w-xs text-[15px]/6 text-pretty text-ink">
          {fmt(d.fitBody, {
            have: format.number(have),
            total: format.number(total),
            company: job.company,
          })}
        </p>
      ) : null}
      <div className="mt-3 flex w-full max-w-xs flex-col gap-2">
        {tailored ? null : (
          <Button ref={first} loading={tailoring} onClick={onTailor}>
            {fmt(d.tailorNow, { company: job.company })}
          </Button>
        )}
        <Button ref={tailored ? first : undefined} variant="ghost" onClick={onClose}>
          {d.fitKeep}
        </Button>
      </div>
    </div>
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
