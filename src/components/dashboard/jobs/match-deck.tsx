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
import Link from "next/link";
import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from "react";
import { openUpgradePrompt } from "@/components/account/upgrade-prompt";
import { Logo } from "@/components/board/logo";
import { Otto } from "@/components/mascot/otto";
import { Button, buttonClasses } from "@/components/ui/button";
import { Menu, type MenuEntry } from "@/components/ui/menu";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { JobLike, JobLikeKind } from "@/lib/api/types";
import { applicationHref } from "@/lib/applications/thread";
import type { JobFacts } from "@/lib/board/facts";
import { NOT_FIT_REASONS, type MatchedJob, type NotFitReason } from "@/lib/job-feed/types";
import { cn } from "@/lib/utils";
import { StatusIcon } from "../applications/status-menu";
import type { JobsMessages } from "../i18n";
import { stageHref } from "../my-jobs-stage";
import { ApplyButton } from "./apply-button";
import { FitTag, fitPaint } from "./fit-tag";
import { TEXT_BUTTON } from "./job-filters";
import { JobReader } from "./job-reader";
import s from "./match-deck.module.css";
import { LEAVE_MS, likeParts, useDeck, type DeckLabel, type DeckProps } from "./use-deck";
import { payLine, useJobFacts } from "./use-job-facts";
import { historyLabel, matchLead, placeOnly, postedLabel } from "./view";

// My jobs' matches as real cards: the one being decided on, what's next and the person's picks beside it. The same
// deck as the home page's sample (job-deck.tsx); both keep their state in use-deck.ts.

// Most jobs drawn as steps beside "Job 3 of 11".
const STEPS = 12;
// The card is read in seconds: a few skills of each kind, and the rest wait in the job itself.
const SKILLS = 3;
const NEXT_SHOWN = 5;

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
    <div className={s.deck}>
      <section aria-labelledby={titleId} className={s.main}>
        <div className={s.bar}>
          <h2 id={titleId} className={s.progress}>
            {job || asking || fit
              ? fmt(cards.progress, {
                  n: format.number(Math.min(total, done + 1 - (fit ? 1 : 0))),
                  total: format.number(total),
                })
              : d.phoneTitle}
          </h2>
          <span aria-hidden className={s.steps}>
            {total <= STEPS
              ? Array.from({ length: total }, (_, i) => (
                  <i key={i} data-on={i < done || undefined} />
                ))
              : null}
          </span>
          {deck.status ? (
            <p className={s.status}>
              {deck.status}{" "}
              {deck.kept ? (
                <button type="button" onClick={deck.undo} className={TEXT_BUTTON}>
                  {d.undo}
                </button>
              ) : null}
            </p>
          ) : job && !fit && done === 0 ? (
            <p className={s.hint}>{cards.hint}</p>
          ) : null}
        </div>
        <p aria-live="polite" className="sr-only">
          {deck.status}
        </p>

        <div className={s.stack}>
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
                  className={cn(s.card, s.under, fitPaint(next.match))}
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
                className={cn(s.card, s.top, fitPaint(job.match))}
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
                  <p className={s.ready}>
                    <Check aria-hidden />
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
                <div className={s.foot}>
                  <div className={s.decide}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => deck.send("left")}
                      aria-label={`${cards.notForMe}: ${job.title}`}
                    >
                      <X aria-hidden className={s.no} />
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
                  <div className={s.more}>
                    <Button variant="ghost" size="sm" onClick={() => setReading(job)}>
                      {cards.read}
                    </Button>
                    {hasResume(job) ? goButton(job, "primary") : tailorButton(job)}
                  </div>
                </div>
              </article>
            </>
          ) : (
            <div className={cn(s.card, s.moment)}>
              <Otto pose="cheer" size={112} />
              <h3 data-app-title="">{free ? d.freeDone : morePages ? d.pageDone : d.allDone}</h3>
              <p>
                {free
                  ? hidden > 0
                    ? format.plural(d.freeHidden, hidden)
                    : d.freeMore
                  : d.tomorrow}
              </p>
              {!free && morePages ? <Button onClick={onNext}>{d.next}</Button> : null}
            </div>
          )}
        </div>
        {learnedLine ? <p className={s.learned}>{learnedLine}</p> : null}
      </section>

      <aside className={s.rail}>
        <div className={s.railIn}>
          {upNext.length > 0 && !asking && !fit ? (
            <section aria-labelledby={`${titleId}-next`} className={s.nextBox}>
              <h2 id={`${titleId}-next`}>{cards.upNext}</h2>
              <ul>
                {upNext.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      title={`${item.title}, ${item.company}`}
                      aria-label={fmt(cards.lookAt, { title: item.title })}
                      onClick={() => deck.bringUp(item.id)}
                    >
                      <Logo company={item.company} src={logoFor(item)} className={s.logoS} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section aria-labelledby={`${titleId}-picks`} className={s.picks}>
            <div className={s.railHead}>
              <h2 id={`${titleId}-picks`}>
                {chosen.length > 0
                  ? fmt(d.picks, { count: format.number(chosen.length) })
                  : cards.picks}
              </h2>
              {free ? null : (
                <Link href={stageHref("to_apply")} className={s.all}>
                  {cards.allSaved}
                </Link>
              )}
            </div>
            {chosen.length === 0 ? (
              <p className={s.quiet}>{free ? cards.picksEmptyFree : cards.picksEmptyPro}</p>
            ) : (
              <ul ref={picksRef}>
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
      className={cn(s.lean, shown > 0 ? s.leanYes : s.leanNo)}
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
    <div className={s.likes}>
      <p>
        <b>{t.cards.likeTitle}</b> {t.cards.likeHint}
      </p>
      <div>
        {likeParts(job, t).map((part) => (
          <button
            key={part.kind}
            type="button"
            aria-pressed={on.has(part.kind)}
            onClick={() => onLike(part)}
          >
            <Heart aria-hidden />
            <span>{likeLabel(part, t)}</span>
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
  const workplace = facts?.workplace ?? (job.remote ? "remote" : null);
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
  const where = [words.workplace, words.place].filter(Boolean).join(", ");
  return (
    <div className={s.face}>
      <div className={s.who}>
        <Logo company={job.company} src={logo} className={s.logoL} />
        <div className={s.name}>
          <h3 id={titleId} data-app-title="">
            {job.title}
          </h3>
          <p>
            <b>{job.company}</b>
            {posted ? <span>{posted}</span> : null}
          </p>
        </div>
      </div>
      <Fit job={job} />
      <ul className={s.facts}>
        {words.pay ? (
          <li data-pay="">
            <Banknote aria-hidden />
            {words.pay}
          </li>
        ) : null}
        {where ? (
          <li title={where}>
            <MapPin aria-hidden />
            <span>{where}</span>
          </li>
        ) : null}
        {words.level ? (
          <li>
            <ChartNoAxesColumnIncreasing aria-hidden />
            {words.level}
          </li>
        ) : null}
        {/* Full-time is what most posts are, so only another type is worth a word here. */}
        {words.type && job.employmentType !== "full_time" ? (
          <li>
            <BriefcaseBusiness aria-hidden />
            {words.type}
          </li>
        ) : null}
      </ul>
      <div className={s.skills}>
        {why ? <p>{why}</p> : null}
        <Skills title={cards.have} items={found} kind="have" max={SKILLS} />
        <Skills title={cards.missing} items={missing} kind="missing" max={SKILLS} />
        {watch ? (
          <p className={s.watch}>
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
    <div className={s.fit}>
      {total > 0 ? (
        <div className={s.ring}>
          <svg aria-hidden viewBox="0 0 96 96">
            <circle cx="48" cy="48" r="42" />
            <circle
              data-on=""
              cx="48"
              cy="48"
              r="42"
              pathLength={100}
              strokeDasharray={`${(have / total) * 100} 200`}
              transform="rotate(-90 48 48)"
            />
          </svg>
          <p aria-hidden>
            <span>
              <b>{format.number(have)}</b>/{format.number(total)}
            </span>
            <small>{cards.skills}</small>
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
    <div className={s.details}>
      <dl>
        {cells.map((cell) => (
          <div key={cell.name}>
            <dt>{cell.name}</dt>
            <dd data-quiet={cell.quiet || undefined}>{cell.value}</dd>
          </div>
        ))}
      </dl>
      <div className={s.skills}>
        <Skills title={cards.have} items={job.match.found} kind="have" />
        <Skills title={cards.missing} items={job.match.missing} kind="missing" />
      </div>
      {notes.length > 0 ? (
        <ul className={s.notes}>
          {notes.map(({ text, Icon }) => (
            <li key={text}>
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
    <div data-kind={kind}>
      <h4>{title}</h4>
      <ul>
        {items.slice(0, max).map((skill) => (
          <li key={skill}>
            {kind === "have" ? <Check aria-hidden /> : null}
            {skill}
          </li>
        ))}
        {more > 0 ? (
          <li className={s.moreSkills}>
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
      className={cn(s.card, s.why)}
    >
      <p className={s.whyJob}>
        <b>{job.title}</b> {job.company}
      </p>
      <h3 data-app-title="">{notFit.question}</h3>
      <div className={s.reasons}>
        {NOT_FIT_REASONS.filter((reason) => reason !== "other").map((reason, index) => (
          <button
            key={reason}
            ref={index === 0 ? first : undefined}
            type="button"
            onClick={() => onPick(reason)}
          >
            {notFit.reasons[reason]}
          </button>
        ))}
      </div>
      <div className={s.whyFoot}>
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
    <div role="group" aria-label={d.fitTitle} className={cn(s.card, s.moment)}>
      <Otto pose="cheer" size={128} />
      <h3 data-app-title="">{d.fitTitle}</h3>
      {total > 0 ? (
        <p>
          {fmt(d.fitBody, {
            have: format.number(have),
            total: format.number(total),
            company: job.company,
          })}
        </p>
      ) : null}
      <div className={s.momentFoot}>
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
    <li className={s.pick} data-pick={job.id} data-ready={label?.tailoredTitle ? "" : undefined}>
      <Logo company={job.company} src={logo} className={s.logoS} />
      <span className={s.two}>
        <b title={job.title}>{job.title}</b>
        <span>{job.company}</span>
      </span>
      <span className={s.pickDo}>
        {label?.applied ? (
          <Link
            href={applicationHref(label.applied.id)}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            <StatusIcon status={label.applied.status} />
            {statuses[label.applied.status]}
            <span className="sr-only">{card.openApplication}</span>
          </Link>
        ) : (
          action
        )}
      </span>
      <Menu
        label={more}
        align="end"
        triggerLabel={more}
        triggerClassName={s.pickMore}
        trigger={<Ellipsis aria-hidden />}
        items={items}
      />
    </li>
  );
}
