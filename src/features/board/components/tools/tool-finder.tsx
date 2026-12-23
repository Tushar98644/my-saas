"use client";

import { Search } from "lucide-react";
import { useDeferredValue, useRef, type ReactNode } from "react";
import { useFormat } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { useKept } from "@/lib/arrival";
import { cn } from "@/lib/utils";
import { Drawing } from "../ui/drawing";
import { type Picture, Picks } from "../search/picks";
import { ToolPreview } from "./tool-previews";
import { ToolDrawing } from "./tool-drawing";
import type { ToolArt } from "./tool-sets";
import { PageHead } from "../ui/ui";

type Words = Messages["boardTools"];
export type Paint = "blue" | "sky" | "iris" | "coral" | "pink";
export type Tool = {
  id: string;
  name: string;
  text: string;
  href: string;
  art: ToolArt;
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
function finds(tool: Pick<Tool, "name" | "text" | "find">, typed: string): boolean {
  const words = wordsOf(`${tool.name} ${tool.text} ${tool.find}`);
  return wordsOf(typed).every((part) => words.some((word) => word.startsWith(part)));
}

// The few tools to start with, each with an example of what it gives back.
function Leads({ tools, t: words }: { tools: readonly Tool[]; t: Words }) {
  return (
    <section className="pt-3.5 pb-10 max-sm:pt-1 max-sm:pb-7" aria-labelledby="tools-start">
      <h2
        id="tools-start"
        className="font-title text-[27px] leading-[1.2] font-normal tracking-[-0.015em] text-balance text-neutral-950"
      >
        {words.start}
      </h2>
      <ul className="mt-4.5 grid grid-cols-3 gap-5 max-[1001px]:grid-cols-1 max-[1001px]:gap-3.5 max-sm:mt-3">
        {tools.map(({ id, name, href, art, lead }) =>
          lead ? (
            <li key={name}>
              <a
                className="group flex h-full flex-col rounded-[24px] bg-white p-2 text-neutral-950 shadow-[0_0_0_1px_#e3e4ec] transition-[box-shadow,translate] duration-180 hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_#e3e4ec,0_14px_30px_-16px_rgb(20_24_50/0.28)] sm:max-[1001px]:grid sm:max-[1001px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
                href={href}
                data-paint={lead.paint}
              >
                <ToolPreview id={id} t={words.preview} />
                <div className="flex flex-1 flex-col px-4 pt-5 pb-2.5 max-sm:px-3 max-sm:pt-4.5 max-sm:pb-2">
                  <h3 className="font-title text-[25px] leading-[1.15] font-normal tracking-[-0.015em] text-balance text-neutral-950">
                    {name}
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.5] text-pretty">{lead.get}</p>
                  <p className="mt-1.5 text-[13.5px] leading-[1.5] text-pretty text-neutral-600">
                    {words.add} {lead.add}
                  </p>
                  <div className="mt-auto flex items-end justify-between gap-3 pt-3.5">
                    <span className="mb-1.5 inline-flex h-11 items-center rounded-full bg-(--soft) px-5 text-[15px] font-semibold text-(--deep) transition-[background-color,color] duration-150 group-hover:bg-neutral-950 group-hover:text-white">
                      {lead.action}
                    </span>
                    <ToolDrawing set="all" art={art} className="w-15.5" />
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

function Rows({ tools, wide = false }: { tools: readonly RowTool[]; wide?: boolean }) {
  return (
    <ul className={cn(wide && "grid grid-cols-2 max-sm:grid-cols-1")}>
      {tools.map(({ name, text, href, art, note }) => (
        <li
          className={cn(
            "border-t border-[#ecedf3] first:border-t-transparent",
            wide && "sm:even:border-l sm:nth-2:border-t-transparent",
          )}
          key={name}
        >
          <a
            className={cn(
              "group grid h-full grid-cols-[52px_minmax(0,1fr)] items-center gap-4.5 px-6 text-neutral-950 transition-colors duration-150 hover:bg-page max-sm:gap-3.5 max-sm:px-4.5",
              wide ? "py-4" : "py-3.25",
            )}
            href={href}
          >
            <ToolDrawing set="all" art={art} className="w-13" />
            <span>
              <b className="mr-2 text-[16px] leading-[1.4] font-semibold tracking-[-0.005em] decoration-1 underline-offset-3 group-hover:underline">
                {name}
              </b>
              {note ? (
                <small className="inline-block rounded-full px-2.25 pt-px pb-0.5 text-[13px] leading-[1.45] whitespace-nowrap shadow-[inset_0_0_0_1px_#d4d5de]">
                  {note}
                </small>
              ) : null}
              <span className="mt-0.5 block text-[14.5px] leading-[1.45] text-pretty text-neutral-600">
                {text}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

// The groups' colours, from each one's data-paint.
export const PAINTS =
  'pb-2 after:clear-both after:block [&_[data-paint="blue"]]:[--deep:var(--color-pen-700)] [&_[data-paint="blue"]]:[--paint:var(--color-pen-600)] [&_[data-paint="blue"]]:[--soft:var(--color-wash)] [&_[data-paint="coral"]]:[--deep:var(--color-paint-coral-ink)] [&_[data-paint="coral"]]:[--paint:var(--color-paint-coral)] [&_[data-paint="coral"]]:[--soft:var(--color-paint-coral-soft)] [&_[data-paint="iris"]]:[--deep:var(--color-paint-iris-ink)] [&_[data-paint="iris"]]:[--paint:var(--color-paint-iris)] [&_[data-paint="iris"]]:[--soft:var(--color-paint-iris-soft)] [&_[data-paint="pink"]]:[--deep:var(--color-paint-pink-ink)] [&_[data-paint="pink"]]:[--paint:var(--color-paint-pink)] [&_[data-paint="pink"]]:[--soft:var(--color-paint-pink-soft)] [&_[data-paint="sky"]]:[--deep:var(--color-paint-sky-ink)] [&_[data-paint="sky"]]:[--paint:var(--color-paint-sky)] [&_[data-paint="sky"]]:[--soft:var(--color-paint-sky-soft)]';
const WORD =
  "inline-flex h-9.5 cursor-pointer items-center rounded-full px-3 text-[14px] font-medium whitespace-nowrap text-neutral-950 shadow-[inset_0_0_0_1px_#d9d9d9] hover:shadow-[inset_0_0_0_1px_var(--color-neutral-950)] max-sm:h-11";
const PANEL =
  "scroll-mt-22.5 overflow-hidden rounded-[20px] bg-white shadow-[0_0_0_1px_#e3e4ec] max-sm:rounded-[18px]";
const PANEL_TITLE =
  "bg-(--soft) px-6 pt-3.25 pb-3.5 font-title text-[22px] leading-[1.25] font-normal tracking-[-0.015em] text-balance text-neutral-950 max-sm:px-4.5";

// A card across the whole page, with its tools in two columns.
export function WidePanel({
  id,
  title,
  paint,
  tools,
}: {
  id: string;
  title: ReactNode;
  paint: string;
  tools: readonly RowTool[];
}) {
  return (
    <section
      id={id}
      className={cn(PANEL, "clear-left mt-3 mb-4 max-sm:mb-3")}
      data-paint={paint}
      aria-labelledby={`tools-${id}`}
    >
      <h2 id={`tools-${id}`} className={PANEL_TITLE}>
        {title}
      </h2>
      <Rows tools={tools} wide />
    </section>
  );
}

// One moment of a job search and its tools, in the left or right column.
function Group({ group }: { group: ToolGroup }) {
  const { id, title, paint, side, tools } = group;
  return (
    <section
      id={id}
      className={cn(
        PANEL,
        "mb-4 w-[calc(50%_-_8px)] max-[1001px]:float-none max-[1001px]:w-auto max-sm:mb-3",
        side === "right" ? "float-right clear-right" : "float-left clear-left",
      )}
      data-paint={paint}
      aria-labelledby={`tools-${id}`}
    >
      <h2 id={`tools-${id}`} className={PANEL_TITLE}>
        {title}
      </h2>
      <Rows tools={tools} />
    </section>
  );
}

// The title, a search and the kinds of tools. Then three tools to start with and the rest by moment, or, once someone
// searches or picks a kind, every tool that fits.
export function ToolFinder({ groups, words }: { groups: readonly ToolGroup[]; words: Words }) {
  const { number, plural } = useFormat();
  const [typed, setTyped] = useKept("typed", "");
  const [kind, setKind] = useKept("kind", "");
  const query = useDeferredValue(typed.trim());
  const all = groups.flatMap(({ tools }) => tools);
  const picked = groups.find(({ id }) => id === kind);
  const matches = (tools: readonly Tool[]) => tools.filter((tool) => finds(tool, query));
  const found = query ? matches(picked ? picked.tools : all) : [];
  const elsewhere = query && picked && !found.length ? matches(all).length : 0;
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
        aside={<Drawing name="tools" width={430} height={284} />}
      >
        <label className="relative mt-5.5 block max-w-130 [&_input]:h-13 [&_input]:w-full [&_input]:rounded-full [&_input]:border-0 [&_input]:bg-white [&_input]:py-0 [&_input]:pr-5 [&_input]:pl-12.5 [&_input]:text-[16px] [&_input]:text-neutral-950 [&_input]:shadow-[0_0_0_1px_#dedede,0_10px_28px_-18px_rgb(0_0_0/0.28)] [&_input]:placeholder:text-[#737373] [&_svg]:pointer-events-none [&_svg]:absolute [&_svg]:top-[50%] [&_svg]:left-5 [&_svg]:[translate:0_-50%] [&_svg]:text-neutral-600">
          <Search width={18} height={18} strokeWidth={1.8} aria-hidden focusable={false} />
          <input
            type="search"
            name="tool"
            autoComplete="off"
            maxLength={80}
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
      </PageHead>

      <p className="text-[15px] text-neutral-600" aria-live="polite">
        {found.length ? plural(words.found, found.length) : ""}
      </p>
      <div ref={results} tabIndex={-1} className={cn(PAINTS, "outline-none")}>
        {query ? (
          found.length ? (
            <div className={cn(PANEL, "clear-left mt-3 mb-4 max-sm:mb-3")}>
              <Rows tools={found} wide />
            </div>
          ) : (
            <div className="pt-6.5 pb-15 text-[16px] text-neutral-600">
              <p className="first:mb-1.5 first:text-[18px] first:font-semibold first:text-neutral-950">
                {fmt(picked ? words.noneIn : words.none, {
                  words: query,
                  kind: picked?.short ?? "",
                })}
              </p>
              {elsewhere ? (
                <button
                  className="mt-2.5 h-10.5 cursor-pointer rounded-full bg-neutral-950 px-4.5 text-[14.5px] font-medium text-white"
                  type="button"
                  onClick={() => search(typed)}
                >
                  {words.lookAll}{" "}
                  <small className="ml-1 text-[13px] text-[#cfcfcf]">{elsewhere}</small>
                </button>
              ) : (
                <>
                  <p className="first:mb-1.5 first:text-[18px] first:font-semibold first:text-neutral-950">
                    {words.tryThese}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.75">
                    {Object.values(words.try).map((word) => (
                      <button
                        className={WORD}
                        key={word}
                        type="button"
                        onClick={() => search(word)}
                      >
                        {word}
                      </button>
                    ))}
                    <button className={WORD} type="button" onClick={() => search("")}>
                      {fmt(words.showAll, { count: number(all.length) })}
                    </button>
                  </div>
                </>
              )}
            </div>
          )
        ) : picked ? (
          <WidePanel
            id={picked.id}
            title={picked.title}
            paint={picked.paint}
            tools={picked.tools}
          />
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
