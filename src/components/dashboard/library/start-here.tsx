"use client";

import { picture } from "@/lib/pictures";
import { useProTools } from "@/components/account/pro-tools";
import { useMessages } from "@/i18n/client";
import type { StudioActions } from "../use-studio-actions";
import { ResumeDrop } from "./resume-drop";
import s from "./start.module.css";

// Its picture from the Tools page (scripts/drawings/tool-icons.mjs), so each step looks like the tool it opens.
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
      <section className={s.start} aria-label={start.touchTitle}>
        <ResumeDrop />
        <div>
          <h2 data-app-title="" className={s.small}>
            {start.nextTitle}
          </h2>
          <ol className={s.next}>
            {NEXT.map(({ id, art }) => (
              <li key={id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
                <img src={picture(`/board/tools/${art}.webp`)} width={320} height={368} alt="" />
                <span>
                  <b>{start.next[id].title}</b>
                  {start.next[id].text}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section aria-labelledby="other-ways">
        <h2 id="other-ways" data-app-title="" className={s.small}>
          {start.otherTitle}
        </h2>
        <ul className={s.others}>
          {others.map((way) => (
            <li key={way.label}>
              <button type="button" onClick={way.onSelect}>
                <b>
                  {way.label}
                  {way.pro ? <em className={s.pro}>Pro</em> : null}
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
