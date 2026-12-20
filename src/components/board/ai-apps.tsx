"use client";

import { type ReactNode, useId, useState } from "react";
import { copyText } from "@/components/ui/copy-text";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import g from "./pages.module.css";
import { Sketch } from "./picks";
import t from "./tools-page.module.css";

type Words = Messages["boardTools"]["ai"];
type Steps = Messages["freeTools"]["mcp"];

function Copied({ text, words }: { text: string; words: Words }) {
  const [done, setDone] = useState(false);
  return (
    <span className={t.copyBox}>
      <code>{text}</code>
      <button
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
      className={cn(t.group, t.wide, t.aiCard)}
      data-paint="iris"
      aria-labelledby="tools-mcp"
    >
      <div className={t.aiSteps}>
        <h2 id="tools-mcp" className={g.h2}>
          {steps.title}
        </h2>
        <p>{steps.intro}</p>
        <div className={t.aiPick} role="group" aria-label={words.pick}>
          {apps.map(({ id: each, name }) => (
            <button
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
            <ol className={cn(list.length === 1 && t.one)}>
              {list.map((step, i) => (
                <li key={i}>
                  <div>{step}</div>
                </li>
              ))}
            </ol>
            {note ? <p className={t.aiNote}>{note}</p> : null}
          </div>
        ))}
        <p className={t.aiFoot}>{children}</p>
      </div>
      <div className={t.aiShow} role="img" aria-label={`${words.example}: ${words.ask}`}>
        <p className={t.aiAsk}>{words.ask}</p>
        <div className={t.aiAnswer}>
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
