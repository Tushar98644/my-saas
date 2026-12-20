"use client";

import { Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { useFormat } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import { Drawing } from "./drawing";
import g from "./pages.module.css";
import { type Picture, Picks } from "./picks";
import { ToolPreview } from "./tool-previews";
import t from "./tools-page.module.css";

type Words = Messages["boardTools"];
export type Paint = "blue" | "sky" | "iris" | "coral" | "pink";
export type Tool = {
  id: string;
  name: string;
  text: string;
  href: string;
  art: string;
  find: string;
  note?: string;
  lead?: { paint: Paint; add: string; get: string; action: string };
};
// short: the same group in the visitor's words, for the filters at the top. side: its column on a wide screen.
export type ToolGroup = {
  id: string;
  short: string;
  title: string;
  paint: Paint;
  side: "left" | "right";
  tools: Tool[];
};

// Plain lowercase words: "Génération" is found by "generation".
const wordsOf = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

// Every word typed starts a word of the tool's name, line or other names. "AI" finds AI, not "email".
export function finds(tool: Pick<Tool, "name" | "text" | "find">, typed: string): boolean {
  const words = wordsOf(`${tool.name} ${tool.text} ${tool.find}`);
  return wordsOf(typed).every((part) => words.some((word) => word.startsWith(part)));
}

// The few tools to start with, each with an example of what it gives back.
function Leads({ tools, t: words }: { tools: readonly Tool[]; t: Words }) {
  return (
    <section className={t.start} aria-labelledby="tools-start">
      <h2 id="tools-start">{words.start}</h2>
      <ul>
        {tools.map(({ id, name, href, art, lead }) =>
          lead ? (
            <li key={name}>
              <a href={href} data-paint={lead.paint}>
                <ToolPreview id={id} t={words.preview} />
                <div className={t.about}>
                  <h3>{name}</h3>
                  <p>{lead.get}</p>
                  <p className={t.needs}>
                    <span>{words.add}</span> {lead.add}
                  </p>
                  <div className={t.foot}>
                    <span className={t.action}>{lead.action}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
                    <img src={`/board/tools/${art}.webp`} width={320} height={368} alt="" />
                  </div>
                </div>
              </a>
            </li>
          ) : null,
        )}
      </ul>
    </section>
  );
}

type RowTool = Pick<Tool, "name" | "text" | "href" | "art" | "note">;

export function Rows({ tools }: { tools: readonly RowTool[] }) {
  return (
    <ul className={t.rows}>
      {tools.map(({ name, text, href, art, note }) => (
        <li key={name}>
          <a href={href}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already the right size and format */}
            <img src={`/board/tools/${art}.webp`} width={320} height={368} alt="" loading="lazy" />
            <span>
              <b>{name}</b>
              {note ? <small>{note}</small> : null}
              <span>{text}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

// One moment of a job search and its tools, on one card.
function Group({ group, wide = false }: { group: ToolGroup; wide?: boolean }) {
  const { id, title, paint, side, tools } = group;
  return (
    <section
      id={id}
      className={cn(t.group, wide ? t.wide : side === "right" && t.right)}
      data-paint={paint}
      aria-labelledby={`tools-${id}`}
    >
      <h2 id={`tools-${id}`}>{title}</h2>
      <Rows tools={tools} />
    </section>
  );
}

// The title, a search and the kinds of tools. Then three tools to start with and the rest by moment, or, once someone
// searches or picks a kind, every tool that fits.
export function ToolFinder({ groups, words }: { groups: readonly ToolGroup[]; words: Words }) {
  const { number, plural } = useFormat();
  const [typed, setTyped] = useState("");
  const [kind, setKind] = useState("");
  const query = useDeferredValue(typed.trim());
  const all = groups.flatMap(({ tools }) => tools);
  const picked = groups.find(({ id }) => id === kind);
  const matches = (tools: readonly Tool[]) => tools.filter((tool) => finds(tool, query));
  const found = query ? matches(picked ? picked.tools : all) : [];
  const elsewhere = query && picked && !found.length ? matches(all).length : 0;

  return (
    <>
      <header className={cn(g.head, g.headArt)}>
        <div>
          <h1>{words.h1}</h1>
          <p>{fmt(words.lede, { count: number(all.length) })}</p>
          <label className={t.find}>
            <Search width={18} height={18} strokeWidth={1.8} aria-hidden focusable={false} />
            <input
              type="search"
              name="tool"
              autoComplete="off"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder={words.findHint}
              aria-label={words.find}
            />
          </label>
          <Picks
            label={words.kinds}
            picks={[{ id: "", short: words.all, tools: all }, ...groups].map(
              ({ id, short, tools }) => ({
                picture: (id || "all") as Picture,
                label: short,
                count: number(tools.length),
                on: kind === id,
                onPick: () => setKind(id),
              }),
            )}
          />
        </div>
        <Drawing name="tools" width={920} height={607} />
      </header>

      <p className={t.count} aria-live="polite">
        {found.length ? plural(words.found, found.length) : ""}
      </p>
      <div className={t.tools}>
        {query ? (
          found.length ? (
            <div className={cn(t.group, t.wide)}>
              <Rows tools={found} />
            </div>
          ) : (
            <div className={t.none}>
              <p>
                {fmt(picked ? words.noneIn : words.none, {
                  words: query,
                  kind: picked?.short ?? "",
                })}
              </p>
              {elsewhere ? (
                <button type="button" onClick={() => setKind("")}>
                  {words.lookAll} <small>{elsewhere}</small>
                </button>
              ) : (
                <>
                  <p>{words.tryThese}</p>
                  <div className={t.kinds}>
                    {Object.values(words.try).map((word) => (
                      <button
                        key={word}
                        type="button"
                        onClick={() => {
                          setTyped(word);
                          setKind("");
                        }}
                      >
                        {word}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setTyped("");
                        setKind("");
                      }}
                    >
                      {fmt(words.showAll, { count: number(all.length) })}
                    </button>
                  </div>
                </>
              )}
            </div>
          )
        ) : picked ? (
          <Group group={picked} wide />
        ) : (
          <>
            <Leads tools={all} t={words} />
            {groups.map((group) => (
              <Group
                key={group.id}
                group={{ ...group, tools: group.tools.filter((tool) => !tool.lead) }}
              />
            ))}
          </>
        )}
      </div>
    </>
  );
}
