"use client";

import { picture } from "@/lib/assets/pictures";
import { useState } from "react";
import { useMessages } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { cn } from "@/lib/utils";
import { ApplyWindow } from "../tour/apply-window";
import { BOARD_PATHS, useBoardHref } from "../ui/links";
import { SiteNav } from "../ui/site-nav";
import type { BoardJob } from "../data/types";
import { btn, H1, H2 } from "../ui/ui";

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

// One of the Tools page's small pen drawings for each step.
function Art({ name }: { name: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already the right size and format
    <img
      src={picture(`/board/tools/${name}.avif`)}
      width={320}
      height={368}
      alt=""
      loading="lazy"
    />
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

export function ExtensionPage({ sample }: { sample: Messages["board"]["sample"] }) {
  const linkTo = useBoardHref();
  const t = useMessages("boardExtension");
  const [round, setRound] = useState(0);
  return (
    <div className="board">
      <SiteNav active="extension" />
      <main id="main" className="mx-auto max-w-310 px-10 max-sm:px-4 max-sm:py-0">
        <section className="grid grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] items-start gap-12 pt-7.5 pb-19 max-wide:grid-cols-1 max-wide:gap-9 max-sm:pt-4.5">
          <div>
            <h1 className={H1}>{t.h1}</h1>
            <p className="mt-4 text-[16px] leading-[1.6] text-pretty text-neutral-600">{t.lede}</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <a className={btn("ink", "lg")} href={STORE} target="_blank" rel="noreferrer">
                {t.add}
              </a>
              <a className={btn("light", "lg")} href="#how">
                {t.seeHow}
              </a>
            </div>
            <p className="mt-3 text-[13.5px] leading-[1.6] text-pretty text-[#616161]">{t.needs}</p>
          </div>
          <div className="b-demo relative">
            <ApplyWindow key={round} t={sample} job={SAMPLE_JOB} inline />
            <button
              type="button"
              className="absolute right-3 -bottom-10 cursor-pointer text-[13px] text-neutral-600 underline decoration-[#c9c9c9] underline-offset-3 max-sm:static max-sm:mx-auto max-sm:mt-1 max-sm:mb-0 max-sm:block max-sm:min-h-11"
              onClick={() => setRound((r) => r + 1)}
            >
              {t.again}
            </button>
          </div>
        </section>

        <section
          id="how"
          className="grid grid-cols-[260px_minmax(0,1fr)] gap-10 border-t border-neutral-200 py-10 max-[901px]:grid-cols-1 max-[901px]:gap-3.5 [&>h2]:m-0 [&>h2]:font-title [&>h2]:text-[30px] [&>h2]:leading-[1.15] [&>h2]:font-normal [&>h2]:tracking-[-0.015em] [&>h2]:text-neutral-950"
        >
          <h2>{t.how}</h2>
          <ol className="grid grid-cols-3 gap-8 pt-1 [counter-reset:step] max-sm:grid-cols-1 max-sm:gap-5 [&_b]:text-[15.5px] [&_b]:font-semibold [&_b]:tracking-[-0.005em] [&_b]:text-neutral-950 [&_b]:before:content-[counter(step)_'._'] [&_img]:mt-0 [&_img]:mr-0 [&_img]:mb-2.5 [&_img]:-ml-2 [&_img]:block [&_img]:h-26 [&_img]:w-auto [&_li]:grid [&_li]:content-start [&_li]:gap-1 [&_li]:text-[14.5px] [&_li]:leading-[1.55] [&_li]:text-neutral-600 [&_li]:[counter-increment:step]">
            {STEPS.map(([key, art]) => (
              <li key={key}>
                <Art name={art} />
                <b>{t.steps[key].title}</b>
                <span>{t.steps[key].text}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid grid-cols-[260px_minmax(0,1fr)] gap-10 border-t border-neutral-200 py-10 max-[901px]:grid-cols-1 max-[901px]:gap-3.5">
          <h2 className={H2}>{t.does}</h2>
          <dl className="grid grid-cols-2 gap-x-9 gap-y-6.5 pt-1 max-sm:grid-cols-1 max-sm:gap-5">
            {FEATURES.map(([key, plan]) => (
              <div key={key}>
                <dt className="flex items-baseline gap-2.5 text-[15.5px] font-semibold tracking-[-0.005em] text-neutral-950">
                  {t.features[key].title}{" "}
                  <span
                    className={cn(
                      "text-[13.5px] font-medium text-[#616161]",
                      plan === "pro" ? "text-pen-600" : undefined,
                    )}
                  >
                    {t[plan]}
                  </span>
                </dt>
                <dd className="mt-0.75 text-[14.5px] leading-[1.55] text-pretty text-neutral-600">
                  {t.features[key].text}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="flex items-center justify-between gap-8 border-t border-neutral-200 pt-10 pb-27.5 max-wide:flex-col max-wide:items-start max-sm:pb-18">
          <div className="last:m-0 last:flex-none">
            <h2 className={H2}>{t.end.title}</h2>
            <p className="mt-1.5 max-w-[56ch] text-[15.5px] leading-[1.55] text-neutral-600">
              {t.end.text}
            </p>
          </div>
          <div className="mt-7 flex flex-wrap gap-2.5 last:m-0 last:flex-none">
            <a className={btn("ink", "lg")} href={STORE} target="_blank" rel="noreferrer">
              {t.add}
            </a>
            <a className={btn("light", "lg")} href={linkTo(BOARD_PATHS.jobs)}>
              {t.browse}
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
