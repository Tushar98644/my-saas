"use client";

import { picture } from "@/lib/pictures";
import Link from "next/link";
import { useNow } from "@/components/studio/use-now";
import { useFormat, useMessages } from "@/i18n/client";
import type { StudioActions } from "../use-studio-actions";
import s from "./home.module.css";
import type { NextStep as Step } from "./next-steps";
import { stepView, type StepView } from "./step-view";
import type { UpNext } from "./use-up-next";

type Shown = Exclude<Step, { kind: "upload" }>;

function StepLink({ view, className }: { view: StepView; className: string | undefined }) {
  if (view.onSelect)
    return (
      <button type="button" className={className} onClick={view.onSelect}>
        {view.cta}
      </button>
    );
  return view.external ? (
    <a className={className} href={view.href} target="_blank" rel="noreferrer">
      {view.cta}
    </a>
  ) : (
    <Link className={className} href={view.href}>
      {view.cta}
    </Link>
  );
}

// The one thing to do next, with its button; anything else waits as a line under it.
// matchesShown: today's matches are on the page already, so "See your matches" isn't a step.
export function NextStep({
  state,
  actions,
  matchesShown,
}: {
  state: UpNext;
  actions: StudioActions;
  matchesShown: boolean;
}) {
  const t = useMessages("dashboard");
  const format = useFormat();
  const now = useNow();
  const views = state.steps
    .filter((step): step is Shown => step.kind !== "upload")
    .filter((step) => !(matchesShown && step.kind === "setup" && step.id === "matches"))
    .map((step) => ({ step, view: stepView(step, state, actions, now, t, format) }));
  const [first, ...rest] = views;
  if (!first) return null;
  const { view } = first;
  const setup = views.some(({ step }) => step.kind === "setup") ? state.setup : null;
  return (
    <section aria-labelledby="next-step" className={s.step}>
      <div className={s.lead}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the Tools page's drawings, already the right size */}
        <img src={picture(`/board/tools/${view.art}.webp`)} width={320} height={368} alt="" />
        <div>
          <p className={s.label}>
            {t.home.nextStep}
            {view.badge ? <span className={s.when}>: {view.badge}</span> : null}
          </p>
          <h2 id="next-step" data-app-title="">
            {view.title}
          </h2>
          <p>{view.detail}</p>
        </div>
        <StepLink view={view} className={s.button} />
      </div>
      {rest.length > 0 || setup ? (
        <ul className={s.more} aria-label={t.home.moreToDo}>
          {rest.map((other) => (
            <li key={other.view.key}>
              <span>{other.view.title}</span>
              <StepLink view={other.view} className={s.link} />
            </li>
          ))}
          {setup ? (
            <li>
              <button type="button" className={s.hide} onClick={setup.hide}>
                {t.home.hideSetup}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </section>
  );
}
