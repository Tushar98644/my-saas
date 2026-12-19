"use client";

import { useEffect, useState } from "react";
import { PLANS, PRO_FROM_USD } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { FullPost } from "./full-post";
import { openProSheet, PRO_FROM_PERIOD } from "./pro-sheet";
import { openApplyLink, useViewer } from "./use-viewer";
import { titleText } from "./format";
import { BookmarkIcon, FitBadge, FitRing, FIT_SHOWN, fitLevel, LockIcon } from "./job-row";
import { JobCompany } from "./job-company";
import { JobMore } from "./job-more";
import { Logo } from "./logo";
import { matchedSkills, SAMPLE_RESUME, sampleFit } from "./sample-resume";
import { tailorHref } from "./job-facts";
import { BOARD_PATHS, useBoardHref } from "./site-nav";
import type { BoardFit, BoardJob } from "./types";
import { useBoardWords, USUAL_NEAR, type BoardWords } from "./words";

export type PanelTab = "job" | "tailor" | "apply";

// The red pen: the old line is struck through, then the new words write themselves in.
function PenLine({
  before,
  after,
  play,
  delay,
}: {
  before: string;
  after: string;
  play: boolean;
  delay: number;
}) {
  const [typed, setTyped] = useState(play ? "" : after);
  const [struck, setStruck] = useState(!play);
  useEffect(() => {
    if (!play) return;
    setTyped("");
    setStruck(false);
    let i = 0;
    let timer = window.setTimeout(() => {
      setStruck(true);
      timer = window.setTimeout(function write() {
        i++;
        setTyped(after.slice(0, i));
        if (i < after.length) timer = window.setTimeout(write, 20);
      }, 420);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [play, after, delay]);
  return (
    <p style={{ margin: "0 0 4px" }}>
      <span className={cn(s.strike, struck && s.on)}>{before}</span>{" "}
      <span className={s.hand}>{typed}</span>
    </p>
  );
}

// "About 12% above the usual pay for senior nurse jobs, from 40 open jobs posting pay in USD."
function usualLine(words: BoardWords, job: BoardJob, usual: NonNullable<BoardJob["usual"]>) {
  const [before = "", after = ""] = words.t.panel.usualFrom.split("{usual}");
  const tone = cn(usual.pct >= USUAL_NEAR && s.payUp, usual.pct <= -USUAL_NEAR && s.payDown);
  return (
    <>
      {before}
      <b className={tone}>{words.usual(usual, job.level)}</b>
      {fmt(after as "{count} {currency}", {
        count: words.n(usual.n),
        currency: job.pay?.currency ?? words.t.panel.thisCurrency,
      })}
    </>
  );
}

export function JobPanel({
  job,
  sample,
  fit: realFit = null,
  fitLocked = false,
  tab,
  onTab,
  onClose,
  onApply,
  onOpenJob,
  playing,
}: {
  job: BoardJob;
  sample: boolean;
  // The signed-in person's own fit for this job (GET /api/board/fit), when they have a resume.
  fit?: BoardFit | null;
  // Free, and this job is not one of the day's best matches: its fit is on Pro.
  fitLocked?: boolean;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onClose: () => void;
  onApply: () => void;
  // Opens a similar job in place; without it the links go to the job board.
  onOpenJob?: (job: BoardJob) => void;
  playing: boolean;
}) {
  const linkTo = useBoardHref();
  const words = useBoardWords();
  const { n, rich } = words;
  const t = words.t.panel;
  const frame = useMessages("boardFrame");
  const viewer = useViewer();
  const isSaved = viewer.saved.has(job.id);
  const fit = sample ? sampleFit(job) : (realFit?.score ?? null);
  const have = sample
    ? matchedSkills(job).have
    : job.skills.filter((skill) => realFit?.found.includes(skill));
  const marked = sample || !!realFit;
  const tabs: [PanelTab, string][] = [
    ["job", sample ? t.tabFit : t.tabJob],
    ["tailor", t.tabTailor],
    ["apply", t.tabApply],
  ];

  const facts = [
    [t.pay, job.pay ? words.pay(job.pay, true) : t.noPay],
    job.workplace ? [t.workplace, words.workplace(job.workplace)] : null,
    job.type ? [t.type, words.type(job.type)] : null,
    job.level ? [t.level, words.level(job.level)] : null,
    job.visa ? [t.visa, t.visaYes] : null,
  ].filter((fact): fact is [string, string] => !!fact);

  return (
    <aside id="board-panel" className={cn(s.card, s.panel)} aria-label={job.title}>
      <div className={s.pHead}>
        <Logo company={job.company} src={job.logo} />
        <div className={s.pTitle}>
          <p className={s.pCo}>
            <b>{job.company}</b>
            <span>
              {job.places ? fmt(t.places, { place: job.place, count: n(job.places) }) : job.place}
            </span>
            <span>{words.ago(job.postedAt)}</span>
          </p>
          <h2>{titleText(job.title)}</h2>
        </div>
        <button type="button" className={s.x} onClick={onClose} aria-label={words.t.close}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
            <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
      </div>
      <div className={s.pActs}>
        {viewer.pro ? (
          <button
            type="button"
            className={cn(s.btn, s.fern, s.small)}
            onClick={() => void openApplyLink(job.id)}
          >
            {fmt(t.applyOn, { company: job.company })}
          </button>
        ) : (
          <button
            id="panel-pro"
            type="button"
            className={cn(s.btn, s.fern, s.small)}
            onClick={() => openProSheet(fmt(t.applyPro, { company: job.company }), PRO_FROM_PERIOD)}
          >
            <LockIcon />
            {t.getLink}
          </button>
        )}
        {viewer.pro ? (
          <button
            type="button"
            className={cn(s.saveBtn, isSaved && s.isSaved)}
            aria-pressed={isSaved}
            onClick={() => void viewer.toggleSave(job.id)}
          >
            <BookmarkIcon />
            {isSaved ? t.saved : t.save}
          </button>
        ) : (
          <button
            type="button"
            className={s.saveBtn}
            onClick={() => openProSheet(words.t.jobs.savePro)}
          >
            <LockIcon />
            {t.save}
          </button>
        )}
        {fit !== null && fit >= FIT_SHOWN ? <FitBadge fit={fit} /> : null}
        {viewer.pro ? null : (
          <span className={s.pNote}>{fmt(t.fromPrice, { price: `$${PRO_FROM_USD}` })}</span>
        )}
      </div>

      <div className={s.tabs} role="tablist">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            id={`panel-tab-${id}`}
            role="tab"
            aria-selected={tab === id}
            onClick={() => onTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Another job starts at its top. */}
      <div key={job.id} className={s.pBody}>
        {tab === "job" ? (
          <>
            <dl className={s.facts}>
              {facts.map(([name, value]) => (
                <div key={name} className={s.fact}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {job.pay?.ote || job.usual || job.history ? (
              <ul className={s.jobNotes}>
                {job.pay?.ote ? <li>{words.t.pay.oteNote}</li> : null}
                {job.usual ? <li>{usualLine(words, job, job.usual)}</li> : null}
                {job.history ? (
                  <li>
                    <b>{words.history(job.history)}</b>.
                    {job.history.posts >= 2 ? ` ${words.t.history.again}` : null}
                  </li>
                ) : null}
              </ul>
            ) : null}
            <div>
              <div className={s.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {fit !== null && realFit ? (
                  <>
                    {fit >= FIT_SHOWN ? <FitRing fit={fit} /> : null}
                    <span>
                      {rich(
                        t.fitLine,
                        { fit: words.t.fit[fitLevel(fit)], pct: fit, reason: realFit.reason },
                        {
                          b: (text) => (
                            <b
                              style={{ color: fit >= FIT_SHOWN ? "var(--ink-700)" : "var(--ink)" }}
                            >
                              {text}
                            </b>
                          ),
                        },
                      )}
                      {fit < FIT_SHOWN && realFit.missing.length
                        ? ` ${fmt(t.asksFor, { skills: realFit.missing.slice(0, 3).join(", ") })}`
                        : null}
                    </span>
                  </>
                ) : fit !== null ? (
                  <>
                    <FitRing fit={fit} />
                    <span>
                      {rich(words.t.sample.fit, {
                        pct: fit,
                        name: SAMPLE_RESUME.name,
                        have: have.length,
                        count: job.skills.length,
                      })}
                    </span>
                  </>
                ) : job.skills.length ? (
                  t.skills
                ) : null}
              </div>
              <div>
                {job.skills.map((skill) => (
                  <span
                    key={skill}
                    className={cn(s.sk, marked && (have.includes(skill) ? s.have : s.miss))}
                  >
                    {marked && have.includes(skill) ? (
                      <svg width="10" height="8" viewBox="0 0 10 8" aria-hidden>
                        <path
                          d="M1 4l2.6 2.5L9 1"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          fill="none"
                        />
                      </svg>
                    ) : null}
                    {skill}
                  </span>
                ))}
              </div>
            </div>
            {realFit && realFit.notes.length ? (
              <ul className={s.fitNotes}>
                {realFit.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : null}
            {fitLocked && !realFit ? (
              <button
                type="button"
                className={s.lockLine}
                onClick={() => openProSheet(t.fitLocked)}
              >
                <LockIcon />
                {t.fitLockedButton}
                <span>{frame.nav.pro}</span>
              </button>
            ) : null}
            {sample ? null : (
              <>
                <FullPost
                  key={job.id}
                  id={job.id}
                  signInHref={linkTo(BOARD_PATHS.signIn, false, {
                    next: linkTo(BOARD_PATHS.jobs, false, { job: job.id }),
                  })}
                />
                <JobCompany job={job} />
                <JobMore job={job} fixture={false} onOpen={onOpenJob} />
              </>
            )}
            {sample ? (
              <div className={s.why}>
                {fmt(words.t.sample.why, { name: SAMPLE_RESUME.name, company: job.company })}
                {have.length < job.skills.length ? ` ${words.t.sample.missing}` : null}
              </div>
            ) : null}
          </>
        ) : null}

        {tab === "tailor" && !sample ? (
          <div className={s.tailorReal}>
            <p>
              {rich(t.tailor, { company: job.company })}
              {realFit && realFit.missing.length
                ? ` ${fmt(t.asksForAdd, { skills: realFit.missing.slice(0, 3).join(", ") })}`
                : null}
            </p>
            <a className={cn(s.btn, s.fern)} href={tailorHref(job.id, !!viewer.user)}>
              {viewer.user ? t.tailorButton : t.tailorSignIn}
            </a>
            {viewer.user && !viewer.pro ? (
              <p className={s.age}>
                {fmt(t.tailorLimits, {
                  free: PLANS.free.limits.tailor,
                  pro: PLANS.pro.limits.tailor,
                })}
              </p>
            ) : null}
          </div>
        ) : null}

        {tab === "tailor" && sample ? (
          <>
            <div className={s.paper}>
              <h6>{SAMPLE_RESUME.name}</h6>
              <div className={s.t}>
                {SAMPLE_RESUME.headline}, {SAMPLE_RESUME.place}
              </div>
              {SAMPLE_RESUME.lines.before.map((line, i) => (
                <PenLine
                  key={line}
                  before={line}
                  after={SAMPLE_RESUME.lines.after[i]!}
                  play={playing}
                  delay={300 + i * 1500}
                />
              ))}
            </div>
            <div>
              <div
                className={s.label}
                style={{ display: "flex", justifyContent: "space-between", margin: 0 }}
              >
                <span>{fmt(words.t.sample.skills, { company: job.company })}</span>
                <b style={{ color: "var(--ink-700)" }}>
                  {fmt(words.t.sample.of, {
                    have: playing ? Math.max(have.length, job.skills.length - 1) : have.length,
                    count: job.skills.length,
                  })}
                </b>
              </div>
              <div className={s.meter}>
                <i style={{ width: playing ? "86%" : "58%" }} />
              </div>
            </div>
            <div className={s.label} style={{ margin: 0 }}>
              {words.t.sample.note}
            </div>
          </>
        ) : null}

        {tab === "apply" ? (
          <>
            <ol className={s.howTo}>
              <li>{rich(t.how1, { company: job.company })}</li>
              <li>{rich(t.how2)}</li>
              <li>{rich(t.how3)}</li>
            </ol>
            <button
              id="panel-apply-ext"
              type="button"
              className={cn(s.btn, s.fern)}
              onClick={onApply}
            >
              {t.howButton}
            </button>
          </>
        ) : null}
      </div>
    </aside>
  );
}
