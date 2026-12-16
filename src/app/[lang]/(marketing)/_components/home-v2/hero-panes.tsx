import type { ReactNode } from "react";
import { fmt } from "@/i18n/format";
import { MessagesProvider } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { rich } from "@/i18n/rich";
import { cn } from "@/lib/utils";
import type { HomeContext } from "./context";
import p from "./hero-panes.module.css";
import { Icon, type IconName } from "./icons";
import { OTTO_MARK, SAMPLE } from "./sample";
import { HeroDeckLazy } from "./hero-deck-lazy";
import ui from "./ui.module.css";

export type HeroMessages = Messages["homeHero"];

const C = SAMPLE.companies;
// What the real Jobs deck reads; only these reach the browser.
export const DECK_NAMESPACES = ["jobs", "jobsShared", "otto", "applications"] as const;
export type DeckWords = { locale: Locale; messages: Partial<Messages> };

// The mark is a 1 KB SVG drawn several times, so one cached file beats inlining it.
export function OttoMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a tiny static SVG; next/image adds nothing here
    <img
      src={OTTO_MARK}
      alt=""
      width={22}
      height={22}
      decoding="async"
      className={cn(p.mark, className)}
    />
  );
}

type FieldState = "ok" | "warn" | "you";

export type FieldRow = { label: string; value: string; state: FieldState };

const STATE_CLASS: Record<FieldState, string | undefined> = {
  ok: p.ok,
  warn: p.warn,
  you: p.you,
};

export function Status({ state }: { state: FieldState }) {
  return (
    <span className={cn(p.st, STATE_CLASS[state])}>
      <Icon name={state === "ok" ? "check" : "alert"} />
    </span>
  );
}

export function Fields({ rows, className }: { rows: readonly FieldRow[]; className?: string }) {
  return (
    <ul className={cn(p.fields, className)}>
      {rows.map((row) => (
        <li key={row.label} className={cn(row.state === "warn" && p.w, row.state === "you" && p.x)}>
          <Status state={row.state} />
          {row.label}
          <span className={p.r}>{row.value}</span>
        </li>
      ))}
    </ul>
  );
}

type NavKey = keyof HeroMessages["app"]["nav"];

// The app's sidebar, in its order (dashboard nav.ts).
const NAV: readonly (readonly [NavKey, IconName])[] = [
  ["home", "house"],
  ["resumes", "file"],
  ["jobs", "search"],
  ["applications", "brief"],
];

function AppSide({ t, on }: { t: HeroMessages; on: NavKey }) {
  return (
    <div className={p.side}>
      <div className={p.brand}>
        <OttoMark className={p.brandMark} />
        {SAMPLE.brand}
      </div>
      <span className={cn(p.key, p.newKey)}>
        <Icon name="plus" />
        {t.app.newResume}
        <Icon name="chev" className={p.down} />
      </span>
      <div className={p.nav}>
        {NAV.map(([key, icon]) => (
          <span key={key} className={cn(p.navI, key === on && p.on)}>
            <Icon name={icon} />
            {t.app.nav[key]}
            {key === "resumes" ? <span className={p.count}>{SAMPLE.resumes}</span> : null}
          </span>
        ))}
      </div>
      <div className={p.me}>
        <span className={p.avatar}>{SAMPLE.initial}</span>
        <div>
          {SAMPLE.person}
          <small>{SAMPLE.email}</small>
        </div>
      </div>
    </div>
  );
}

// The sidebar on the canvas, the page on a raised white sheet beside it.
function AppFrame({ t, on, children }: { t: HeroMessages; on: NavKey; children: ReactNode }) {
  return (
    <div className={p.app} aria-hidden="true">
      <AppSide t={t} on={on} />
      <div className={p.sheet}>
        <div className={p.page}>{children}</div>
      </div>
    </div>
  );
}

// "117,000+ open jobs · updated 29 Nov 2026" from the live job list; leaves out what isn't known.
export function jobsLine(t: HeroMessages, ctx: Pick<HomeContext, "openJobs" | "jobsUpdated">) {
  const parts = [
    ctx.openJobs ? fmt(t.jobsView.open, { count: ctx.openJobs }) : null,
    ctx.jobsUpdated ? fmt(t.jobsView.updated, { date: ctx.jobsUpdated }) : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : t.jobsView.ranked;
}

export function MatchPill({ t, strong }: { t: HeroMessages; strong: boolean }) {
  return (
    <span className={cn(p.fit, strong && p.strong)}>
      <i />
      {strong ? t.match.strong : t.match.good}
    </span>
  );
}

// The ranked list's card: Otto's count, what it looks for, then each job with the reason it fits.
export function JobList({ t }: { t: HeroMessages }) {
  const { jobsView, jobs } = t;
  const rows = [
    { co: C.northwind, ...jobs.northwind, strong: true },
    { co: C.fabrikam, ...jobs.fabrikam, strong: true },
    { co: C.tailspin, ...jobs.tailspin, strong: false },
  ];
  return (
    <div className={p.card}>
      <div className={p.found}>
        <div className={p.foundT}>
          <OttoMark />
          <span>{rich(jobsView.found)}</span>
        </div>
        <div className={p.looking}>
          {jobsView.looking}
          {Object.values(jobsView.chips).map((chip) => (
            <span key={chip}>{chip}</span>
          ))}
        </div>
      </div>
      {rows.map((row, index) => (
        <div key={row.co} className={p.job}>
          <span className={p.co}>{index + 1}</span>
          <div>
            <div className={p.jobT}>{row.title}</div>
            <div className={p.jobM}>
              <b>{row.co}</b> · {row.place}
            </div>
            <div className={p.why}>{row.why}</div>
            <div className={p.acts}>
              <span className={p.key}>
                <Icon name="scan" />
                {jobsView.tailor}
              </span>
              <span className={ui.abtn}>{jobsView.save}</span>
            </div>
          </div>
          <MatchPill t={t} strong={row.strong} />
        </div>
      ))}
    </div>
  );
}

// The Jobs page: the real deck with sample jobs (hero-deck.tsx), its header beside the phone.
export function JobsPane({
  t,
  ctx,
  deck,
}: {
  t: HeroMessages;
  ctx: Pick<HomeContext, "openJobs" | "jobsUpdated">;
  deck: DeckWords;
}) {
  const { jobsView, jobs } = t;
  return (
    <>
      <p className="sr-only">{jobsView.sr}</p>
      <AppFrame t={t} on="jobs">
        <MessagesProvider locale={deck.locale} messages={deck.messages}>
          <div className={p.deck}>
            <HeroDeckLazy
              jobs={[
                { co: C.northwind, ...jobs.northwind, strong: true },
                { co: C.fabrikam, ...jobs.fabrikam, strong: true },
                { co: C.tailspin, ...jobs.tailspin, strong: false },
              ]}
              done={jobsView.swipe.done}
              again={jobsView.swipe.again}
              side={
                <div className={p.unzoom}>
                  <div className={p.head}>
                    <div>
                      <div className={p.eyebrow}>
                        {jobsView.eyebrow} · {jobsLine(t, ctx)}
                      </div>
                      <div className={p.h1}>{jobsView.title}</div>
                      <div className={p.lede}>{jobsView.lede}</div>
                    </div>
                    <div className={p.seg}>
                      <span className={p.on}>
                        <Icon name="layers" />
                        {jobsView.cards}
                      </span>
                      <span>
                        <Icon name="map" />
                        {jobsView.map}
                      </span>
                    </div>
                  </div>
                </div>
              }
            />
          </div>
        </MessagesProvider>
      </AppFrame>
    </>
  );
}

export function ChromePane({ t }: { t: HeroMessages }) {
  const { chrome, jobs } = t;
  const f = chrome.fields;
  const steps = [
    { label: chrome.steps.contact, state: "ok" },
    { label: chrome.steps.resume, state: "ok" },
    { label: chrome.steps.links, state: "ok" },
    { label: chrome.steps.answers, state: "now" },
    { label: chrome.steps.visa, state: "you" },
    { label: chrome.steps.review, state: "todo" },
  ] as const;
  return (
    <>
      <p className="sr-only">{fmt(chrome.sr, { site: SAMPLE.site })}</p>
      <div className={cn(p.app, p.web)} aria-hidden="true">
        <div className={p.form}>
          <div className={p.webH}>
            <span className={p.webLogo}>
              <i />
              {C.northwind}
            </span>
            <span>{chrome.nav.careers}</span>
            <span>{chrome.nav.teams}</span>
            <span>{fmt(chrome.nav.life, { company: C.northwind })}</span>
            <span className={p.webS}>{t.sample.site}</span>
          </div>
          <div className={p.webB}>
            <div className={p.webK}>{chrome.kicker}</div>
            <div className={p.jobH}>{jobs.northwind.title}</div>
            <div className={p.coLine}>
              {chrome.apply} · {t.sample.form}
            </div>
            <div className={p.fgrid}>
              <div>
                <span className={p.fl}>{f.name}</span>
                <div className={cn(p.inp, p.done)}>{SAMPLE.person}</div>
              </div>
              <div>
                <span className={p.fl}>{f.email}</span>
                <div className={cn(p.inp, p.done)}>{SAMPLE.email}</div>
              </div>
              <div>
                <span className={p.fl}>{f.resume}</span>
                <div className={cn(p.inp, p.done)}>
                  <span className={p.file}>
                    <Icon name="file" />
                    {SAMPLE.file}
                  </span>
                </div>
              </div>
              <div>
                <span className={p.fl}>
                  {f.visa}
                  <span className={p.needTag}>{chrome.needs}</span>
                </span>
                <div className={cn(p.inp, p.need)}>{f.select}</div>
              </div>
              <div className={p.full}>
                <span className={p.fl}>{f.why}</span>
                <div className={p.ta}>
                  {fmt(chrome.answer, { before: C.tailspin, company: C.northwind })}
                  <span className={p.caret} />
                  <br />
                  <span className={p.from}>
                    <Icon name="spark" />
                    {chrome.fromSaved}
                  </span>
                </div>
              </div>
            </div>
            <div className={p.submitRow}>
              <span className={p.ghSubmit}>{chrome.submit}</span>
              <span className={p.callout}>
                <Icon name="arrow" />
                {chrome.onlyYou}
              </span>
            </div>
          </div>
        </div>
        <div className={p.ottoPane}>
          <div className={p.opH}>
            <OttoMark />
            {SAMPLE.otto}
            <span className={p.opN}>{SAMPLE.fillStep}</span>
          </div>
          <div className={p.opT}>{rich(chrome.filling)}</div>
          <div className={p.opBar}>
            <i />
          </div>
          <ul className={p.opSteps}>
            {steps.map((step) => (
              <li key={step.label} className={cn(step.state === "ok" && p.d)}>
                {step.state === "ok" || step.state === "you" ? (
                  <Status state={step.state} />
                ) : (
                  <span className={cn(p.st, step.state === "now" ? p.now : p.todo)} />
                )}
                {step.label}
              </li>
            ))}
          </ul>
          <div className={p.opNote}>{rich(chrome.never)}</div>
        </div>
      </div>
    </>
  );
}
