"use client";

import { useState } from "react";
import { useMessages } from "@/i18n/client";
import { CHROME_STORE_URL } from "@/lib/extension/store";
import { cn } from "@/lib/utils";
import { ApplyWindow } from "./apply-window";
import s from "./board.module.css";
import { BOARD_PATHS, useBoardHref } from "./links";
import g from "./pages.module.css";
import { SiteNav } from "./site-nav";
import type { BoardJob } from "./types";

// A made-up company for the demo, so the page never suggests a partnership.
const SAMPLE_JOB: BoardJob = {
  id: "sample",
  title: "Product Designer",
  company: "Fieldwork",
  companySlug: null,
  logo: null,
  place: "Lisbon, Portugal",
  country: "PT",
  workplace: "hybrid",
  level: "mid",
  type: "full_time",
  pay: null,
  postedAt: new Date(0).toISOString(),
  skills: ["Figma", "Prototyping", "User research"],
  isNew: false,
  visa: false,
};

const STORE = CHROME_STORE_URL ?? "/extension";

// One of the Tools page's small pen drawings (scripts/drawings/tool-icons.mjs) for each step.
function Art({ name }: { name: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already the right size and format
    <img src={`/board/tools/${name}.webp`} width={320} height={368} alt="" loading="lazy" />
  );
}

const FEATURES = [
  ["match", "free"],
  ["rights", "free"],
  ["save", "free"],
  ["fill", "pro"],
  ["draft", "pro"],
  ["private", "free"],
] as const;

const STEPS = [
  ["open", "job-match"],
  ["fill", "extension"],
  ["check", "application-tracker"],
] as const;

export function ExtensionPage({ fixture = false }: { fixture?: boolean }) {
  const linkTo = useBoardHref();
  const t = useMessages("boardExtension");
  const [round, setRound] = useState(0);
  return (
    <div className={s.root}>
      <SiteNav active="extension" fixture={fixture} />
      <main id="main" className={s.wrap}>
        <section className={g.ext}>
          <div>
            <h1>{t.h1}</h1>
            <p>{t.lede}</p>
            <div className={s.ctaRow}>
              <a className={cn(s.btn, s.fern, s.big)} href={STORE} target="_blank" rel="noreferrer">
                {t.add}
              </a>
              <a className={cn(s.btn, s.line, s.big)} href="#how">
                {t.seeHow}
              </a>
            </div>
            <p className={g.fine}>{t.needs}</p>
          </div>
          <div className={s.demo}>
            <ApplyWindow key={round} job={SAMPLE_JOB} inline />
            <button type="button" className={s.replay} onClick={() => setRound((r) => r + 1)}>
              {t.again}
            </button>
          </div>
        </section>

        <section id="how" className={cn(g.split, g.line)}>
          <h2>{t.how}</h2>
          <ol className={g.steps}>
            {STEPS.map(([key, art]) => (
              <li key={key}>
                <Art name={art} />
                <b>{t.steps[key].title}</b>
                <span>{t.steps[key].text}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className={cn(g.split, g.line)}>
          <h2>{t.does}</h2>
          <dl className={g.does}>
            {FEATURES.map(([key, plan]) => (
              <div key={key}>
                <dt>
                  {t.features[key].title}{" "}
                  <span className={plan === "pro" ? g.proTag : undefined}>{t[plan]}</span>
                </dt>
                <dd>{t.features[key].text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={g.end}>
          <div>
            <h2 className={g.h2}>{t.end.title}</h2>
            <p>{t.end.text}</p>
          </div>
          <div className={s.ctaRow}>
            <a className={cn(s.btn, s.fern, s.big)} href={STORE} target="_blank" rel="noreferrer">
              {t.add}
            </a>
            <a className={cn(s.btn, s.line, s.big)} href={linkTo(BOARD_PATHS.jobs, fixture)}>
              {t.browse}
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
