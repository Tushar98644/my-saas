"use client";

import { useId, useRef, useState } from "react";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "./icons";
import { forgetSearches, recentSearches, type RecentSearch } from "./recent-searches";
import type { SuggestField, SuggestItem, SuggestKind } from "./types";
import { useSuggest } from "./use-suggest";
import { useBoardWords, type BoardWords } from "./words";

const ICON: Record<SuggestKind, IconName> = {
  role: "jobs",
  company: "companies",
  city: "place",
  country: "region",
  remote: "remote",
};

type Choice =
  | { id: string; kind: "suggest"; item: SuggestItem }
  | { id: string; kind: "recent"; search: RecentSearch }
  | { id: string; kind: "forget" };

const recentText = (t: BoardWords["t"]["search"], { q, where }: RecentSearch) =>
  q && where ? fmt(t.inPlace, { title: q, place: where }) : q || fmt(t.jobsIn, { place: where });

// One search box with its list: arrow keys move, Enter picks, Escape closes; a tap works the same.
export function SuggestBox({
  field,
  id,
  label,
  placeholder,
  value,
  className,
  fixture,
  onType,
  onPick,
  onRecent,
  kinds,
  withPay = false,
  quiet = false,
  maxLength,
}: {
  field: SuggestField;
  id: string;
  label: string;
  placeholder: string;
  value: string;
  className?: string;
  fixture: boolean;
  onType: (value: string) => void;
  onPick: (value: string) => void;
  onRecent?: (search: RecentSearch) => void;
  // Only these kinds of suggestion; a role's typical pay in place of its jobs; no list until the person types.
  kinds?: readonly SuggestKind[];
  withPay?: boolean;
  quiet?: boolean;
  maxLength?: number;
}) {
  const { t: words, count, pay } = useBoardWords();
  const t = words.search;
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const [recents, setRecents] = useState<RecentSearch[]>([]);
  const found = useSuggest(field, value, open, fixture);
  const items = kinds ? found.filter((item) => kinds.includes(item.kind)) : found;
  const showRecents = !!onRecent && !value.trim() && recents.length > 0;
  const choices: Choice[] = [
    ...(showRecents
      ? [
          ...recents.map((search, i): Choice => ({
            id: `${listId}-r${i}`,
            kind: "recent",
            search,
          })),
          { id: `${listId}-forget`, kind: "forget" } as const,
        ]
      : []),
    ...items
      .slice(0, showRecents ? 4 : 8)
      .map((item, i): Choice => ({ id: `${listId}-s${i}`, kind: "suggest", item })),
  ];
  const shown = open && choices.length > 0;
  const active = shown ? choices[at] : undefined;

  const start = () => {
    if (onRecent) setRecents(recentSearches());
    setAt(-1);
    setOpen(true);
  };
  const pick = (choice: Choice) => {
    if (choice.kind === "forget") {
      forgetSearches();
      setRecents([]);
      setAt(-1);
      return;
    }
    setOpen(false);
    setAt(-1);
    if (choice.kind === "recent") onRecent?.(choice.search);
    else onPick(choice.item.value);
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!shown) return start();
      const step = event.key === "ArrowDown" ? 1 : -1;
      // -1 is the box itself, between the last choice and the first.
      setAt((i) => ((i + 1 + step + choices.length + 1) % (choices.length + 1)) - 1);
    } else if (event.key === "Enter" && active) {
      event.preventDefault();
      pick(active);
    } else if (event.key === "Enter") setOpen(false);
    else if (event.key === "Escape" && shown) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div
      className={cn("relative min-w-0 focus-within:z-1", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <label className="flex h-12.5 cursor-text items-center gap-2.75 pr-4 pl-4.5 text-[#52525b] max-sm:h-11.5 max-sm:py-0 max-sm:pr-2.5 max-sm:pl-3 [&_svg]:flex-none">
        <Icon name={field === "what" ? "search" : "place"} size={19} />
        <span className="sr-only">{label}</span>
        <input
          className={
            "h-full min-w-0 flex-1 text-[16px] text-ellipsis text-neutral-950 outline-none placeholder:text-[#666d79] placeholder:opacity-100 focus-visible:outline-none [&::-webkit-search-cancel-button]:ml-2 [&::-webkit-search-cancel-button]:size-5 [&::-webkit-search-cancel-button]:cursor-pointer [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-cancel-button]:bg-clear [&::-webkit-search-cancel-button]:bg-[length:20px] [&::-webkit-search-cancel-button]:bg-center [&::-webkit-search-cancel-button]:bg-no-repeat"
          }
          ref={input}
          id={id}
          name={field === "what" ? "q" : "where"}
          type="search"
          role="combobox"
          aria-expanded={shown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active?.id}
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={maxLength}
          value={value}
          placeholder={placeholder}
          onFocus={quiet ? undefined : start}
          onClick={() => !open && !quiet && start()}
          onChange={(event) => {
            onType(event.target.value);
            setAt(-1);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
      </label>
      <ul
        id={listId}
        role="listbox"
        aria-label={label}
        className="absolute inset-x-0 top-[calc(100%_+_12px)] min-w-80 rounded-2xl bg-white p-1.5 shadow-[0_0_0_1px_#d3d9e5,0_18px_40px_-16px_rgb(30_50_110/0.35)] max-sm:-inset-x-1 max-sm:top-[calc(100%_+_6px)] max-sm:min-w-0 max-sm:in-[.j-where]:right-auto max-sm:in-[.j-where]:w-[calc(100vw_-_24px)] [&[hidden]]:hidden"
        hidden={!shown}
      >
        {shown
          ? choices.map((choice, i) => (
              <li
                key={choice.id}
                id={choice.id}
                role="option"
                aria-selected={i === at}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-2.75 rounded-[10px] px-3 py-1.5 text-[14.5px] text-neutral-950 aria-selected:bg-pen-50 [&_svg]:flex-none [&_svg]:text-[#52525b]",
                  choice.kind === "forget" &&
                    "min-h-9.5 text-[13.5px] text-pen-700 max-sm:min-h-11",
                )}
                // Keeps the box focused, so the list stays until the click lands.
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => i !== at && setAt(i)}
                onClick={() => pick(choice)}
              >
                {choice.kind === "recent" ? (
                  <>
                    <Icon name="recent" size={17} />
                    <span className="truncate">{recentText(t, choice.search)}</span>
                    <small className="ml-auto text-[13.5px] whitespace-nowrap text-[#52525b] tabular-nums">
                      {t.recent}
                    </small>
                  </>
                ) : choice.kind === "forget" ? (
                  t.forget
                ) : (
                  <>
                    <Icon name={ICON[choice.item.kind]} size={17} />
                    <span className="truncate">{choice.item.label}</span>
                    <small className="ml-auto text-[13.5px] whitespace-nowrap text-[#52525b] tabular-nums">
                      {withPay && choice.item.pay
                        ? fmt(t.payYear, {
                            pay: pay({
                              min: choice.item.pay.median,
                              max: choice.item.pay.median,
                              currency: choice.item.pay.currency,
                              period: "year",
                            }),
                          })
                        : count(t.count, choice.item.count)}
                    </small>
                  </>
                )}
              </li>
            ))
          : null}
      </ul>
    </div>
  );
}

export function SearchBar({
  q,
  where,
  fixture,
  onDraft,
  onSearch,
}: {
  q: string;
  where: string;
  fixture: boolean;
  onDraft: (patch: { q?: string; where?: string }) => void;
  onSearch: (patch: { q: string; where: string }) => void;
}) {
  const t = useBoardWords().t.search;
  const go = (patch: { q?: string; where?: string }) => {
    onSearch({ q, where, ...patch });
    (document.activeElement as HTMLElement | null)?.blur();
  };
  return (
    <form
      id="board-search-form"
      role="search"
      className="relative z-35 grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] items-center rounded-[10px] bg-white p-1.5 shadow-[0_0_0_1px_#cfd6e4,0_4px_14px_-6px_rgb(30_50_110/0.2)] max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:rounded-2xl max-sm:p-1"
      onSubmit={(event) => {
        event.preventDefault();
        go({});
      }}
    >
      <SuggestBox
        field="what"
        id="board-q"
        label={t.whatHint}
        placeholder={t.whatHint}
        value={q}
        className="max-sm:col-span-full"
        fixture={fixture}
        onType={(next) => onDraft({ q: next })}
        onPick={(next) => go({ q: next })}
        onRecent={go}
      />
      <SuggestBox
        field="where"
        id="board-where"
        label={t.whereHint}
        placeholder={t.whereHint}
        value={where}
        className="j-where before:absolute before:inset-y-3 before:left-0 before:w-px before:bg-[#d7dce6] max-sm:border-t max-sm:border-[#e0e5ee] max-sm:before:hidden"
        fixture={fixture}
        onType={(next) => onDraft({ where: next })}
        onPick={(next) => go({ where: next })}
      />
      <button
        id="board-search"
        type="submit"
        className="h-12.5 cursor-pointer rounded-[10px] bg-neutral-950 px-7 text-[15px] font-medium text-white hover:bg-neutral-800 max-sm:mt-0.5 max-sm:h-11 max-sm:rounded-xl max-sm:px-5 max-sm:py-0 max-sm:[&_span]:hidden"
      >
        {t.submitJobs}
      </button>
    </form>
  );
}
