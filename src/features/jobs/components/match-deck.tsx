"use client";

import {
  Banknote,
  BookOpen,
  BriefcaseBusiness,
  ChartNoAxesColumnIncreasing,
  Check,
  Ellipsis,
  ExternalLink,
  FileText,
  Heart,
  History,
  Info,
  MapPin,
  Plane,
  X,
} from "lucide-react";
import { ViewLink } from "@/features/dashboard/components/view-link";
import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from "react";
import { openUpgradePrompt } from "@/features/account/components/upgrade/upgrade-prompt";
import { Logo } from "@/features/board/components/ui/logo";
import { Otto } from "@/components/mascot/otto";
import { Button, buttonClasses } from "@/components/ui/button";
import { Menu, type MenuEntry } from "@/components/ui/menu";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { JobLike, JobLikeKind } from "@/lib/api/types";
import { applicationHref } from "@/features/applications/lib/thread";
import type { JobFacts } from "@/features/board/lib/facts";
import { NOT_FIT_REASONS, type MatchedJob, type NotFitReason } from "@/features/jobs/lib/types";
import { cn } from "@/lib/utils";
import { StatusIcon } from "@/features/applications/components/status-menu";
import type { JobsMessages } from "@/features/dashboard/components/i18n";
import { stageHref } from "@/features/dashboard/components/my-jobs-stage";
import { ApplyButton } from "./apply-button";
import { FitTag, fitPaint } from "./fit-tag";
import { TEXT_BUTTON } from "./job-filters";
import { JobReader } from "./job-reader";
import { LEAVE_MS, likeParts, useDeck, type DeckLabel, type DeckProps } from "./use-deck";
import { payLine, useJobFacts } from "./use-job-facts";
import { historyLabel, matchLead, placeOnly, postedLabel } from "./view";

// My jobs' matches as real cards: the one being decided on, what's next and the person's picks beside it. Its
// state is kept in use-deck.ts.

// Most jobs drawn as steps beside "Job 3 of 11".
const STEPS = 12;
// The card is read in seconds: a few skills of each kind, and the rest wait in the job itself.
const SKILLS = 3;
const NEXT_SHOWN = 5;

const CARD = "relative rounded-2xl border border-border bg-white";
const HEAD = "font-sans text-[15px]/6 font-semibold text-ink";
const TITLE = "mt-1 text-[22px]/[1.2] text-balance text-ink max-md:text-[20px]";
const SETTLE = "animate-settle motion-reduce:animate-none";
const MOMENT = cn(CARD, SETTLE, "flex flex-col items-center px-6 pt-8 pb-7.5 text-center");
const MOMENT_TEXT = "mt-1.5 max-w-[46ch] text-[14.5px]/[1.5] text-pretty text-muted";
const SKILL_ROWS = "grid content-start gap-[9px]";
const NOTE =
  "flex gap-[7px] text-[13.5px]/5 text-muted [&>svg]:mt-[3px] [&>svg]:size-3.5 [&>svg]:flex-none [&>svg]:text-subtle";
const PICK_LOGO = "size-8.5 rounded-[9px] text-[14px] [&_img]:size-6.5";

// How far across a card starts to fade, so it never covers the list beside it.
const FADE_FROM = 160;
const fadeOf = (offset: number) =>
  1 - Math.min(1, Math.max(0, (Math.abs(offset) - FADE_FROM) / 320));

export function MatchDeck({
  jobs,
  now,
  free,
  userId,
  labels,
  returned = null,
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
  onPick,
}: DeckProps) {
  const t = useMessages("jobs");
  const { cards, deck: d, card } = t;
  const format = useFormat();
  const titleId = useId();
  const deck = useDeck({ jobs, free, userId, labels, returned, onSave, onPass, onPick });
  const { job, next, chosen, asking, fit, offset, lean, dragging } = deck;
  const [reading, setReading] = useState<MatchedJob | null>(null);
  const { factsOf, logoOf } = useJobFacts(
    jobs.map(({ id }) => id),
    jobs.map(({ company }) => company),
  );
  // The job being asked about still counts, so the line above never jumps.
  const total = deck.total + (asking ? 1 : 0);
  const done = deck.total - deck.deck.length;
  const upNext = deck.deck.slice(1, 1 + NEXT_SHOWN);

  // The arrow keys work anywhere on the page, not only inside the card, unless something else is open or being typed in.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || document.querySelector("dialog[open], :popover-open")) return;
    if (target.closest("[role='menu'], [role='slider'], [contenteditable='true']")) return;
    deck.onKeyDown(event);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  // A decided card, its question or the fit moment leaves the page with the focus on it, so the card that comes next
  // takes it: the keyboard never starts over.
  const topRef = useRef<HTMLElement>(null);
  const shown = asking || fit ? null : job?.id;
  const seen = useRef(shown);
  useEffect(() => {
    if (seen.current === shown) return;
    seen.current = shown;
    if (shown && document.activeElement === document.body)
      topRef.current?.focus({ preventScroll: true });
  }, [shown]);

  // The picks scroll inside their own box, so a job just kept is brought into view there; the page itself stays put.
  const picksRef = useRef<HTMLUListElement>(null);
  const chosenIds = chosen.map(({ id }) => id).join(" ");
  const before = useRef<string | null>(null);
  useEffect(() => {
    const had = before.current?.split(" ");
    before.current = chosenIds;
    const list = picksRef.current;
    const added = had && chosenIds.split(" ").find((id) => id && !had.includes(id));
    const row = added && list?.querySelector<HTMLElement>(`[data-pick="${CSS.escape(added)}"]`);
    if (row && list) list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
  }, [chosenIds]);
  // Back from tailoring one of the picks: it's shown where it waits.
  useEffect(() => {
    const row =
      returned &&
      picksRef.current?.querySelector<HTMLElement>(`[data-pick="${CSS.escape(returned)}"]`);
    if (row) row.scrollIntoView({ block: "center" });
  }, [returned]);

  const logoFor = (target: MatchedJob) => factsOf(target.id)?.logo ?? logoOf(target.company);
  const tailorButton = (
    target: MatchedJob,
    variant: "primary" | "secondary" = "secondary",
    short = false,
  ) =>
    labels.get(target.id)?.tailoredTitle ? (
      <Button variant={variant} size="sm" onClick={() => onOpenTailored(target)}>
        {card.openTailored}
      </Button>
    ) : (
      <Button
        variant={variant}
        size="sm"
        loading={tailoringId === target.id}
        onClick={() => onTailor(target)}
        aria-label={short ? `${card.tailor}: ${target.title}` : undefined}
      >
        {short ? cards.tailorShort : card.tailor}
      </Button>
    );
  const hasResume = (target: MatchedJob) => Boolean(labels.get(target.id)?.tailoredTitle);
  const applyButton = (target: MatchedJob) => (
    <ApplyButton job={target} free={free} onOpen={onOpen} />
  );
  // With its resume ready, a job opens where that resume is taken and sent. On Free the employer's link is Pro's, so
  // there the button names the resume.
  const goButton = (target: MatchedJob, variant: "primary" | "secondary", short = false) => {
    const words = free ? (short ? cards.resume : card.openTailored) : cards.apply;
    return (
      <Button
        variant={variant}
        size="sm"
        onClick={() => onOpenTailored(target)}
        aria-label={`${words}: ${target.title}`}
      >
        {words}
      </Button>
    );
  };

  const learnedLine = learned
    ? fmt(d.learned, {
        items: format.list([
          ...learned.levels.map((level) => d.levelNames[level]),
          ...learned.places,
          ...learned.roles.map((role) => role.name),
        ]),
      })
    : null;

  return (
    <div className="-mx-2 grid grid-cols-[minmax(0,1fr)_332px] items-start gap-6 overflow-x-clip px-2 max-wide:grid-cols-[minmax(0,1fr)] max-wide:gap-5">
      <section aria-labelledby={titleId} className="min-w-0">
        <div className="mb-2.5 flex min-h-6 flex-wrap items-center gap-x-3.5 gap-y-1.5">
          <h2 id={titleId} className={cn(HEAD, "tabular-nums")}>
            {job || asking || fit
              ? fmt(cards.progress, {
                  n: format.number(Math.min(total, done + 1 - (fit ? 1 : 0))),
                  total: format.number(total),
                })
              : d.phoneTitle}
          </h2>
          <span aria-hidden className="flex gap-[5px]">
            {total <= STEPS
              ? Array.from({ length: total }, (_, i) => (
                  <i
                    key={i}
                    className={cn(
                      "h-[5px] w-[22px] rounded-[3px] transition-colors duration-200 max-md:w-4",
                      i < done ? "bg-pen-600" : "bg-[#dcdde6]",
                    )}
                  />
                ))
              : null}
          </span>
          {deck.status ? (
            <p className="ml-auto text-[13.5px]/6 text-muted">
              {deck.status}{" "}
              {deck.kept ? (
                <button type="button" onClick={deck.undo} className={TEXT_BUTTON}>
                  {d.undo}
                </button>
              ) : null}
            </p>
          ) : job && !fit && done === 0 ? (
            <p className="ml-auto text-[13px]/6 text-subtle max-md:hidden">{cards.hint}</p>
          ) : null}
        </div>
        <p aria-live="polite" className="sr-only">
          {deck.status}
        </p>

        <div className="relative pb-2.5">
          {asking ? (
            <WhyNot job={asking} onPick={deck.pass} onCancel={deck.cancelAsk} />
          ) : fit ? (
            <FitMoment
              job={fit}
              tailor={
                labels.get(fit.id)?.tailoredTitle
                  ? null
                  : {
                      busy: tailoringId === fit.id,
                      start: () => {
                        onTailor(fit);
                        deck.closeFit();
                      },
                    }
              }
              onClose={deck.closeFit}
            />
          ) : job ? (
            <>
              {next ? (
                <div
                  aria-hidden
                  inert
                  className={cn(
                    CARD,
                    "absolute inset-x-0 top-0 bottom-2.5 origin-bottom overflow-clip",
                    fitPaint(next.match),
                  )}
                  style={{
                    transform: `translateY(${8 - 8 * Math.abs(lean)}px) scale(${0.975 + 0.025 * Math.abs(lean)})`,
                    transition: dragging ? "none" : `transform ${LEAVE_MS}ms ease`,
                  }}
                >
                  <Face job={next} now={now} facts={factsOf(next.id)} logo={logoFor(next)} />
                </div>
              ) : null}
              <article
                key={job.id}
                ref={topRef}
                tabIndex={-1}
                aria-labelledby={`${titleId}-${job.id}`}
                {...deck.drag}
                className={cn(
                  CARD,
                  SETTLE,
                  "z-1 flex min-h-[318px] cursor-grab touch-pan-y flex-col overflow-clip will-change-transform select-none focus:outline-none active:cursor-grabbing",
                  fitPaint(job.match),
                )}
                style={{
                  transform: offset === 0 ? undefined : `translateX(${offset}px)`,
                  opacity: fadeOf(offset),
                  transition: dragging
                    ? "none"
                    : `transform ${LEAVE_MS}ms ease, opacity ${LEAVE_MS}ms ease`,
                }}
              >
                <Lean shown={lean} yes={free ? cards.like : cards.save} no={cards.notForMe} />
                {hasResume(job) ? (
                  <p className="mx-6.5 mt-4 flex items-center gap-2 rounded-[10px] bg-wash px-3 py-[7px] text-[13.5px]/5 font-medium text-pen-700 max-md:mx-4 max-md:mt-3.5">
                    <Check aria-hidden className="size-[15px] flex-none stroke-[2.6]" />
                    {cards.ready}
                  </p>
                ) : null}
                <Face
                  job={job}
                  now={now}
                  facts={factsOf(job.id)}
                  logo={logoFor(job)}
                  titleId={`${titleId}-${job.id}`}
                />
                <div className="sticky bottom-0 flex items-center justify-between gap-3 rounded-b-[15px] border-t border-border bg-white px-6.5 py-3 max-md:contents">
                  <div className="flex items-center gap-2 max-md:sticky max-md:bottom-0 max-md:z-1 max-md:order-2 max-md:border-t max-md:border-border max-md:bg-white max-md:px-4 max-md:py-2.5 max-md:*:min-h-[46px]! max-md:*:flex-1!">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => deck.send("left")}
                      aria-label={`${cards.notForMe}: ${job.title}`}
                    >
                      <X aria-hidden className="text-paint-coral" />
                      {cards.notForMe}
                    </Button>
                    <Button
                      size="sm"
                      variant={hasResume(job) ? "secondary" : "primary"}
                      onClick={() => deck.send("right")}
                      aria-label={`${free ? cards.like : cards.save}: ${job.title}`}
                    >
                      <Heart aria-hidden />
                      {free ? cards.like : cards.save}
                    </Button>
                  </div>
                  <div className="flex items-center gap-2 max-md:order-1 max-md:flex-wrap max-md:px-4 max-md:pb-3.5 max-md:*:min-h-11! max-md:*:flex-auto!">
                    <Button variant="ghost" size="sm" onClick={() => setReading(job)}>
                      {cards.read}
                    </Button>
                    {hasResume(job) ? goButton(job, "primary") : tailorButton(job)}
                  </div>
                </div>
              </article>
            </>
          ) : (
            <div className={MOMENT}>
              <Otto pose="cheer" size={112} />
              <h3 data-app-title="" className={cn(TITLE, "mt-4.5")}>
                {free ? d.freeDone : morePages ? d.pageDone : d.allDone}
              </h3>
              <p className={MOMENT_TEXT}>
                {free
                  ? hidden > 0
                    ? format.plural(d.freeHidden, hidden)
                    : d.freeMore
                  : d.tomorrow}
              </p>
              {!free && morePages ? (
                <Button className="mt-5.5" onClick={onNext}>
                  {d.next}
                </Button>
              ) : null}
            </div>
          )}
        </div>
        {learnedLine ? (
          <p className="mt-2 text-[13.5px]/[1.5] text-pretty text-muted">{learnedLine}</p>
        ) : null}
      </section>

      <aside className="relative min-h-[360px] min-w-0 self-stretch max-wide:min-h-0">
        <div className="absolute inset-x-0 top-[34px] bottom-2.5 flex flex-col max-wide:static">
          {upNext.length > 0 && !asking && !fit ? (
            <section
              aria-labelledby={`${titleId}-next`}
              className="absolute inset-x-0 -top-[34px] flex h-6 items-center justify-between gap-3 max-wide:static max-wide:mb-3.5 max-md:hidden"
            >
              <h2 id={`${titleId}-next`} className={HEAD}>
                {cards.upNext}
              </h2>
              <ul className="flex gap-[7px]">
                {upNext.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      title={`${item.title}, ${item.company}`}
                      aria-label={fmt(cards.lookAt, { title: item.title })}
                      onClick={() => deck.bringUp(item.id)}
                      className="block cursor-pointer rounded-[10px] border border-border bg-white p-[3px] transition-colors hover:border-pen-600"
                    >
                      <Logo
                        company={item.company}
                        src={logoFor(item)}
                        className="size-6.5 rounded-[7px] text-[12px] [&_img]:size-5.5"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section
            aria-labelledby={`${titleId}-picks`}
            className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-white"
          >
            <div className="flex items-baseline justify-between gap-3 px-3.5 py-3">
              <h2 id={`${titleId}-picks`} className={HEAD}>
                {chosen.length > 0
                  ? fmt(d.picks, { count: format.number(chosen.length) })
                  : cards.picks}
              </h2>
              {free ? null : (
                <ViewLink
                  href={stageHref("to_apply")}
                  className="text-[13.5px] font-medium text-pen-700 underline-offset-3 hover:underline"
                >
                  {cards.allSaved}
                </ViewLink>
              )}
            </div>
            {chosen.length === 0 ? (
              <p className="px-3.5 pb-3.5 text-[13.5px]/[1.5] text-pretty text-muted">
                {free ? cards.picksEmptyFree : cards.picksEmptyPro}
              </p>
            ) : (
              <ul
                ref={picksRef}
                className="relative [scrollbar-width:thin] [scrollbar-color:#d5d7e0_transparent] overflow-y-auto overscroll-contain border-t border-border max-wide:max-h-[300px]"
              >
                {chosen.map((pick) => (
                  <Pick
                    key={pick.id}
                    job={pick}
                    logo={logoFor(pick)}
                    label={labels.get(pick.id) ?? null}
                    logging={loggingId === pick.id}
                    action={
                      hasResume(pick)
                        ? goButton(pick, "secondary", true)
                        : pick.closed
                          ? null
                          : tailorButton(pick, "secondary", true)
                    }
                    onRead={() => setReading(pick)}
                    onApply={
                      pick.url
                        ? () => {
                            window.open(pick.url, "_blank", "noopener");
                            onOpen(pick);
                          }
                        : free
                          ? () => openUpgradePrompt("jobs")
                          : null
                    }
                    onOpenTailored={() => onOpenTailored(pick)}
                    onMarkApplied={() => onMarkApplied(pick)}
                    onRemove={() => deck.unkeep(pick.id)}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      </aside>

      <JobReader
        job={reading}
        onClose={() => setReading(null)}
        details={reading ? <Details job={reading} now={now} facts={factsOf(reading.id)} /> : null}
        end={
          reading ? (
            <Likes
              job={reading}
              liked={deck.likesOf(reading)}
              onLike={(like) => deck.toggleLike(reading, like)}
            />
          ) : null
        }
        footer={
          reading ? (
            <>
              {applyButton(reading)}
              {tailorButton(reading, "primary")}
            </>
          ) : null
        }
      />
    </div>
  );
}

// What letting go now would do, said while the card moves.
function Lean({ shown, yes, no }: { shown: number; yes: string; no: string }) {
  if (shown === 0) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute top-6 left-1/2 z-2 -translate-x-1/2 rounded-full px-[18px] text-[16px]/10 font-semibold",
        shown > 0 ? "bg-pen-600 text-white" : "bg-paint-coral-soft text-paint-coral-ink",
      )}
      style={{ opacity: Math.min(1, Math.abs(shown) * 1.4) }}
    >
      {shown > 0 ? yes : no}
    </span>
  );
}

function likeLabel(like: JobLike, t: JobsMessages): string {
  if (like.kind === "role") return t.deck.likeRole;
  return like.kind === "skills" ? t.cards.likeSkills : like.text.replace(/\s·\s/g, ", ");
}

function Likes({
  job,
  liked,
  onLike,
}: {
  job: MatchedJob;
  liked: readonly JobLike[];
  onLike: (like: JobLike) => void;
}) {
  const t = useMessages("jobs");
  const on = new Set<JobLikeKind>(liked.map(({ kind }) => kind));
  return (
    <div className="mt-5 border-t border-border pt-4">
      <p className="mb-[7px] text-[13.5px]/5 text-muted">
        <b className="font-semibold text-ink">{t.cards.likeTitle}</b> {t.cards.likeHint}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {likeParts(job, t).map((part) => (
          <button
            key={part.kind}
            type="button"
            aria-pressed={on.has(part.kind)}
            onClick={() => onLike(part)}
            className="group inline-flex min-h-[30px] max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-border-control bg-white pr-3 pl-2.5 text-[13.5px] font-medium text-ink transition-colors hover:border-paint-pink aria-pressed:border-paint-pink aria-pressed:bg-paint-pink-soft aria-pressed:text-paint-pink-ink max-md:min-h-10"
          >
            <Heart
              aria-hidden
              className="size-3.5 flex-none text-subtle group-aria-pressed:fill-paint-coral group-aria-pressed:text-paint-coral"
            />
            <span className="truncate">{likeLabel(part, t)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// What a job's post says in single words, for the card's one line and for the table above the post.
function useJobWords(job: MatchedJob, facts: JobFacts | null) {
  const t = useMessages("jobs");
  const shared = useMessages("jobsShared");
  const workplace =
    facts?.workplace ??
    (job.remote ? "remote" : /\bhybrid\b/i.test(job.location) ? "hybrid" : null);
  return {
    pay: payLine(facts?.pay ?? null, t),
    workplace: workplace ? t.cards[workplace] : null,
    // The first place and how many more; the dialog names them all under its title.
    place: placeOnly({
      location: job.location,
      morePlaces: job.otherPlaces.length + job.morePlaces,
    }),
    level: job.seniority ? shared.levels[job.seniority] : null,
    type: job.employmentType ? t.card.employment[job.employmentType] : null,
  };
}

// The card's face, read in a few seconds: which job, its facts in one line, a ring for the fit and the skills behind it.
function Face({
  job,
  now,
  facts,
  logo,
  titleId,
}: {
  job: MatchedJob;
  now: number;
  facts: JobFacts | null;
  logo: string | null;
  titleId?: string;
}) {
  const t = useMessages("jobs");
  const { cards, card } = t;
  const format = useFormat();
  const words = useJobWords(job, facts);
  const posted = postedLabel(job.postedAt, now, t, format);
  const past = historyLabel(job.history, now, t, format);
  const { found, missing, notes, reason } = job.match;
  // With no skills to compare, the reason is said instead; one thing to watch out for is said too.
  const why =
    found.length + missing.length > 0 ? null : (matchLead(job.match, card.notFound) ?? reason);
  const watch = past || notes[0];
  const lines = [
    { Icon: Banknote, text: words.pay },
    { Icon: MapPin, text: [words.workplace, words.place].filter(Boolean).join(", ") },
    { Icon: ChartNoAxesColumnIncreasing, text: words.level },
    // Full-time is what most posts are, so only another type is worth a word here.
    { Icon: BriefcaseBusiness, text: job.employmentType === "full_time" ? null : words.type },
  ];
  return (
    <div className="grid flex-1 grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_auto_1fr] gap-x-7 gap-y-5 pt-6.5 pr-7.5 pb-5.5 pl-6.5 max-md:grid-cols-[auto_minmax(0,1fr)] max-md:gap-x-[18px] max-md:gap-y-4 max-md:px-4 max-md:pt-5 max-md:pb-4">
      <div className="col-start-1 row-start-1 flex items-start gap-4 max-md:col-end-3 max-md:gap-3">
        <Logo
          company={job.company}
          src={logo}
          className="size-13 rounded-[13px] text-[20px] max-md:size-11.5 [&_img]:size-10 max-md:[&_img]:size-[35px]"
        />
        <div className="min-w-0 flex-1">
          <h3
            id={titleId}
            data-app-title=""
            className="text-[22px]/[27px] text-balance text-ink max-md:text-[19px]/6"
          >
            {job.title}
          </h3>
          <p className="mt-0.5 flex flex-wrap gap-x-2.5 text-[14px]/5 text-subtle">
            <b className="font-semibold text-ink">{job.company}</b>
            {posted ? <span>{posted}</span> : null}
          </p>
        </div>
      </div>
      <Fit job={job} />
      <ul className="col-start-1 row-start-2 flex min-w-0 flex-wrap gap-x-5 gap-y-1 text-[14.5px]/[22px] text-ink max-md:col-start-2 max-md:flex-col max-md:gap-[7px] max-md:self-center">
        {lines.map(({ Icon, text }) =>
          text ? (
            <li
              key={text}
              title={text}
              className={cn(
                "inline-flex max-w-[min(100%,320px)] min-w-0 items-center gap-[7px]",
                Icon === Banknote && "font-semibold tabular-nums",
              )}
            >
              <Icon aria-hidden className="size-4 flex-none text-subtle" />
              <span className="truncate">{text}</span>
            </li>
          ) : null,
        )}
      </ul>
      <div className={cn(SKILL_ROWS, "col-start-1 row-start-3 max-md:col-end-3")}>
        {why ? <p className="text-[14px]/5 text-pretty text-muted">{why}</p> : null}
        <Skills title={cards.have} items={found} kind="have" max={SKILLS} />
        <Skills title={cards.missing} items={missing} kind="missing" max={SKILLS} />
        {watch ? (
          <p className={cn(NOTE, "text-pretty")}>
            {past ? <History aria-hidden /> : <Info aria-hidden />}
            {watch}
          </p>
        ) : null}
      </div>
    </div>
  );
}

// How well it fits as a ring: the skills the post names, and how many of them are on the resume.
function Fit({ job }: { job: MatchedJob }) {
  const { cards, deck: d } = useMessages("jobs");
  const format = useFormat();
  const have = job.match.found.length;
  const total = have + job.match.missing.length;
  return (
    <div className="col-start-2 row-span-3 row-start-1 flex flex-col items-center gap-3 self-center max-md:col-start-1 max-md:row-start-2 max-md:row-end-3 max-md:gap-[9px]">
      {total > 0 ? (
        <div className="relative size-28 max-md:size-24">
          <svg aria-hidden viewBox="0 0 96 96" className="block size-full fill-none stroke-10">
            <circle cx="48" cy="48" r="42" className="stroke-[#e7e8ee]" />
            <circle
              className="stroke-(--tag,#a3a3a3)"
              cx="48"
              cy="48"
              r="42"
              pathLength={100}
              strokeDasharray={`${(have / total) * 100} 200`}
              transform="rotate(-90 48 48)"
            />
          </svg>
          <p
            aria-hidden
            className="absolute inset-0 flex flex-col items-center justify-center text-[15px]/[1.1] text-subtle tabular-nums"
          >
            <span>
              <b className="text-[29px] font-semibold tracking-[-0.02em] text-ink max-md:text-[25px]">
                {format.number(have)}
              </b>
              /{format.number(total)}
            </span>
            <small className="text-[12px]/4 text-muted">{cards.skills}</small>
          </p>
          <p className="sr-only">
            {fmt(d.skillsHave, { have: format.number(have), total: format.number(total) })}
          </p>
        </div>
      ) : null}
      <FitTag match={job.match} />
    </div>
  );
}

// Everything the card leaves out, above the post it comes from.
function Details({ job, now, facts }: { job: MatchedJob; now: number; facts: JobFacts | null }) {
  const t = useMessages("jobs");
  const { cards } = t;
  const format = useFormat();
  const words = useJobWords(job, facts);
  const past = historyLabel(job.history, now, t, format);
  const cells = [
    { name: cards.pay, value: words.pay ?? cards.payNone, quiet: words.pay === null },
    { name: cards.workplace, value: words.workplace },
    { name: cards.level, value: words.level },
    { name: cards.type, value: words.type },
  ].filter((cell) => cell.value !== null);
  const notes = [
    ...job.match.notes.map((text) => ({ text, Icon: Info })),
    ...(past ? [{ text: past, Icon: History }] : []),
    ...job.visa.map((text) => ({ text, Icon: Plane })),
  ];
  return (
    <div className="mb-5 grid gap-3.5 border-b border-border pb-[18px]">
      <dl className="flex flex-wrap gap-y-2 rounded-xl bg-page py-2.5 max-md:grid max-md:grid-cols-2">
        {cells.map((cell) => (
          <div
            key={cell.name}
            className="min-w-[118px] flex-auto px-4 max-md:min-w-0 max-md:px-3.5"
          >
            <dt className="text-[12.5px]/[17px] text-subtle">{cell.name}</dt>
            <dd
              className={cn(
                "text-[14.5px]/5 tabular-nums",
                cell.quiet ? "text-muted" : "font-semibold text-ink",
              )}
            >
              {cell.value}
            </dd>
          </div>
        ))}
      </dl>
      <div className={SKILL_ROWS}>
        <Skills title={cards.have} items={job.match.found} kind="have" />
        <Skills title={cards.missing} items={job.match.missing} kind="missing" />
      </div>
      {notes.length > 0 ? (
        <ul className="grid gap-[3px]">
          {notes.map(({ text, Icon }) => (
            <li key={text} className={NOTE}>
              <Icon aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Skills({
  title,
  items,
  kind,
  max = items.length,
}: {
  title: string;
  items: readonly string[];
  kind: "have" | "missing";
  max?: number;
}) {
  const { card } = useMessages("jobs");
  const format = useFormat();
  if (items.length === 0) return null;
  const more = items.length - max;
  return (
    <div className="grid grid-cols-[74px_minmax(0,1fr)] gap-x-2.5">
      <h4 className="text-[13.5px]/[27px] font-medium text-muted">{title}</h4>
      <ul className="flex flex-wrap gap-1.5 text-[13.5px]/[27px] font-medium">
        {items.slice(0, max).map((skill) => (
          <li
            key={skill}
            className={cn(
              "inline-flex items-center gap-[5px] rounded-full px-[11px]",
              kind === "have" ? "bg-wash text-pen-700" : "bg-paint-coral-soft text-paint-coral-ink",
            )}
          >
            {kind === "have" ? <Check aria-hidden className="size-[13px] stroke-3" /> : null}
            {skill}
          </li>
        ))}
        {more > 0 ? (
          <li className="px-1 text-muted">
            <span aria-hidden>+{format.number(more)}</span>
            <span className="sr-only">{fmt(card.andMore, { count: format.number(more) })}</span>
          </li>
        ) : null}
      </ul>
    </div>
  );
}

// Why not: a reason is one tap, and giving none is fine (it teaches the ranking nothing).
function WhyNot({
  job,
  onPick,
  onCancel,
}: {
  job: MatchedJob;
  onPick: (reason: NotFitReason) => void;
  onCancel: () => void;
}) {
  const { notFit, cards } = useMessages("jobs");
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      role="group"
      aria-label={fmt(notFit.label, { title: job.title })}
      className={cn(CARD, SETTLE, "px-5.5 pt-6 pb-4 max-md:px-4 max-md:pt-5 max-md:pb-3")}
    >
      <p className="text-[15px]/[22px] text-muted">
        <b className="mr-1.5 font-semibold text-ink">{job.title}</b> {job.company}
      </p>
      <h3 data-app-title="" className={TITLE}>
        {notFit.question}
      </h3>
      <div className="mt-4 mb-3.5 grid grid-cols-2 gap-2 max-md:grid-cols-1">
        {NOT_FIT_REASONS.filter((reason) => reason !== "other").map((reason, index) => (
          <button
            key={reason}
            ref={index === 0 ? first : undefined}
            type="button"
            onClick={() => onPick(reason)}
            className="min-h-[46px] cursor-pointer rounded-xl border border-border-control bg-white px-4 py-2 text-left text-[14.5px] font-medium text-ink transition-colors hover:border-paint-coral hover:bg-paint-coral-soft hover:text-paint-coral-ink"
          >
            {notFit.reasons[reason]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          {cards.back}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onPick("other")}>
          {cards.skip}
        </Button>
      </div>
    </div>
  );
}

// Right after the first strong match is kept: a cheer, and its tailored resume one tap away.
function FitMoment({
  job,
  tailor,
  onClose,
}: {
  job: MatchedJob;
  tailor: { busy: boolean; start: () => void } | null;
  onClose: () => void;
}) {
  const { deck: d } = useMessages("jobs");
  const format = useFormat();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
  }, []);
  const have = job.match.found.length;
  const total = have + job.match.missing.length;
  return (
    <div role="group" aria-label={d.fitTitle} className={MOMENT}>
      <Otto pose="cheer" size={128} />
      <h3 data-app-title="" className={cn(TITLE, "mt-4.5")}>
        {d.fitTitle}
      </h3>
      {total > 0 ? (
        <p className={MOMENT_TEXT}>
          {fmt(d.fitBody, {
            have: format.number(have),
            total: format.number(total),
            company: job.company,
          })}
        </p>
      ) : null}
      <div className="mt-5.5 flex flex-wrap justify-center gap-2">
        {tailor ? (
          <Button ref={first} loading={tailor.busy} onClick={tailor.start}>
            {fmt(d.tailorNow, { company: job.company })}
          </Button>
        ) : null}
        <Button ref={tailor ? undefined : first} variant="ghost" onClick={onClose}>
          {d.fitKeep}
        </Button>
      </div>
    </div>
  );
}

// A kept job: what it is, the one thing to do next, and the rest behind a small menu.
function Pick({
  job,
  logo,
  label,
  logging,
  action,
  onRead,
  onApply,
  onOpenTailored,
  onMarkApplied,
  onRemove,
}: {
  job: MatchedJob;
  logo: string | null;
  label: DeckLabel | null;
  logging: boolean;
  action: ReactNode;
  onRead: () => void;
  // Null where the person has no way to apply from here.
  onApply: (() => void) | null;
  onOpenTailored: () => void;
  onMarkApplied: () => void;
  onRemove: () => void;
}) {
  const { card, cards } = useMessages("jobs");
  const { statuses } = useMessages("applications");
  const more = fmt(card.moreFor, { title: job.title });
  const items: MenuEntry[] = [{ label: cards.read, icon: BookOpen, onSelect: onRead }];
  if (label?.tailoredTitle && label.applied)
    items.push({ label: card.openTailored, icon: FileText, onSelect: onOpenTailored });
  if (onApply && (!label?.tailoredTitle || !job.url))
    items.push({ label: cards.apply, icon: ExternalLink, onSelect: onApply, pro: !job.url });
  if (!label?.applied)
    items.push({
      label: card.markApplied,
      icon: Check,
      onSelect: onMarkApplied,
      disabled: logging,
    });
  items.push("separator", { label: cards.remove, icon: X, onSelect: onRemove });
  return (
    <li
      className="flex items-center gap-2.5 border-border py-[11px] pr-2 pl-3 not-first:border-t"
      data-pick={job.id}
      data-ready={label?.tailoredTitle ? "" : undefined}
    >
      <Logo company={job.company} src={logo} className={PICK_LOGO} />
      <span className="grid min-w-0 flex-1 text-[13.5px]/[18px] text-muted">
        <b title={job.title} className="truncate text-[14px]/[19px] font-semibold text-ink">
          {job.title}
        </b>
        <span className="truncate">{job.company}</span>
      </span>
      {/* Small and tinted: the one thing to do next. */}
      <span className="*:h-[30px]! *:min-h-0! *:border-transparent! *:bg-wash! *:px-3! *:text-[13px]! *:text-pen-700! *:shadow-none! *:hover:bg-[#dde5fb]! max-md:*:h-9!">
        {label?.applied ? (
          <ViewLink
            href={applicationHref(label.applied.id)}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            <StatusIcon status={label.applied.status} />
            {statuses[label.applied.status]}
            <span className="sr-only">{card.openApplication}</span>
          </ViewLink>
        ) : (
          action
        )}
      </span>
      <Menu
        label={more}
        align="end"
        triggerLabel={more}
        triggerClassName="-ml-1.5 grid size-[30px] flex-none cursor-pointer place-items-center rounded-full text-subtle hover:bg-[#f1f1f4] hover:text-ink max-md:size-10"
        trigger={<Ellipsis aria-hidden className="size-[17px]" />}
        items={items}
      />
    </li>
  );
}
