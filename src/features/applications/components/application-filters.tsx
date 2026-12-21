"use client";

import { useFormat, useMessages } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { columnOf } from "./board/board";
import { stagePaint } from "./board/stage-paint";
import { APPLICATION_FILTERS, type ApplicationFilter } from "./view";

export function ApplicationFilters({
  filter,
  counts,
  onChange,
}: {
  filter: ApplicationFilter;
  counts: Record<ApplicationFilter, number>;
  onChange: (filter: ApplicationFilter) => void;
}) {
  const t = useMessages("applications");
  const format = useFormat();
  return (
    <div role="group" aria-label={t.page.show} className="flex flex-wrap gap-2">
      {APPLICATION_FILTERS.map((item) => {
        const selected = item === filter;
        if (item !== "all" && counts[item] === 0 && !selected) return null;
        const paint = stagePaint(item === "all" ? "applied" : columnOf(item));
        return (
          <button
            key={item}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(item)}
            className={cn(
              "group inline-flex min-h-9 items-center gap-2 rounded-full border border-(--line) bg-white px-3.5 text-[14.5px] font-medium text-(--ink) transition-[border-color,background-color] hover:border-[#b9bcc8] aria-pressed:border-(--tag) aria-pressed:bg-(--tag-soft) aria-pressed:text-(--tag-ink) max-md:min-h-11",
              paint,
            )}
          >
            {t.filters[item]}
            <span className="text-(--ink-2) tabular-nums group-aria-pressed:text-inherit">
              {format.number(counts[item])}
            </span>
          </button>
        );
      })}
    </div>
  );
}
