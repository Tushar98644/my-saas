"use client";

import { Search } from "lucide-react";
import { useDeferredValue, useRef } from "react";
import { SiteButton, siteButton } from "@/components/site/button";
import { k } from "@/components/site/kit";
import { useKept } from "@/lib/arrival";
import { useFormat } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import { Drawing } from "../ui/drawing";
import { ToolPreview } from "./tool-previews";
import { ToolDrawing } from "./tool-drawing";
import type { ToolArt } from "./tool-sets";
import { PageHead } from "../ui/ui";

type Words = Messages["boardTools"];
export type Tool = {
  id: string;
  name: string;
  text: string;
  href: string;
  art: ToolArt;
  find: string;
  note?: string;
  lead?: { add: string; get: string; action: string };
};
// kind: the filter at the top it is under. short: that filter's words; a group without them shares another's.
export type ToolGroup = {
  id: string;
  kind: string;
  short?: string;
  title: string;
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
function finds(tool: Pick<Tool, "name" | "text" | "find">, typed: string): boolean {
  const words = wordsOf(`${tool.name} ${tool.text} ${tool.find}`);
  return wordsOf(typed).every((part) => words.some((word) => word.startsWith(part)));
}

// The few tools to start with, each with an example of what it gives back under it: beside it on a tablet, left out on a
// phone.
function Leads({ tools, t: words }: { tools: readonly Tool[]; t: Words }) {
  return (
    <section aria-labelledby="tools-start">
      <h2 id="tools-start" className={k.h2}>
        {words.start}
      </h2>
      <ul
        role="list"
        className={cn(k.panel, "mt-4 grid overflow-hidden lg:grid-cols-3 lg:grid-rows-[auto_auto]")}
      >
        {tools.map(({ id, name, href, art, lead }) =>
          lead ? (
            <li
              key={id}
              className="border-border not-first:border-t lg:row-span-2 lg:grid lg:grid-rows-subgrid lg:not-first:border-t-0 lg:not-first:border-l"
            >
              <a
                href={href}
                className="group grid h-full rounded-[20px] focus-visible:-outline-offset-3 sm:max-lg:grid-cols-2 lg:row-span-2 lg:grid-rows-subgrid"
              >
                <div className="flex gap-4 p-6 max-sm:p-4">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="font-title text-[24px]/[1.2] font-normal tracking-[-0.015em] text-balance text-ink">
                      {name}
                    </h3>
                    <p className="mt-1.5 text-[15px]/[1.5] text-pretty text-ink">{lead.get}</p>
                    <p className="mt-1 mb-4 text-[14px]/[1.5] text-pretty text-muted">
                      {words.add} {lead.add}
                    </p>
                    <span
                      className={siteButton({
                        variant: "ghost",
                        className: "mt-auto self-start group-hover:shadow-[0_0_0_1px_var(--ink)]",
                      })}
                    >
                      {lead.action}
                    </span>
                  </div>
                  <ToolDrawing set="all" art={art} className="w-14 self-start" />
                </div>
                <ToolPreview id={id} t={words.preview} />
              </a>
            </li>
          ) : null,
        )}
      </ul>
    </section>
  );
}

function Rows({ tools }: { tools: readonly Tool[] }) {
  return (
    <ul role="list" className="grid content-start gap-x-8 sm:grid-cols-2">
      {tools.map(({ id, name, text, href, art, note }) => (
        <li key={id}>
          <a
            href={href}
            className="group -mx-3 grid h-full grid-cols-[44px_minmax(0,1fr)] items-start gap-4 rounded-xl px-3 py-3 transition-colors duration-150 hover:bg-page max-sm:-mx-2 max-sm:px-2"
          >
            <ToolDrawing set="all" art={art} className="w-11 self-center" />
            <span className="pt-1 text-[15.5px]/[1.4]">
              <b className="mr-2 font-semibold tracking-[-0.005em] text-ink underline-offset-3 group-hover:underline">
                {name}
              </b>
              {note ? (
                <small className="inline-block text-[13px]/[1.4] text-muted">{note}</small>
              ) : null}
              <span className="mt-0.5 block text-[14px]/[1.45] text-pretty text-muted">{text}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

// The tools by moment of a job search, in one white sheet: each moment's title on the left, its tools in two columns.
function Moments({ groups }: { groups: readonly ToolGroup[] }) {
  return (
    <div className={cn(k.panel, "divide-y divide-border")}>
      {groups.map(({ id, title, tools }) =>
        tools.length ? (
          <section
            key={id}
            id={id}
            className="grid scroll-mt-22 gap-x-8 px-6 py-4 max-sm:px-4 max-sm:py-3 lg:grid-cols-[232px_minmax(0,1fr)]"
            aria-labelledby={`tools-${id}`}
          >
            <h2
              id={`tools-${id}`}
              className="pt-3 pb-1.5 font-title text-[22px]/[1.25] font-normal tracking-[-0.015em] text-balance text-ink"
            >
              {title}
            </h2>
            <Rows tools={tools} />
          </section>
        ) : null,
      )}
    </div>
  );
}

const PILL =
  "inline-flex h-10 flex-none cursor-pointer items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-medium whitespace-nowrap text-ink shadow-(--ring) transition-[background-color,box-shadow,color] duration-150 hover:shadow-[0_0_0_1px_var(--ink)] aria-pressed:bg-(--accent-soft) aria-pressed:text-(--accent-ink) aria-pressed:shadow-[0_0_0_1px_var(--accent)] max-sm:h-11";

// The title, a search and the kinds of tools. Then three tools to start with and the rest by moment, or, once someone
// searches or picks a kind, every tool that fits.
export function ToolFinder({ groups, words }: { groups: readonly ToolGroup[]; words: Words }) {
  const { number, plural } = useFormat();
  const [typed, setTyped] = useKept("typed", "");
  const [kind, setKind] = useKept("kind", "");
  const query = useDeferredValue(typed.trim());
  const toolsOf = (some: readonly ToolGroup[]) => some.flatMap(({ tools }) => tools);
  const of = (id: string) => (id ? groups.filter((group) => group.kind === id) : groups);
  const all = toolsOf(groups);
  const picked = of(kind);
  const matches = (tools: readonly Tool[]) => tools.filter((tool) => finds(tool, query));
  const found = query ? matches(toolsOf(picked)) : [];
  const elsewhere = query && kind && !found.length ? matches(all).length : 0;
  // The button pressed goes away with the answer it was in, so the focus moves to the new one.
  const results = useRef<HTMLDivElement>(null);
  const search = (word: string) => {
    setTyped(word);
    setKind("");
    results.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <PageHead
        title={words.h1}
        lede={fmt(words.lede, { count: number(all.length) })}
        aside={
          <Drawing
            name="tools"
            width={430}
            height={284}
            className="block h-auto w-53.75 max-[861px]:hidden"
          />
        }
      >
        <label className="relative mt-5 block max-w-130">
          <Search
            className="pointer-events-none absolute top-4.25 left-5 text-muted"
            width={18}
            height={18}
            strokeWidth={1.8}
            aria-hidden
          />
          <input
            type="search"
            name="tool"
            autoComplete="off"
            className="h-13 w-full rounded-full border border-(--line-2) bg-surface pr-5 pl-12.5 text-[16px] text-ellipsis text-ink placeholder:text-subtle [&::-webkit-search-cancel-button]:ml-2 [&::-webkit-search-cancel-button]:size-5 [&::-webkit-search-cancel-button]:cursor-pointer [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-cancel-button]:bg-clear [&::-webkit-search-cancel-button]:bg-[length:20px] [&::-webkit-search-cancel-button]:bg-center [&::-webkit-search-cancel-button]:bg-no-repeat"
            maxLength={80}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={words.findHint}
            aria-label={words.find}
          />
        </label>
        <div
          role="group"
          aria-label={words.kinds}
          className="mt-3.5 flex flex-wrap gap-1.5 max-sm:-mx-4 max-sm:[scrollbar-width:none] max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:py-px"
        >
          {[{ kind: "", short: words.all }, ...groups].map(({ kind: id, short }) =>
            short ? (
              <button
                key={id}
                type="button"
                className={PILL}
                aria-pressed={kind === id}
                onClick={() => setKind(id)}
              >
                {short}{" "}
                <small className="text-[13px] font-normal tabular-nums opacity-70">
                  {number(toolsOf(of(id)).length)}
                </small>
              </button>
            ) : null,
          )}
        </div>
      </PageHead>

      <p className={cn("text-[15px] text-muted", found.length && "mb-3")} aria-live="polite">
        {found.length ? plural(words.found, found.length) : ""}
      </p>
      <div ref={results} tabIndex={-1} className="outline-none">
        {query ? (
          <div className={cn(k.panel, "px-6 py-4 max-sm:px-4 max-sm:py-3")}>
            {found.length ? (
              <Rows tools={found} />
            ) : (
              <div className="flex flex-col items-start gap-3 py-2 text-[15px] text-muted">
                <p
                  role="status"
                  className="max-w-full text-[16px] font-semibold wrap-anywhere text-ink"
                >
                  {fmt(kind ? words.noneIn : words.none, {
                    words: query,
                    kind: picked.find(({ short }) => short)?.short ?? "",
                  })}
                </p>
                {elsewhere ? (
                  <SiteButton onClick={() => search(typed)}>
                    {words.lookAll} <small className="text-[13px] opacity-70">{elsewhere}</small>
                  </SiteButton>
                ) : (
                  <>
                    <p>{words.tryThese}</p>
                    <div className="flex flex-wrap gap-2">
                      {Object.values(words.try).map((word) => (
                        <button
                          key={word}
                          type="button"
                          className={PILL}
                          onClick={() => search(word)}
                        >
                          {word}
                        </button>
                      ))}
                      <button type="button" className={PILL} onClick={() => search("")}>
                        {fmt(words.showAll, { count: number(all.length) })}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        ) : kind ? (
          <Moments groups={picked} />
        ) : (
          <div className="flex flex-col gap-6 max-sm:gap-4">
            <Leads tools={all} t={words} />
            <Moments
              groups={groups.map((group) => ({
                ...group,
                tools: group.tools.filter((tool) => !tool.lead),
              }))}
            />
          </div>
        )}
      </div>
    </>
  );
}
