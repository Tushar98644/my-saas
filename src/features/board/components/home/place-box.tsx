"use client";

import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Check } from "../ui/check";
import { Icon } from "../ui/icons";

export type PlaceOption = {
  value: string;
  label: string;
  // The heading above the first of its kind.
  group?: string;
};

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Names that start with the words come first, then names with a later word that does.
function matching(options: PlaceOption[], typed: string): PlaceOption[] {
  const words = plain(typed.trim());
  if (!words) return options;
  const starts = options.filter(({ label }) => plain(label).startsWith(words));
  const later = options.filter(
    (option) => !starts.includes(option) && plain(option.label).includes(` ${words}`),
  );
  return [...starts, ...later];
}

// One choice from a list, found by typing. The box shows the choice until it is typed in; leaving it unpicked keeps the
// choice as it was. Arrow keys move, Enter picks, Escape closes the list only.
export function PlaceBox({
  id,
  label,
  value,
  options,
  onPick,
}: {
  id: string;
  label: string;
  value: string;
  options: PlaceOption[];
  onPick: (value: string) => void;
}) {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  // null: the list is closed.
  const [typed, setTyped] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const chosen = options.find((option) => option.value === value) ?? options[0]!;
  const items = typed === null ? [] : matching(options, typed);
  const shown = items.length > 0;

  const open = () => {
    if (typed !== null) return;
    setTyped("");
    setAt(Math.max(0, options.indexOf(chosen)));
    input.current?.select();
  };
  const close = () => setTyped(null);
  const pick = (option: PlaceOption) => {
    close();
    onPick(option.value);
  };
  const reveal = (row: HTMLElement | null) => row?.scrollIntoView({ block: "nearest" });

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!shown) return open();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setAt((i) => (i + step + items.length) % items.length);
    } else if (event.key === "Enter" && shown) {
      event.preventDefault();
      pick(items[at] ?? items[0]!);
    } else if (event.key === "Escape" && typed !== null) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };

  return (
    <div
      className="relative rounded-[14px] border border-neutral-200 bg-white focus-within:z-1 focus-within:border-neutral-950"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <label className="flex h-12.5 cursor-text items-center gap-2.75 pr-4 pl-4.5 text-[#52525b] max-sm:h-11.5 max-sm:pr-3 max-sm:pl-3 [&_svg]:flex-none">
        <Icon name="place" size={19} />
        <span className="sr-only">{label}</span>
        <input
          ref={input}
          id={id}
          className="h-full min-w-0 flex-1 text-[16px] text-ellipsis text-neutral-950 outline-none placeholder:text-neutral-950 placeholder:opacity-100 focus:placeholder:text-[#666d79] focus-visible:outline-none"
          role="combobox"
          aria-expanded={shown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={shown ? `${listId}-${at}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          // The choice is the placeholder while the list is open, so typing starts clean and it is still seen.
          placeholder={chosen.label}
          value={typed ?? chosen.label}
          onFocus={open}
          onClick={open}
          onChange={(event) => {
            setTyped(event.target.value);
            setAt(0);
          }}
          onKeyDown={onKeyDown}
        />
        <span className="rotate-90">
          <Icon name="next" size={17} />
        </span>
      </label>
      <ul
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!shown}
        className="absolute inset-x-0 top-[calc(100%_+_6px)] max-h-64 overflow-y-auto overscroll-contain rounded-2xl bg-white p-1.5 shadow-[0_0_0_1px_#d3d9e5,0_18px_40px_-16px_rgb(30_50_110/0.35)] [&[hidden]]:hidden"
      >
        {items.map((option, i) => (
          <li key={option.value} role="presentation">
            {option.group && !typed?.trim() && option.group !== items[i - 1]?.group ? (
              <span className="block px-3 pt-3 pb-1 text-[13px] font-medium text-[#666d79]">
                {option.group}
              </span>
            ) : null}
            <div
              id={`${listId}-${i}`}
              role="option"
              aria-selected={option.value === chosen.value}
              ref={i === at ? reveal : undefined}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2.75 rounded-[10px] px-3 py-1.5 text-[15px] text-neutral-950 [&_svg]:flex-none",
                i === at && "bg-[#f3f4f6]",
              )}
              // Keeps the box focused, so the list stays until the click lands.
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => i !== at && setAt(i)}
              onClick={() => pick(option)}
            >
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              {option.value === chosen.value ? <Check /> : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
