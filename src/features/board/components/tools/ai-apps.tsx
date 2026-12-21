"use client";

import { type ReactNode, useId, useState } from "react";
import { copyText } from "@/components/ui/copy-text";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import { Sketch } from "../search/picks";
import { H2 } from "../ui/ui";

type Words = Messages["boardTools"]["ai"];
type Steps = Messages["freeTools"]["mcp"];

function Copied({ text, words }: { text: string; words: Words }) {
  const [done, setDone] = useState(false);
  return (
    <span className="mt-2 flex max-w-full items-center gap-2 rounded-[14px] bg-page py-1.25 pr-1.25 pl-3.5 shadow-[inset_0_0_0_1px_var(--hair,#e3e4ec)]">
      <code className="min-w-0 flex-1 [scrollbar-width:none] overflow-x-auto [font-family:ui-monospace,Menlo,monospace] text-[13.5px] whitespace-nowrap">
        {text}
      </code>
      <button
        className="h-8 flex-none cursor-pointer rounded-full bg-white px-3.5 text-[13.5px] leading-8 font-medium text-neutral-950 shadow-[0_0_0_1px_rgb(20_30_90/0.1)] hover:shadow-[0_0_0_1px_var(--paint)]"
        type="button"
        onClick={async () => {
          if (!(await copyText(text, "", { quiet: true, words: { ...words, paste: "" } }))) return;
          setDone(true);
          setTimeout(() => setDone(false), 2_000);
        }}
      >
        <span aria-live="polite">{done ? words.copied : words.copy}</span>
      </button>
    </span>
  );
}

// Otto Jobs inside other apps: the steps for each app beside what an answer there looks like.
export function AiApps({
  id,
  steps,
  words,
  server,
  command,
  children,
}: {
  id: string;
  steps: Steps;
  words: Words;
  server: string;
  command: string;
  // The small print under the steps.
  children: ReactNode;
}) {
  const [app, setApp] = useState("claude");
  const key = useId();
  const address = <Copied text={server} words={words} />;
  // docs/mcp.md's steps; the apps' names stay as written.
  const apps = [
    {
      id: "claude",
      name: "Claude",
      steps: [
        steps.claude.one,
        <>
          {steps.claude.two} {address}
        </>,
        steps.claude.three,
      ],
      note: steps.claude.team,
    },
    {
      id: "chatgpt",
      name: "ChatGPT",
      steps: [
        steps.chatgpt.one,
        <>
          {steps.chatgpt.two} {address}
        </>,
        steps.chatgpt.three,
      ],
      note: steps.chatgpt.plans,
    },
    {
      id: "code",
      name: "Claude Code",
      steps: [
        <>
          {steps.claudeCode} <Copied text={command} words={words} />
        </>,
      ],
      note: "",
    },
  ];
  return (
    <section
      id={id}
      className="t-wide float-none clear-left mt-4 grid w-auto scroll-mt-22.5 grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] overflow-hidden rounded-[20px] bg-white shadow-[0_0_0_1px_var(--hair,#e3e4ec)] max-sm:grid-cols-1 max-sm:rounded-[18px] [&_h2]:m-0 [&_h2]:bg-transparent [&_h2]:p-0 [&_h2]:font-title [&_h2]:text-[22px] [&_h2]:leading-[1.25] [&_h2]:font-normal [&_h2]:tracking-[-0.015em] [&_h2]:text-balance [&_h2]:text-neutral-950"
      data-paint="iris"
      aria-labelledby="tools-mcp"
    >
      <div className="px-8 pt-7.5 pb-7 max-sm:px-4.5 max-sm:py-5.5 [&_li]:grid [&_li]:grid-cols-[26px_minmax(0,1fr)] [&_li]:gap-3 [&_li]:text-[15px] [&_li]:leading-6.5 [&_li]:text-neutral-950 [&_li]:[counter-increment:step] [&_li]:before:grid [&_li]:before:size-6.5 [&_li]:before:items-center [&_li]:before:justify-items-center [&_li]:before:rounded-full [&_li]:before:bg-(--soft) [&_li]:before:text-[13px] [&_li]:before:font-semibold [&_li]:before:text-(--deep) [&_li]:before:content-[counter(step)] [&_ol]:mx-0 [&_ol]:mt-4.5 [&_ol]:mb-0 [&_ol]:grid [&_ol]:list-none [&_ol]:gap-3 [&_ol]:p-0 [&_ol]:[counter-reset:step]">
        <h2 id="tools-mcp" className={H2}>
          {steps.title}
        </h2>
        <p className="mt-2.5 max-w-[56ch] text-[15.5px] leading-[1.55] text-pretty text-neutral-600">
          {steps.intro}
        </p>
        <div
          className="mt-5 inline-flex gap-0.5 rounded-full bg-page p-1 shadow-[inset_0_0_0_1px_var(--hair,#e3e4ec)]"
          role="group"
          aria-label={words.pick}
        >
          {apps.map(({ id: each, name }) => (
            <button
              className="h-8.5 cursor-pointer rounded-full px-3.75 text-[14px] font-medium whitespace-nowrap text-neutral-600 hover:text-neutral-950 aria-pressed:bg-white aria-pressed:text-neutral-950 aria-pressed:shadow-[0_0_0_1px_rgb(20_30_90/0.08),0_1px_3px_rgb(20_30_90/0.1)]"
              key={each}
              type="button"
              aria-pressed={app === each}
              aria-controls={`${key}${each}`}
              onClick={() => setApp(each)}
            >
              {name}
            </button>
          ))}
        </div>
        {apps.map(({ id: each, name, steps: list, note }) => (
          <div key={each} id={`${key}${each}`} hidden={app !== each}>
            <h3 className="sr-only">{name}</h3>
            <ol
              className={cn(list.length === 1 && "[&_li]:grid-cols-1 [&_li]:before:content-[none]")}
            >
              {list.map((step, i) => (
                <li key={i}>
                  <div>{step}</div>
                </li>
              ))}
            </ol>
            {note ? (
              <p className="mt-3.5 text-[14px] leading-[1.5] text-neutral-600">{note}</p>
            ) : null}
          </div>
        ))}
        <p className="mt-5 border-t border-[#ecedf3] pt-4 text-[13.5px] leading-[1.55] text-pretty text-neutral-600 [&_a]:underline [&_a]:underline-offset-3">
          {children}
        </p>
      </div>
      <div
        className="flex flex-col justify-center gap-3.5 bg-(--soft) p-8 max-sm:px-4.5 max-sm:py-5.5 [&_p]:m-0"
        role="img"
        aria-label={`${words.example}: ${words.ask}`}
      >
        <p className="max-w-[86%] self-end rounded-tl-[18px] rounded-tr-[18px] rounded-br-[5px] rounded-bl-[18px] bg-(--deep) px-4 py-2.5 text-[14.5px] leading-[1.45] text-white">
          {words.ask}
        </p>
        <div className="rounded-tl-[5px] rounded-tr-[18px] rounded-br-[18px] rounded-bl-[18px] bg-white px-4.5 pt-4 pb-2 shadow-[0_1px_3px_rgb(40_30_110/0.08)] [&_li]:grid [&_li]:grid-cols-[minmax(0,1fr)_auto] [&_li]:items-center [&_li]:gap-x-3 [&_li]:gap-y-px [&_li]:border-t [&_li]:border-[#ecedf3] [&_li]:px-0 [&_li]:py-2.5 [&_li_b]:text-[14.5px] [&_li_b]:font-semibold [&_li_small]:col-start-2 [&_li_small]:row-[1/3] [&_li_small]:rounded-full [&_li_small]:px-3 [&_li_small]:py-1 [&_li_small]:text-[13px] [&_li_small]:font-medium [&_li_small]:shadow-[inset_0_0_0_1px_#d4d5de] [&_li_span]:row-start-2 [&_li_span]:text-[13.5px] [&_li_span]:text-neutral-600 [&_p]:flex [&_p]:items-center [&_p]:gap-2.25 [&_p]:text-[14.5px] [&_p]:text-neutral-950 [&_ul]:mx-0 [&_ul]:mt-2.5 [&_ul]:mb-0 [&_ul]:list-none [&_ul]:p-0">
          <p>
            <Sketch name="job" size={20} />
            {words.answer}
          </p>
          <ul>
            {Object.values(words.jobs).map((job) => (
              <li key={job}>
                <b>{job}</b>
                <span>{words.place}</span>
                <small>{words.open}</small>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
