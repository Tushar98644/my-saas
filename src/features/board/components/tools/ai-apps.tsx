"use client";

import { type ReactNode, useState } from "react";
import { copyText } from "@/components/ui/copy-text";
import { Tab, TabList, TabPanel, Tabs } from "@/components/ui/tabs";
import {
  Answer,
  ANSWER_LIST,
  ANSWER_NOTE,
  WORK_LINK,
  Workbench,
  WorkHalf,
} from "@/features/tools/components/shared/workbench";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";

type Words = Messages["boardTools"]["ai"];
type Steps = Messages["freeTools"]["mcp"];

// An address or a command to copy, whole in its box.
function Copied({ text, words }: { text: string; words: Words }) {
  const [done, setDone] = useState(false);
  return (
    <span className="mt-2 flex items-center gap-2 rounded-xl bg-(--surface-2) pr-1.5 pl-3.5 shadow-[inset_0_0_0_1px_var(--line-2)]">
      <code className="min-w-0 flex-1 [scrollbar-width:none] overflow-x-auto [font-family:ui-monospace,Menlo,monospace] text-[13px] whitespace-nowrap">
        {text}
      </code>
      <button
        className={cn(WORK_LINK, "min-h-11 flex-none cursor-pointer px-2 text-sm")}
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
  steps,
  words,
  server,
  command,
  children,
}: {
  steps: Steps;
  words: Words;
  server: string;
  command: string;
  // The small print under the steps.
  children: ReactNode;
}) {
  const address = <Copied text={server} words={words} />;
  // docs/mcp.md's steps; the apps' names stay as written.
  const apps = [
    {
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
    <Workbench>
      <WorkHalf id="mcp-app" title={words.pick}>
        <Tabs defaultValue="Claude">
          <TabList aria-label={words.pick} className="max-sm:flex max-sm:w-full">
            {apps.map(({ name }) => (
              <Tab key={name} value={name} className="max-sm:flex-1 max-sm:px-2">
                {name}
              </Tab>
            ))}
          </TabList>
          {apps.map(({ name, steps: list, note }) => (
            <TabPanel key={name} value={name} keepMounted className="text-[15px]/6.5 text-ink">
              <ol
                role="list"
                className={cn(
                  "grid grid-cols-[minmax(0,1fr)] gap-3",
                  list.length > 1 && "list-decimal pl-5 *:pl-1 marker:text-muted",
                )}
              >
                {list.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              {note ? <p className="mt-3 text-sm/6 text-muted">{note}</p> : null}
            </TabPanel>
          ))}
        </Tabs>
        <p className={cn(ANSWER_NOTE, "mt-auto [&_a]:underline [&_a]:underline-offset-3")}>
          {children}
        </p>
      </WorkHalf>
      <Answer id="mcp-answer" title={words.example} live={false}>
        <p className="max-w-[86%] self-end rounded-2xl bg-(--accent-soft) px-4 py-2.5 text-sm/5 text-(--accent-ink)">
          {words.ask}
        </p>
        <p className="text-sm/5 text-ink">{words.answer}</p>
        <ul className={ANSWER_LIST}>
          {Object.values(words.jobs).map((job) => (
            <li key={job} className="flex items-center justify-between gap-4">
              <span>
                <b className="block font-semibold">{job}</b>
                <span className="text-muted">{words.place}</span>
              </span>
              <span className="flex-none text-muted" aria-hidden>
                {words.open}
              </span>
            </li>
          ))}
        </ul>
      </Answer>
    </Workbench>
  );
}
