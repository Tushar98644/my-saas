"use client";

import { useId, useState } from "react";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "./icons";
import type { SuggestField, SuggestItem, SuggestKind } from "./types";
import { useSuggest } from "./use-suggest";
import { useBoardWords } from "./words";

const ICON: Record<SuggestKind, IconName> = {
  role: "jobs",
  company: "companies",
  city: "place",
  country: "region",
  remote: "remote",
};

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
  // Only these kinds of suggestion; a role's typical pay in place of its jobs; no list until the person types.
  kinds?: readonly SuggestKind[];
  withPay?: boolean;
  quiet?: boolean;
  maxLength?: number;
}) {
  const { t: words, count, pay } = useBoardWords();
  const t = words.search;
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const found = useSuggest(field, value, open, fixture);
  const items = (kinds ? found.filter((item) => kinds.includes(item.kind)) : found).slice(0, 8);
  const shown = open && items.length > 0;
  const active = shown ? items[at] : undefined;

  const start = () => {
    setAt(-1);
    setOpen(true);
  };
  const pick = (item: SuggestItem) => {
    setOpen(false);
    setAt(-1);
    onPick(item.value);
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!shown) return start();
      const step = event.key === "ArrowDown" ? 1 : -1;
      // -1 is the box itself, between the last choice and the first.
      setAt((i) => ((i + 1 + step + items.length + 1) % (items.length + 1)) - 1);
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
          id={id}
          name={field === "what" ? "q" : "where"}
          type="search"
          role="combobox"
          aria-expanded={shown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active ? `${listId}-${at}` : undefined}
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
          ? items.map((item, i) => (
              <li
                key={`${item.kind}-${item.value}-${i}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === at}
                className="flex min-h-11 cursor-pointer items-center gap-2.75 rounded-[10px] px-3 py-1.5 text-[14.5px] text-neutral-950 aria-selected:bg-pen-50 [&_svg]:flex-none [&_svg]:text-[#52525b]"
                // Keeps the box focused, so the list stays until the click lands.
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => i !== at && setAt(i)}
                onClick={() => pick(item)}
              >
                <Icon name={ICON[item.kind]} size={17} />
                <span className="truncate">{item.label}</span>
                <small className="ml-auto text-[13.5px] whitespace-nowrap text-[#52525b] tabular-nums">
                  {withPay && item.pay
                    ? fmt(t.payYear, {
                        pay: pay({
                          min: item.pay.median,
                          max: item.pay.median,
                          currency: item.pay.currency,
                          period: "year",
                        }),
                      })
                    : count(t.count, item.count)}
                </small>
              </li>
            ))
          : null}
      </ul>
    </div>
  );
}
