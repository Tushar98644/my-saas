"use client";

import { useEffect, useState } from "react";
import { lazyComponent, Lazy } from "@/components/ui/lazy";
import { PLANS, PRO_FROM_USD } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { titleText } from "../ui/format";
import { FullPost } from "./full-post";
import { LockIcon } from "../ui/icons";
import { JobCompany } from "./job-company";
import { JobMore } from "./job-more";
import { FitBadge, FitRing, FIT_SHOWN, fitLevel, PILL, SaveButton } from "./job-row";
import { BOARD_PATHS, tailorHref, useBoardHref } from "../ui/links";
import { Logo } from "../ui/logo";
import { openProSheet } from "../pro/pro-sheet";
import { matchedSkills, SAMPLE_RESUME, sampleFit } from "../tour/sample-resume";
import { CloseIcon } from "../ui/sheet";
import type { BoardFit, BoardJob } from "../data/types";
import { btn } from "../ui/ui";
import { useApplyLink } from "./use-saved";
import { useSettledValue } from "../search/use-settled";
import { useViewer } from "../search/use-viewer";
import { useBoardWords, USUAL_NEAR, type BoardWords } from "../ui/words";

// Only for someone who asks how applying works.
const applyWindow = lazyComponent(() => import("../tour/apply-window").then((m) => m.ApplyWindow));

const SMALL = "text-[13px] leading-[1.5] text-neutral-600";
const BOX = "rounded-[10px] bg-[#f7f8fc] px-3";
const BOXED = `${BOX} py-2.25 shadow-[inset_0_0_0_1px_var(--color-neutral-200)]`;
const MAIN_BUTTON = btn(
  "ink",
  "md",
  "max-sm:in-[.b-job-sheet]:h-11.5 max-sm:in-[.b-job-sheet]:flex-1",
);

// The red pen: the old line is struck through, then the new words write themselves in.
function PenLine({ before, after, delay }: { before: string; after: string; delay: number }) {
  const [typed, setTyped] = useState<string | null>(null);
  useEffect(() => {
    let timer = window.setTimeout(() => {
      setTyped("");
      timer = window.setTimeout(write, 420, 1);
    }, delay);
    const write = (chars: number) => {
      setTyped(after.slice(0, chars));
      if (chars < after.length) timer = window.setTimeout(write, 20, chars + 1);
    };
    return () => window.clearTimeout(timer);
  }, [after, delay]);
  return (
    <p className="mb-1">
      <span
        className={cn(
          "[background-image:linear-gradient(var(--color-alert),var(--color-alert))] [background-size:0%_1.5px] [background-position:0_58%] [background-repeat:no-repeat] transition-[background-size,color] duration-500",
          typed !== null && "[background-size:100%_1.5px] text-soft",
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

// Reading a post counts against an hourly limit, so running down the list with the arrow keys reads only the job the
// person stops at, and its company. A job opened any other way is read at once.
const ARROW_WAIT_MS = 250;
function useMayRead(id: string): boolean {
  const [byArrow, setByArrow] = useState(false);
  const settled = useSettledValue(id, ARROW_WAIT_MS);
  useEffect(() => {
    const note = (event: KeyboardEvent | PointerEvent) =>
      setByArrow("key" in event && (event.key === "ArrowDown" || event.key === "ArrowUp"));
    // Heard before the list itself hears it and opens the next job.
    window.addEventListener("keydown", note, true);
    window.addEventListener("pointerdown", note, true);
    return () => {
      window.removeEventListener("keydown", note, true);
      window.removeEventListener("pointerdown", note, true);
    };
  }, []);
  return !byArrow || settled === id;
}

type Fit = {
  // The tour's sample resume is on, in place of the person's own.
  sample: boolean;
  own: BoardFit | null;
  score: number | null;
  have: readonly string[];
};

// The job tab: its facts, how well it fits, the employer's post, the company and similar jobs.
function JobTab({
  job,
  fit: { sample, own, score, have },
  fitLocked,
  mayRead,
  onOpenJob,
}: {
  job: BoardJob;
  fit: Fit;
  fitLocked: boolean;
  mayRead: boolean;
  onOpenJob?: (job: BoardJob) => void;
}) {
  const words = useBoardWords();
  const { rich } = words;
  const t = words.t.panel;
  const { pro } = useMessages("boardFrame").nav;
  const linkTo = useBoardHref();
  const marked = sample || !!own;
  const { history } = job;
  const facts = [
    [t.pay, job.pay ? words.pay(job.pay, true) : t.noPay],
    job.workplace ? [t.workplace, words.workplace(job.workplace)] : null,
    job.type ? [t.type, words.type(job.type)] : null,
    job.level ? [t.level, words.level(job.level)] : null,
    job.visa ? [t.visa, t.visaYes] : null,
  ].filter((fact) => fact !== null);
  return (
    <>
      <dl className="grid grid-cols-[1.5fr_repeat(3,minmax(0,1fr))] gap-x-4.5 gap-y-4 border-b border-rule pt-0.5 pb-4.5 max-sm:grid-cols-2">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt className="text-[12.5px] text-[#616161]">{name}</dt>
            <dd className="mt-px text-[14.5px] leading-[1.35] font-semibold wrap-anywhere">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {job.pay?.ote || job.usual || history ? (
        <ul className="grid gap-2 text-[13.5px] leading-[1.5] text-neutral-600">
          {job.pay?.ote ? <li className={BOXED}>{words.t.pay.oteNote}</li> : null}
          {job.usual ? <li className={BOXED}>{usualLine(words, job, job.usual)}</li> : null}
          {history ? (
            <li className={BOXED}>
              <b className="font-semibold text-neutral-950">{words.history(history)}</b>.
              {history.posts >= 2 ? ` ${words.t.history.again}` : null}
            </li>
          ) : null}
        </ul>
      ) : null}
      <div>
        <div className={cn("mb-1.75 flex items-center gap-2", SMALL)}>
          {score !== null && own ? (
            <>
              {score >= FIT_SHOWN ? <FitRing fit={score} /> : null}
              <span>
                {rich(
                  t.fitLine,
                  { fit: words.t.fit[fitLevel(score)], pct: score, reason: own.reason },
                  {
                    b: (text) => (
                      <b className={score >= FIT_SHOWN ? "text-pen-700" : "text-neutral-950"}>
                        {text}
                      </b>
                    ),
                  },
                )}
                {score < FIT_SHOWN && own.missing.length
                  ? ` ${fmt(t.asksFor, { skills: own.missing.slice(0, 3).join(", ") })}`
                  : null}
              </span>
            </>
          ) : score !== null ? (
            <>
              <FitRing fit={score} />
              <span>
                {rich(words.t.sample.fit, {
                  pct: score,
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
                  <path d="M1 4l2.6 2.5L9 1" stroke="currentColor" strokeWidth="1.6" fill="none" />
                </svg>
              ) : null}
              {skill}
            </span>
          ))}
        </div>
      </div>
      {own?.notes.length ? (
        <ul className={cn("pl-4.5", SMALL)}>
          {own.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
      {fitLocked && !own ? (
        <button
          type="button"
          className="flex min-h-11.5 w-full cursor-pointer items-center gap-2.25 rounded-xl bg-[#f7f8fc] px-3.5 text-left text-[14px] font-medium text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-200)] hover:shadow-[inset_0_0_0_1px_#a3a3a3] [&_span]:ml-auto [&_span]:text-[13px] [&_span]:text-pen-600 [&_svg]:flex-none"
          onClick={() => openProSheet(t.fitLocked)}
        >
          <LockIcon />
          {t.fitLockedButton}
          <span>{pro}</span>
        </button>
      ) : null}
      {sample ? (
        <div className={cn(BOX, "py-2.5 text-[13.5px] leading-[1.5] text-neutral-600")}>
          {fmt(words.t.sample.why, { name: SAMPLE_RESUME.name, company: job.company })}
          {have.length < job.skills.length ? ` ${words.t.sample.missing}` : null}
        </div>
      ) : (
        <>
          <FullPost
            job={job}
            mayRead={mayRead}
            signInHref={linkTo(BOARD_PATHS.signIn, {
              next: linkTo(BOARD_PATHS.jobs, { job: job.id }),
            })}
          />
          {mayRead ? <JobCompany job={job} /> : null}
          <JobMore job={job} onOpen={onOpenJob} />
        </>
      )}
    </>
  );
}

// The way to a resume written for this job.
function TailorTab({ job, own }: { job: BoardJob; own: BoardFit | null }) {
  const { t: words, rich } = useBoardWords();
  const t = words.panel;
  const { user, pro } = useViewer();
  return (
    <div className="grid justify-items-start gap-3 text-[14px] leading-[1.5] text-neutral-600 [&_b]:text-neutral-950">
      <p>
        {rich(t.tailor, { company: job.company })}
        {own?.missing.length
          ? ` ${fmt(t.asksForAdd, { skills: own.missing.slice(0, 3).join(", ") })}`
          : null}
      </p>
      <a className={btn("ink", "sm")} href={tailorHref(job.id, !!user)}>
        {user ? t.tailorButton : t.tailorSignIn}
      </a>
      {user && !pro ? (
        <p className="text-[13px] text-[#616161]">
          {fmt(t.tailorLimits, { free: PLANS.free.limits.tailor, pro: PLANS.pro.limits.tailor })}
        </p>
      ) : null}
    </div>
  );
}

// The tour's: the red pen going over the sample resume for this job.
function SampleTailorTab({ job, have }: { job: BoardJob; have: number }) {
  const t = useBoardWords().t.sample;
  const count = job.skills.length;
  return (
    <>
      <div className="rounded-md bg-[#fffefb] px-4.5 py-4 text-[13.5px] leading-[1.6] shadow-edge">
        <h6 className="text-[15px]">{SAMPLE_RESUME.name}</h6>
        <div className="mb-2 text-[12px] text-soft">
          {SAMPLE_RESUME.headline}, {SAMPLE_RESUME.place}
        </div>
        {SAMPLE_RESUME.lines.before.map((line, i) => (
          <PenLine
            key={line}
            before={line}
            after={SAMPLE_RESUME.lines.after[i]!}
            delay={300 + i * 1500}
          />
        ))}
      </div>
      <div>
        <div className={cn("flex justify-between", SMALL)}>
          <span>{fmt(t.skills, { company: job.company })}</span>
          <b className="text-pen-700">{fmt(t.of, { have: Math.max(have, count - 1), count })}</b>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-md bg-rule">
          <i className="block h-full w-[86%] bg-pen-600 transition-[width] duration-1400 ease-out starting:w-[58%]" />
        </div>
      </div>
      <div className={SMALL}>{t.note}</div>
    </>
  );
}

// How applying works, step by step, and the window that shows it.
function ApplyTab({ job, onApply }: { job: BoardJob; onApply: () => void }) {
  const { t: words, rich } = useBoardWords();
  const t = words.panel;
  return (
    <>
      <ol className="flex flex-col gap-3 [counter-reset:step] [&_b]:font-semibold [&_b]:text-neutral-950">
        {[rich(t.how1, { company: job.company }), rich(t.how2), rich(t.how3)].map((line, i) => (
          <li
            key={i}
            className="relative pl-8.5 text-[13.5px] leading-[1.45] text-neutral-600 [counter-increment:step] before:absolute before:-top-px before:left-0 before:grid before:size-5.5 before:items-center before:justify-items-center before:rounded-full before:text-[12px] before:font-semibold before:text-neutral-950 before:shadow-[inset_0_0_0_1px_var(--color-neutral-200)] before:content-[counter(step)]"
          >
            {line}
          </li>
        ))}
      </ol>
      <button id="panel-apply-ext" type="button" className={btn("ink", "sm")} onClick={onApply}>
        {t.howButton}
      </button>
    </>
  );
}

type Tab = "job" | "tailor" | "apply";

export function JobPanel({
  job,
  sample = false,
  fit: own = null,
  fitLocked = false,
  onClose,
  onOpenJob,
}: {
  job: BoardJob;
  sample?: boolean;
  // The signed-in person's own fit for this job (GET /api/board/fit), when they have a resume.
  fit?: BoardFit | null;
  // Free, and this job is not one of the day's best matches: its fit is on Pro.
  fitLocked?: boolean;
  onClose: () => void;
  // Opens a similar job in place; without it the links go to the job board.
  onOpenJob?: (job: BoardJob) => void;
}) {
  const words = useBoardWords();
  const t = words.t.panel;
  const { pro } = useViewer();
  const openApplyLink = useApplyLink(job.id);
  const mayRead = useMayRead(job.id);
  // Another job starts on its first tab, with the apply window closed.
  const [at, setAt] = useState<{ job: string; tab: Tab; applying: boolean } | null>(null);
  const { tab, applying } = at?.job === job.id ? at : { tab: "job", applying: false };
  const show = (tab: Tab, applying = false) => setAt({ job: job.id, tab, applying });
  const fit: Fit = {
    sample,
    own,
    score: sample ? sampleFit(job) : (own?.score ?? null),
    have: sample ? matchedSkills(job) : job.skills.filter((skill) => own?.found.includes(skill)),
  };
  const tabs: [Tab, string][] = [
    ["job", sample ? t.tabFit : t.tabJob],
    ["tailor", t.tabTailor],
    ["apply", t.tabApply],
  ];

  return (
    <>
      <aside
        id="board-panel"
        className="sticky top-[calc(var(--navH)_+_8px)] flex max-h-[calc(100dvh_-_var(--navH)_-_24px)] flex-col overflow-hidden rounded-2xl bg-white shadow-lift in-[.b-job-sheet]:static in-[.b-job-sheet]:max-h-none in-[.b-job-sheet]:min-h-0 in-[.b-job-sheet]:flex-1 in-[.b-job-sheet]:rounded-none in-[.b-job-sheet]:shadow-none"
        aria-label={job.title}
      >
        <div className="b-p-head flex items-start gap-3.5 pt-5 pr-5 pb-3 pl-5.5 max-sm:in-[.b-job-sheet]:px-4 max-sm:in-[.b-job-sheet]:pt-4 max-sm:in-[.b-job-sheet]:pb-2.5 [&_h2]:m-0 [&_h2]:font-title [&_h2]:text-[30px] [&_h2]:leading-[1.08] [&_h2]:font-normal [&_h2]:text-balance max-sm:in-[.b-job-sheet]:[&_h2]:text-[26px] [&_p]:mt-1.25 [&_p]:text-[13.5px] [&_p]:text-neutral-600">
          <Logo company={job.company} src={job.logo} />
          <div className="min-w-0 flex-1">
            <p className="mb-1 flex flex-wrap gap-x-3 gap-y-0 text-[13.5px] text-neutral-600">
              <b className="font-semibold text-neutral-950">{job.company}</b>
              <span>
                {job.places
                  ? fmt(t.places, { place: job.place, count: words.n(job.places) })
                  : job.place}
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
            <CloseIcon />
          </button>
        </div>
        <div className="b-p-acts flex flex-wrap items-center gap-2 px-5.5 pb-4 max-sm:in-[.b-job-sheet]:order-10 max-sm:in-[.b-job-sheet]:border-t max-sm:in-[.b-job-sheet]:border-rule max-sm:in-[.b-job-sheet]:bg-white max-sm:in-[.b-job-sheet]:px-4 max-sm:in-[.b-job-sheet]:pt-2.5 max-sm:in-[.b-job-sheet]:pb-[calc(10px_+_env(safe-area-inset-bottom))]">
          {pro ? (
            <button type="button" className={MAIN_BUTTON} onClick={() => void openApplyLink()}>
              {fmt(t.applyOn, { company: job.company })}
            </button>
          ) : (
            <button
              id="panel-pro"
              type="button"
              className={MAIN_BUTTON}
              onClick={() => openProSheet(fmt(t.applyPro, { company: job.company }))}
            >
              <LockIcon />
              {t.getLink}
            </button>
          )}
          {pro ? (
            <SaveButton job={job} full />
          ) : (
            <button
              type="button"
              className={PILL}
              onClick={() => openProSheet(words.t.jobs.savePro)}
            >
              <LockIcon />
              {t.save}
            </button>
          )}
          {fit.score !== null && fit.score >= FIT_SHOWN ? <FitBadge fit={fit.score} /> : null}
          {pro ? null : (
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
              onClick={() => show(id)}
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
            <JobTab
              job={job}
              fit={fit}
              fitLocked={fitLocked}
              mayRead={mayRead}
              onOpenJob={onOpenJob}
            />
          ) : tab === "apply" ? (
            <ApplyTab job={job} onApply={() => show("apply", true)} />
          ) : sample ? (
            <SampleTailorTab job={job} have={fit.have.length} />
          ) : (
            <TailorTab job={job} own={own} />
          )}
        </div>
      </aside>
      {applying ? (
        <Lazy
          loader={applyWindow}
          wanted
          props={{ t: words.t.sample, job, onClose: () => show("apply") }}
        />
      ) : null}
    </>
  );
}
