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
import s from "./library/resumes.module.css";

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
    <div className={s.bar}>
      {filters ? (
        <div role="group" aria-label={library.show} className={s.kinds}>
          {LIBRARY_FILTERS.map((item) => {
            const selected = item === filter;
            if (item !== "all" && counts[item] === 0 && !selected) return null;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={selected}
                onClick={() => onFilterChange(item)}
              >
                {library.filters[item]}
                <small>{format.number(counts[item])}</small>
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
            triggerClassName={s.sort}
            trigger={
              <>
                <ArrowDownUp aria-hidden />
                {library.sorts[sort]}
                <ChevronDown aria-hidden />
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
    <div className={s.find}>
      <Search aria-hidden />
      <input
        ref={inputRef}
        type="search"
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
