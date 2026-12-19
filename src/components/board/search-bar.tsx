"use client";

import { useId, useRef, useState } from "react";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "./icons";
import e from "./jobs.module.css";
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
      className={cn(e.box, className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <label className={e.boxIn}>
        <Icon name={field === "what" ? "search" : "place"} size={19} />
        <span className="sr-only">{label}</span>
        <input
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
      <ul id={listId} role="listbox" aria-label={label} className={e.sugs} hidden={!shown}>
        {shown
          ? choices.map((choice, i) => (
              <li
                key={choice.id}
                id={choice.id}
                role="option"
                aria-selected={i === at}
                className={cn(e.sug, choice.kind === "forget" && e.sugForget)}
                // Keeps the box focused, so the list stays until the click lands.
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => i !== at && setAt(i)}
                onClick={() => pick(choice)}
              >
                {choice.kind === "recent" ? (
                  <>
                    <Icon name="recent" size={17} />
                    <span className={e.sugL}>{recentText(t, choice.search)}</span>
                    <small>{t.recent}</small>
                  </>
                ) : choice.kind === "forget" ? (
                  t.forget
                ) : (
                  <>
                    <Icon name={ICON[choice.item.kind]} size={17} />
                    <span className={e.sugL}>{choice.item.label}</span>
                    <small>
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
      className={e.search}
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
        className={e.what}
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
        className={e.where}
        fixture={fixture}
        onType={(next) => onDraft({ where: next })}
        onPick={(next) => go({ where: next })}
      />
      <button id="board-search" type="submit" className={e.go}>
        {t.submitJobs}
      </button>
    </form>
  );
}
