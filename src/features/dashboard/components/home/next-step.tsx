"use client";

import { picture } from "@/lib/assets/pictures";
import { ViewLink } from "@/features/dashboard/components/view-link";
import { useNow } from "@/features/studio/components/use-now";
import { useFormat, useMessages } from "@/i18n/client";
import type { StudioActions } from "../use-studio-actions";
import type { NextStep as Step } from "./next-steps";
import { HOME_LINK } from "./section";
import { stepView, type StepView } from "./step-view";
import type { UpNext } from "./use-up-next";

const TODO =
  "flex min-h-14 items-center justify-between gap-5 py-2 text-[15px] text-(--ink) not-first:border-t not-first:border-(--line)";

type Shown = Exclude<Step, { kind: "upload" }>;

function StepLink({ view, className }: { view: StepView; className: string }) {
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
    <ViewLink className={className} href={view.href}>
      {view.cta}
    </ViewLink>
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
    <section
      aria-labelledby="next-step"
      className="overflow-hidden rounded-[20px]! bg-white shadow-line"
    >
      <div className="grid grid-cols-[112px_minmax(0,1fr)_auto] items-center gap-7 py-[22px] pr-[30px] pl-[26px] max-sm:grid-cols-[72px_minmax(0,1fr)] max-sm:gap-x-4 max-sm:gap-y-3.5 max-sm:px-[18px] max-sm:py-5">
        {/* eslint-disable-next-line @next/next/no-img-element -- the Tools page's drawings, already the right size */}
        <img
          src={picture(`/board/tools/${view.art}.avif`)}
          width={320}
          height={368}
          alt=""
          className="w-28 max-sm:w-[72px]"
        />
        <div>
          <p className="text-[14px] leading-normal font-medium text-(--paint-blue-ink)">
            {t.home.nextStep}
            {view.badge ? <span className="text-(--paint-coral-ink)">: {view.badge}</span> : null}
          </p>
          <h2
            id="next-step"
            data-app-title=""
            className="mt-0.5 text-[27px] leading-[1.2] wrap-anywhere text-(--ink) max-sm:text-[23px]"
          >
            {view.title}
          </h2>
          <p className="mt-[5px] text-[15.5px] leading-normal text-(--ink-2)">{view.detail}</p>
        </div>
        <StepLink
          view={view}
          className="inline-flex h-12 items-center justify-center rounded-full bg-neutral-950 px-[26px] text-[15.5px] font-medium whitespace-nowrap text-white hover:bg-neutral-800 max-sm:col-span-full"
        />
      </div>
      {rest.length > 0 || setup ? (
        <ul
          className="border-t border-(--line) px-[30px] max-sm:px-[18px]"
          aria-label={t.home.moreToDo}
        >
          {rest.map((other) => (
            <li key={other.view.key} className={TODO}>
              <span>{other.view.title}</span>
              <StepLink
                view={other.view}
                className={`${HOME_LINK} max-w-[55%] shrink-0 text-right max-sm:text-[14.5px]`}
              />
            </li>
          ))}
          {setup ? (
            <li className={TODO}>
              <button
                type="button"
                className="py-1 text-[14px] text-(--ink-2) underline decoration-(--line-2) underline-offset-4 hover:text-(--ink) pointer-coarse:min-h-11"
                onClick={setup.hide}
              >
                {t.home.hideSetup}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </section>
  );
}
