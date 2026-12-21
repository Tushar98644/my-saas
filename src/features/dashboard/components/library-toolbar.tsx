"use client";

import { ArrowDownUp, ChevronDown, Search, X } from "lucide-react";
import { useRef } from "react";
import { Menu } from "@/components/ui/menu";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { midSentence } from "./i18n";
import {
  LIBRARY_FILTERS,
  LIBRARY_SORTS,
  toolbarParts,
  type LibraryFilter,
  type LibrarySort,
} from "./library";

const PILL =
  "inline-flex h-10 items-center gap-[7px] rounded-full bg-white px-3.5 text-[14.5px] font-medium whitespace-nowrap text-(--ink) inset-ring inset-ring-(--line-2) hover:inset-ring-(--ink) pointer-coarse:h-11";

export type LibraryToolbarProps = {
  query: string;
  onQueryChange: (query: string) => void;
  filter: LibraryFilter;
  onFilterChange: (filter: LibraryFilter) => void;
  sort: LibrarySort;
  onSortChange: (sort: LibrarySort) => void;
  counts: Record<LibraryFilter, number>;
};

export function LibraryToolbar({
  query,
  onQueryChange,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  counts,
}: LibraryToolbarProps) {
  const { library } = useMessages("dashboard");
  const format = useFormat();
  const parts = toolbarParts(counts, { query, filter, sort });
  // A short list is read at a glance, so the filters come with the search box.
  const filters = parts.filters && (parts.search || filter !== "all");
  if (!filters && !parts.search) return null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      {filters ? (
        <div role="group" aria-label={library.show} className="flex flex-wrap gap-[7px]">
          {LIBRARY_FILTERS.map((item) => {
            const selected = item === filter;
            if (item !== "all" && counts[item] === 0 && !selected) return null;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={selected}
                onClick={() => onFilterChange(item)}
                className={`${PILL} group aria-pressed:bg-neutral-950 aria-pressed:text-white aria-pressed:inset-ring-0`}
              >
                {library.filters[item]}
                <small className="text-[13px] text-(--ink-2) tabular-nums group-aria-pressed:text-[#cfcfcf]">
                  {format.number(counts[item])}
                </small>
              </button>
            );
          })}
        </div>
      ) : null}

      {parts.search ? (
        <>
          <SearchField value={query} onChange={onQueryChange} />
          <Menu
            label={library.sortLabel}
            align="end"
            triggerLabel={fmt(library.sortBy, { sort: midSentence(format, library.sorts[sort]) })}
            triggerClassName={PILL}
            trigger={
              <>
                <ArrowDownUp aria-hidden className="size-4 text-(--ink-2)" />
                {library.sorts[sort]}
                <ChevronDown aria-hidden className="size-4 text-(--ink-2)" />
              </>
            }
            items={LIBRARY_SORTS.map((item) => ({
              label: library.sorts[item],
              checked: item === sort,
              onSelect: () => onSortChange(item),
            }))}
          />
        </>
      ) : null}
    </div>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { library } = useMessages("dashboard");
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="relative ml-auto max-w-90 flex-[1_1_220px] max-[760px]:ml-0 max-[760px]:max-w-none">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4 size-[17px] -translate-y-1/2 text-(--ink-2)"
      />
      <input
        ref={inputRef}
        type="search"
        className="h-10 w-full appearance-none rounded-full bg-white pr-11 pl-[42px] text-[15px] text-(--ink) inset-ring inset-ring-(--line-2) focus-visible:outline-none pointer-coarse:h-11 [&::-webkit-search-cancel-button]:hidden"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.preventDefault();
            onChange("");
          }
        }}
        placeholder={library.searchPlaceholder}
        aria-label={library.searchLabel}
        autoComplete="off"
        spellCheck={false}
      />
      {value ? (
        <button
          type="button"
          aria-label={library.clearSearch}
          className="absolute top-1/2 right-1 grid size-8.5 -translate-y-1/2 place-items-center rounded-full text-(--ink-2) hover:text-(--ink)"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
        >
          <X aria-hidden className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
