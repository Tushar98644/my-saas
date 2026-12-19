"use client";

import { Check, Clock, Heart, History, Info, MapPin, Plane, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/board/logo";
import { Otto } from "@/components/mascot/otto";
import { Button, buttonClasses } from "@/components/ui/button";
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
import { FitTag, fitPaint, fitWords } from "./fit-tag";
import { TEXT_BUTTON } from "./job-filters";
import { JobReader } from "./job-reader";
import s from "./match-deck.module.css";
import { LEAVE_MS, likeParts, useDeck, type DeckLabel, type DeckProps } from "./use-deck";
import { payLine, useJobFacts } from "./use-job-facts";
import { historyLabel, matchLead, placeOnly, postedLabel } from "./view";

// My jobs' matches as real cards: the one being decided on, what's next and the person's picks beside it. The same
// deck as the home page's sample (job-deck.tsx); both keep their state in use-deck.ts.

// Most skills drawn as segments on the card's meter, and most shown as chips.
const SEGMENTS = 12;
const SKILLS = 8;
const NEXT_SHOWN = 3;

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
  const deck = useDeck({ jobs, free, userId, labels, onSave, onPass, onPick });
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

  const logoFor = (target: MatchedJob) => factsOf(target.id)?.logo ?? logoOf(target.company);
  const tailorButton = (target: MatchedJob, variant: "primary" | "secondary" = "secondary") =>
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
      >
        {card.tailor}
      </Button>
    );
  const applyButton = (target: MatchedJob) => (
    <ApplyButton job={target} free={free} onOpen={onOpen} />
  );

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
            {total <= SEGMENTS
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
                    transform: `translateY(${12 - 12 * Math.abs(lean)}px) scale(${0.975 + 0.025 * Math.abs(lean)})`,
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
                <Face
                  job={job}
                  now={now}
                  facts={factsOf(job.id)}
                  logo={logoFor(job)}
                  titleId={`${titleId}-${job.id}`}
                  likes={
                    <Likes
                      job={job}
                      liked={deck.likesOf(job)}
                      onLike={(like) => deck.toggleLike(job, like)}
                    />
                  }
                />
                <div className={s.foot}>
                  <div className={s.decide}>
                    <Button
                      variant="secondary"
                      onClick={() => deck.send("left")}
                      aria-label={`${cards.notForMe}: ${job.title}`}
                    >
                      <X aria-hidden className={s.no} />
                      {cards.notForMe}
                    </Button>
                    <Button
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
                    {tailorButton(job)}
                    {applyButton(job)}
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
        {job && !fit ? <p className={s.hint}>{cards.hint}</p> : null}
      </section>

      <aside className={s.rail}>
        {upNext.length > 0 && !asking && !fit ? (
          <section aria-labelledby={`${titleId}-next`} className={s.nextBox}>
            <h2 id={`${titleId}-next`}>{cards.upNext}</h2>
            <ul>
              {upNext.map((item) => (
                <li key={item.id} className={fitPaint(item.match)}>
                  <button
                    type="button"
                    aria-label={fmt(cards.lookAt, { title: item.title })}
                    onClick={() => deck.bringUp(item.id)}
                  >
                    <Logo company={item.company} src={logoFor(item)} className={s.logoS} />
                    <span className={s.two}>
                      <b>{item.title}</b>
                      <span className={s.nextLine}>
                        <span>{item.company}</span>
                        <span className={s.nextFit}>{fitWords(item.match, t)}</span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <section aria-labelledby={`${titleId}-picks`} className={s.picks}>
          <h2 id={`${titleId}-picks`}>
            {chosen.length > 0
              ? fmt(d.picks, { count: format.number(chosen.length) })
              : cards.picks}
          </h2>
          {chosen.length === 0 ? (
            <p className={s.quiet}>{free ? cards.picksEmptyFree : cards.picksEmptyPro}</p>
          ) : (
            <ul>
              {chosen.map((pick) => (
                <Pick
                  key={pick.id}
                  job={pick}
                  logo={logoFor(pick)}
                  label={labels.get(pick.id) ?? null}
                  likes={deck.likesOf(pick)}
                  logging={loggingId === pick.id}
                  tailor={pick.closed ? null : tailorButton(pick)}
                  apply={applyButton(pick)}
                  onMarkApplied={onMarkApplied}
                  onRemove={() => deck.unkeep(pick.id)}
                />
              ))}
            </ul>
          )}
          {free ? null : (
            <Link href={stageHref("to_apply")} className={s.all}>
              {cards.allSaved}
            </Link>
          )}
        </section>
        {learnedLine ? <p className={s.learned}>{learnedLine}</p> : null}
      </aside>

      <JobReader
        job={reading}
        onClose={() => setReading(null)}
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

// The card's face: who and where, the plain facts, then how well it fits and why.
function Face({
  job,
  now,
  facts,
  logo,
  titleId,
  likes,
}: {
  job: MatchedJob;
  now: number;
  facts: JobFacts | null;
  logo: string | null;
  titleId?: string;
  likes?: ReactNode;
}) {
  const t = useMessages("jobs");
  const shared = useMessages("jobsShared");
  const { cards, card, deck: d } = t;
  const format = useFormat();
  const posted = postedLabel(job.postedAt, now, t, format);
  const past = historyLabel(job.history, now, t, format);
  const place = placeOnly(job);
  const workplace = facts?.workplace ?? (job.remote ? "remote" : null);
  const pay = payLine(facts?.pay ?? null, t);
  const { found, missing, notes, reason } = job.match;
  const total = found.length + missing.length;
  const segments = Math.min(total, SEGMENTS);
  const why = matchLead(job.match, card.notFound) ?? (total > 0 ? null : reason);
  const cells = [
    { name: cards.pay, value: pay ?? cards.payNone, quiet: pay === null },
    workplace ? { name: cards.workplace, value: cards[workplace] } : null,
    job.seniority ? { name: cards.level, value: shared.levels[job.seniority] } : null,
    job.employmentType ? { name: cards.type, value: card.employment[job.employmentType] } : null,
  ].filter((cell) => cell !== null);
  return (
    <div className={s.face}>
      <div className={s.who}>
        <Logo company={job.company} src={logo} className={s.logoL} />
        <div className={s.name}>
          <h3 id={titleId} data-app-title="">
            {job.title}
          </h3>
          <p className={s.where}>
            <b>{job.company}</b>
            {place ? (
              <span>
                <MapPin aria-hidden />
                {place}
              </span>
            ) : null}
            {posted ? (
              <span>
                <Clock aria-hidden />
                {posted}
              </span>
            ) : null}
          </p>
        </div>
        <FitTag match={job.match} />
      </div>

      <dl className={s.facts}>
        {cells.map((cell) => (
          <div key={cell.name}>
            <dt>{cell.name}</dt>
            <dd data-quiet={("quiet" in cell && cell.quiet) || undefined}>{cell.value}</dd>
          </div>
        ))}
      </dl>

      <div className={s.fit}>
        <div className={s.fitHead}>
          <h4>{cards.fit}</h4>
          {segments > 0 ? (
            <span aria-hidden className={s.meter}>
              {Array.from({ length: segments }, (_, i) => (
                <i
                  key={i}
                  data-on={i < Math.round((found.length / total) * segments) || undefined}
                />
              ))}
            </span>
          ) : null}
        </div>
        {why ? <p>{why}</p> : null}
        {total > 0 ? (
          <p>
            {fmt(d.skillsHave, { have: format.number(found.length), total: format.number(total) })}
          </p>
        ) : null}
        <div className={s.skills}>
          <Skills title={cards.have} items={found} kind="have" />
          <Skills title={cards.missing} items={missing} kind="missing" />
        </div>
        {notes.length > 0 || past || job.visa.length > 0 ? (
          <ul className={s.notes}>
            {notes.map((note) => (
              <li key={note}>
                <Info aria-hidden />
                {note}
              </li>
            ))}
            {past ? (
              <li>
                <History aria-hidden />
                {past}
              </li>
            ) : null}
            {job.visa.map((line) => (
              <li key={line}>
                <Plane aria-hidden />
                {line}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {likes}
    </div>
  );
}

function Skills({
  title,
  items,
  kind,
}: {
  title: string;
  items: readonly string[];
  kind: "have" | "missing";
}) {
  const { card } = useMessages("jobs");
  const format = useFormat();
  if (items.length === 0) return null;
  const more = items.length - SKILLS;
  return (
    <div data-kind={kind}>
      <h5>{title}</h5>
      <ul>
        {items.slice(0, SKILLS).map((skill) => (
          <li key={skill}>
            {kind === "have" ? <Check aria-hidden /> : null}
            {skill}
          </li>
        ))}
        {more > 0 ? (
          <li className={s.moreSkills}>{fmt(card.andMore, { count: format.number(more) })}</li>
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

function Pick({
  job,
  logo,
  label,
  likes,
  logging,
  tailor,
  apply,
  onMarkApplied,
  onRemove,
}: {
  job: MatchedJob;
  logo: string | null;
  label: DeckLabel | null;
  likes: readonly JobLike[];
  logging: boolean;
  tailor: ReactNode;
  apply: ReactNode;
  onMarkApplied: (job: MatchedJob) => void;
  onRemove: () => void;
}) {
  const t = useMessages("jobs");
  const { statuses } = useMessages("applications");
  return (
    <li className={s.pick}>
      <Logo company={job.company} src={logo} className={s.logoS} />
      <span className={s.two}>
        <b>{job.title}</b>
        <span>{job.company}</span>
      </span>
      <button
        type="button"
        className={s.remove}
        aria-label={fmt(t.cards.remove, { title: job.title })}
        onClick={onRemove}
      >
        <X aria-hidden />
      </button>
      {likes.length > 0 ? (
        <p className={s.liked}>
          <Heart aria-hidden />
          {fmt(t.deck.liked, { parts: likes.map((like) => likeLabel(like, t)).join(", ") })}
        </p>
      ) : null}
      <div className={s.pickFoot}>
        {tailor}
        {label?.applied ? (
          <Link
            href={applicationHref(label.applied.id)}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            <StatusIcon status={label.applied.status} />
            {statuses[label.applied.status]}
            <span className="sr-only">{t.card.openApplication}</span>
          </Link>
        ) : (
          <>
            {apply}
            <Button variant="ghost" size="sm" loading={logging} onClick={() => onMarkApplied(job)}>
              {t.card.markApplied}
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
