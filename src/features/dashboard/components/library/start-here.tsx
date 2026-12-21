"use client";

import { picture } from "@/lib/assets/pictures";
import { useProTools } from "@/features/account/components/pro-tools";
import { useMessages } from "@/i18n/client";
import type { StudioActions } from "../use-studio-actions";
import { ProTag } from "./looks";
import { ResumeDrop } from "./resume-drop";

const TITLE = "text-[24px] leading-[1.2] text-(--ink)";

// Its picture from the Tools page (scripts/assets/drawings/tool-icons.mjs), so each step looks like the tool it opens.
const NEXT = [
  { id: "read", art: "resume-checker" },
  { id: "fix", art: "line-checker" },
  { id: "jobs", art: "job-match" },
] as const;

// For someone with no resume of their own yet: the place to add one, what happens then, and the other ways in.
export function StartHere({ actions, hasSample }: { actions: StudioActions; hasSample: boolean }) {
  const { start, newResume } = useMessages("dashboard");
  const pro = useProTools();
  const others = [
    { label: newResume.scratchLabel, detail: newResume.scratchDetail, onSelect: actions.scratch },
    {
      label: newResume.guidedLabel,
      detail: newResume.guidedDetail,
      onSelect: actions.guided,
      pro: pro === false,
    },
    {
      label: newResume.linkedinLabel,
      detail: newResume.linkedinDetail,
      onSelect: actions.linkedin,
    },
    {
      label: hasSample ? start.sampleAgain : newResume.sampleLabel,
      detail: newResume.sampleDetail,
      onSelect: actions.sample,
    },
  ];
  return (
    <>
      <section
        className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-x-[52px] gap-y-7 max-[1000px]:grid-cols-1 max-sm:gap-[30px]"
        aria-label={start.touchTitle}
      >
        <ResumeDrop />
        <div>
          <h2 data-app-title="" className={TITLE}>
            {start.nextTitle}
          </h2>
          <ol className="mt-[18px] grid gap-[22px]">
            {NEXT.map(({ id, art }) => (
              <li
                key={id}
                className="grid grid-cols-[68px_minmax(0,1fr)] items-center gap-[18px] text-[14.5px] leading-normal text-(--ink-2)"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
                <img
                  src={picture(`/board/tools/${art}.webp`)}
                  width={320}
                  height={368}
                  alt=""
                  className="w-17"
                />
                <span>
                  <b className="block text-[16px] font-semibold tracking-[-0.005em] text-(--ink)">
                    {start.next[id].title}
                  </b>
                  {start.next[id].text}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section aria-labelledby="other-ways">
        <h2 id="other-ways" data-app-title="" className={TITLE}>
          {start.otherTitle}
        </h2>
        <ul className="mt-3.5 grid grid-cols-4 overflow-hidden rounded-[18px] bg-white shadow-line max-[1000px]:grid-cols-2 max-sm:grid-cols-1">
          {others.map((way) => (
            <li
              key={way.label}
              className="border-(--line) max-sm:not-first:border-t min-[1000px]:not-first:border-l sm:max-[1000px]:even:border-l sm:max-[1000px]:nth-[n+3]:border-t"
            >
              <button
                type="button"
                onClick={way.onSelect}
                className="group flex size-full flex-col px-5 pt-[18px] pb-5 text-left text-[14px] leading-normal text-(--ink-2) focus-visible:rounded-2xl focus-visible:-outline-offset-3 max-sm:px-[18px] max-sm:pt-[15px] max-sm:pb-4"
              >
                <b className="mb-1 flex items-center text-[15.5px] font-semibold text-(--ink) group-hover:underline group-hover:decoration-(--paint-sky) group-hover:decoration-2 group-hover:underline-offset-4">
                  {way.label}
                  {way.pro ? <ProTag /> : null}
                </b>
                {way.detail}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
