"use client";

import { useEffect, useState } from "react";
import { PLANS, PRO_FROM_USD } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { FullPost } from "./full-post";
import { openProSheet, PRO_FROM_PERIOD } from "./pro-sheet";
import { useApplyLink, useSavedJob } from "./use-saved";
import { useViewer } from "./use-viewer";
import { titleText } from "./format";
import { FitBadge, FitRing, FIT_SHOWN, fitLevel } from "./job-row";
import { BookmarkIcon, LockIcon } from "./icons";
import { JobCompany } from "./job-company";
import { JobMore } from "./job-more";
import { Logo } from "./logo";
import { matchedSkills, SAMPLE_RESUME, sampleFit } from "./sample-resume";
import { tailorHref } from "./job-facts";
import { BOARD_PATHS, useBoardHref } from "./links";
import type { BoardFit, BoardJob } from "./types";
import { useBoardWords, USUAL_NEAR, type BoardWords } from "./words";
import { btn } from "./ui";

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
      <span
        className={cn(
          "[background-image:linear-gradient(var(--color-alert),var(--color-alert))] [background-size:0%_1.5px] [background-position:0_58%] [background-repeat:no-repeat] transition-[background-size,color] duration-500",
          struck && "[background-size:100%_1.5px] text-soft",
        )}
      >
        {before}
      </span>{" "}
      <span className="[font-family:var(--font-hand),cursive] text-[15px] leading-[1.35] text-alert">
        {typed}
      </span>
    </p>
  );
}

// "About 12% above the usual pay for senior nurse jobs, from 40 open jobs posting pay in USD."
function usualLine(words: BoardWords, job: BoardJob, usual: NonNullable<BoardJob["usual"]>) {
  const [before = "", after = ""] = words.t.panel.usualFrom.split("{usual}");
  const tone = cn(
    usual.pct >= USUAL_NEAR && "text-pen-700",
    usual.pct <= -USUAL_NEAR && "text-paint-coral-ink",
  );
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
  const words = useBoardWords();
  const linkTo = useBoardHref();
  const { n, rich } = words;
  const t = words.t.panel;
  const frame = useMessages("boardFrame");
  const viewer = useViewer();
  const { saved: isSaved, toggle: toggleSave } = useSavedJob(job.id);
  const openApplyLink = useApplyLink(job.id);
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
    <aside
      id="board-panel"
      className="sticky top-[calc(var(--navH)_+_8px)] flex max-h-[calc(100dvh_-_var(--navH)_-_24px)] animate-[board-panel-in_0.5s_cubic-bezier(0.2,0.8,0.2,1)_backwards] flex-col overflow-hidden rounded-2xl bg-white shadow-lift in-[.b-job-sheet]:static in-[.b-job-sheet]:max-h-none in-[.b-job-sheet]:min-h-0 in-[.b-job-sheet]:flex-1 in-[.b-job-sheet]:animate-none in-[.b-job-sheet]:rounded-none in-[.b-job-sheet]:shadow-none"
      aria-label={job.title}
    >
      <div className="b-p-head flex items-start gap-3.5 pt-5 pr-5 pb-3 pl-5.5 max-sm:in-[.b-job-sheet]:px-4 max-sm:in-[.b-job-sheet]:pt-4 max-sm:in-[.b-job-sheet]:pb-2.5 [&_h2]:m-0 [&_h2]:font-title [&_h2]:text-[30px] [&_h2]:leading-[1.08] [&_h2]:font-normal [&_h2]:text-balance max-sm:in-[.b-job-sheet]:[&_h2]:text-[26px] [&_p]:mt-1.25 [&_p]:text-[13.5px] [&_p]:text-neutral-600">
        <Logo company={job.company} src={job.logo} />
        <div className="min-w-0 flex-1">
          <p className="mb-1 flex flex-wrap gap-x-3 gap-y-0 text-[13.5px] text-neutral-600">
            <b className="font-semibold text-neutral-950">{job.company}</b>
            <span>
              {job.places ? fmt(t.places, { place: job.place, count: n(job.places) }) : job.place}
            </span>
            <span>{words.ago(job.postedAt)}</span>
          </p>
          <h2>{titleText(job.title)}</h2>
        </div>
        <button
          type="button"
          className="grid size-7.5 flex-none cursor-pointer place-items-center rounded-lg text-soft hover:bg-[#eef0f7] hover:text-neutral-950 in-[.b-job-sheet]:hidden"
          onClick={onClose}
          aria-label={words.t.close}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
            <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
      </div>
      <div className="b-p-acts flex flex-wrap items-center gap-2 px-5.5 pb-4 max-sm:in-[.b-job-sheet]:order-10 max-sm:in-[.b-job-sheet]:border-t max-sm:in-[.b-job-sheet]:border-rule max-sm:in-[.b-job-sheet]:bg-white max-sm:in-[.b-job-sheet]:px-4 max-sm:in-[.b-job-sheet]:pt-2.5 max-sm:in-[.b-job-sheet]:pb-[calc(10px_+_env(safe-area-inset-bottom))]">
        {viewer.pro ? (
          <button
            type="button"
            className={btn(
              "ink",
              "md",
              "max-sm:in-[.b-job-sheet]:h-11.5 max-sm:in-[.b-job-sheet]:flex-1",
            )}
            onClick={() => void openApplyLink()}
          >
            {fmt(t.applyOn, { company: job.company })}
          </button>
        ) : (
          <button
            id="panel-pro"
            type="button"
            className={btn(
              "ink",
              "md",
              "max-sm:in-[.b-job-sheet]:h-11.5 max-sm:in-[.b-job-sheet]:flex-1",
            )}
            onClick={() => openProSheet(fmt(t.applyPro, { company: job.company }), PRO_FROM_PERIOD)}
          >
            <LockIcon />
            {t.getLink}
          </button>
        )}
        {viewer.pro ? (
          <button
            type="button"
            className={cn(
              "inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-[13.5px] font-medium text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:shadow-[inset_0_0_0_1px_var(--color-pen-300)] max-sm:in-[.b-job-sheet]:h-11.5",
              isSaved &&
                "bg-pen-50 text-pen-700 shadow-[inset_0_0_0_1px_var(--color-pen-200)] [--fill:1] hover:shadow-[inset_0_0_0_1px_var(--color-pen-200)]",
            )}
            aria-pressed={isSaved}
            onClick={toggleSave}
          >
            <BookmarkIcon />
            {isSaved ? t.saved : t.save}
          </button>
        ) : (
          <button
            type="button"
            className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-[13.5px] font-medium text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:shadow-[inset_0_0_0_1px_var(--color-pen-300)] max-sm:in-[.b-job-sheet]:h-11.5"
            onClick={() => openProSheet(words.t.jobs.savePro)}
          >
            <LockIcon />
            {t.save}
          </button>
        )}
        {fit !== null && fit >= FIT_SHOWN ? <FitBadge fit={fit} /> : null}
        {viewer.pro ? null : (
          <span className="text-[12.5px] text-[#616161] max-sm:in-[.b-job-sheet]:hidden">
            {fmt(t.fromPrice, { price: `$${PRO_FROM_USD}` })}
          </span>
        )}
      </div>

      <div className="flex gap-0.5 border-b border-rule px-4" role="tablist">
        {tabs.map(([id, label]) => (
          <button
            className="-mb-px cursor-pointer border-b-2 border-transparent p-2.5 text-[14px] text-soft aria-selected:border-neutral-950 aria-selected:font-semibold aria-selected:text-neutral-950"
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
      <div
        key={job.id}
        className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5.5 pt-4.5 pb-5.5 max-sm:in-[.b-job-sheet]:p-4"
      >
        {tab === "job" ? (
          <>
            <dl className="grid grid-cols-[1.5fr_repeat(3,minmax(0,1fr))] gap-x-4.5 gap-y-4 border-b border-rule pt-0.5 pb-4.5 max-sm:grid-cols-2">
              {facts.map(([name, value]) => (
                <div
                  key={name}
                  className="[&_b]:text-[14.5px] [&_b]:leading-[1.35] [&_b]:font-semibold [&_b]:wrap-anywhere [&_small]:block [&_small]:text-[12.5px] [&_small]:text-[#616161]"
                >
                  <dt className="text-[12.5px] text-[#616161]">{name}</dt>
                  <dd className="mt-px text-[14.5px] leading-[1.35] font-semibold wrap-anywhere">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            {job.pay?.ote || job.usual || job.history ? (
              <ul className="grid gap-2 text-[13.5px] leading-[1.5] text-neutral-600">
                {job.pay?.ote ? (
                  <li className="rounded-[10px] bg-[#f7f8fc] px-3 py-2.25 shadow-[inset_0_0_0_1px_var(--color-neutral-200)]">
                    {words.t.pay.oteNote}
                  </li>
                ) : null}
                {job.usual ? (
                  <li className="rounded-[10px] bg-[#f7f8fc] px-3 py-2.25 shadow-[inset_0_0_0_1px_var(--color-neutral-200)]">
                    {usualLine(words, job, job.usual)}
                  </li>
                ) : null}
                {job.history ? (
                  <li className="rounded-[10px] bg-[#f7f8fc] px-3 py-2.25 shadow-[inset_0_0_0_1px_var(--color-neutral-200)]">
                    <b className="font-semibold text-neutral-950">{words.history(job.history)}</b>.
                    {job.history.posts >= 2 ? ` ${words.t.history.again}` : null}
                  </li>
                ) : null}
              </ul>
            ) : null}
            <div>
              <div
                className="mb-1.75 text-[13px] leading-[1.5] text-neutral-600"
                style={{ display: "flex", alignItems: "center", gap: 8 }}
              >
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
                              style={{
                                color:
                                  fit >= FIT_SHOWN
                                    ? "var(--color-pen-700)"
                                    : "var(--color-neutral-950)",
                              }}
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
                    className={cn(
                      "mr-1.25 mb-1.25 inline-flex items-center gap-1 rounded-[7px] bg-white px-2.25 py-0.5 text-[12.5px] font-medium text-neutral-600 shadow-[inset_0_0_0_1px_var(--color-neutral-200)]",
                      marked &&
                        (have.includes(skill)
                          ? "text-neutral-950 shadow-[inset_0_0_0_1px_#bdbdbd]"
                          : "bg-white text-soft shadow-none outline-1 -outline-offset-1 outline-neutral-300"),
                    )}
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
              <ul className="pl-4.5 text-[13px] leading-[1.5] text-neutral-600">
                {realFit.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : null}
            {fitLocked && !realFit ? (
              <button
                type="button"
                className="flex min-h-11.5 w-full cursor-pointer items-center gap-2.25 rounded-xl bg-[#f7f8fc] px-3.5 text-left text-[14px] font-medium text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:shadow-[inset_0_0_0_1px_#a3a3a3] [&_span]:ml-auto [&_span]:text-[13px] [&_span]:text-pen-600 [&_svg]:flex-none"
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
              <div className="rounded-[10px] bg-[#f7f8fc] px-3 py-2.5 text-[13.5px] leading-[1.5] text-neutral-600">
                {fmt(words.t.sample.why, { name: SAMPLE_RESUME.name, company: job.company })}
                {have.length < job.skills.length ? ` ${words.t.sample.missing}` : null}
              </div>
            ) : null}
          </>
        ) : null}

        {tab === "tailor" && !sample ? (
          <div className="grid justify-items-start gap-3 text-[14px] leading-[1.5] text-neutral-600 [&_b]:text-neutral-950">
            <p>
              {rich(t.tailor, { company: job.company })}
              {realFit && realFit.missing.length
                ? ` ${fmt(t.asksForAdd, { skills: realFit.missing.slice(0, 3).join(", ") })}`
                : null}
            </p>
            <a
              className={btn(
                "ink",
                "sm",
                "max-sm:in-[.b-job-sheet_.b-p-acts]:h-11.5 max-sm:in-[.b-job-sheet_.b-p-acts]:flex-1",
              )}
              href={tailorHref(job.id, !!viewer.user)}
            >
              {viewer.user ? t.tailorButton : t.tailorSignIn}
            </a>
            {viewer.user && !viewer.pro ? (
              <p className="text-[13px] whitespace-nowrap text-[#616161] wide:in-[.b-board.b-open_.b-jx]:hidden sm:in-[.b-board:not(.b-co-board)_.b-row]:text-[12px] [&::first-letter]:uppercase">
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
            <div className="rounded-md bg-[#fffefb] px-4.5 py-4 text-[13.5px] leading-[1.6] shadow-edge [&_h6]:m-0 [&_h6]:text-[15px]">
              <h6>{SAMPLE_RESUME.name}</h6>
              <div className="mb-2 text-[12px] text-soft">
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
                className="mb-1.75 text-[13px] leading-[1.5] text-neutral-600"
                style={{ display: "flex", justifyContent: "space-between", margin: 0 }}
              >
                <span>{fmt(words.t.sample.skills, { company: job.company })}</span>
                <b style={{ color: "var(--color-pen-700)" }}>
                  {fmt(words.t.sample.of, {
                    have: playing ? Math.max(have.length, job.skills.length - 1) : have.length,
                    count: job.skills.length,
                  })}
                </b>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-md bg-rule">
                <i
                  className="block h-full bg-pen-600 transition-[width] duration-1400 ease-out"
                  style={{ width: playing ? "86%" : "58%" }}
                />
              </div>
            </div>
            <div
              className="mb-1.75 text-[13px] leading-[1.5] text-neutral-600"
              style={{ margin: 0 }}
            >
              {words.t.sample.note}
            </div>
          </>
        ) : null}

        {tab === "apply" ? (
          <>
            <ol className="flex flex-col gap-3 [counter-reset:step] [&_b]:font-semibold [&_b]:text-neutral-950">
              <li className="relative pl-8.5 text-[13.5px] leading-[1.45] text-neutral-600 [counter-increment:step] before:absolute before:-top-px before:left-0 before:grid before:size-5.5 before:items-center before:justify-items-center before:rounded-full before:text-[12px] before:font-semibold before:text-neutral-950 before:shadow-[inset_0_0_0_1px_var(--color-neutral-200)] before:content-[counter(step)]">
                {rich(t.how1, { company: job.company })}
              </li>
              <li className="relative pl-8.5 text-[13.5px] leading-[1.45] text-neutral-600 [counter-increment:step] before:absolute before:-top-px before:left-0 before:grid before:size-5.5 before:items-center before:justify-items-center before:rounded-full before:text-[12px] before:font-semibold before:text-neutral-950 before:shadow-[inset_0_0_0_1px_var(--color-neutral-200)] before:content-[counter(step)]">
                {rich(t.how2)}
              </li>
              <li className="relative pl-8.5 text-[13.5px] leading-[1.45] text-neutral-600 [counter-increment:step] before:absolute before:-top-px before:left-0 before:grid before:size-5.5 before:items-center before:justify-items-center before:rounded-full before:text-[12px] before:font-semibold before:text-neutral-950 before:shadow-[inset_0_0_0_1px_var(--color-neutral-200)] before:content-[counter(step)]">
                {rich(t.how3)}
              </li>
            </ol>
            <button
              id="panel-apply-ext"
              type="button"
              className={btn(
                "ink",
                "sm",
                "max-sm:in-[.b-job-sheet_.b-p-acts]:h-11.5 max-sm:in-[.b-job-sheet_.b-p-acts]:flex-1",
              )}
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
