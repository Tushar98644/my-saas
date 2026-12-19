"use client";

import { useFormat, useMessages } from "@/i18n/client";
import s from "./applications.module.css";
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
    <div role="group" aria-label={t.page.show} className={s.filters}>
      {APPLICATION_FILTERS.map((item) => {
        const selected = item === filter;
        if (item !== "all" && counts[item] === 0 && !selected) return null;
        return (
          <button
            key={item}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(item)}
            className={stagePaint(item === "all" ? "applied" : columnOf(item))}
          >
            {t.filters[item]}
            <span>{format.number(counts[item])}</span>
          </button>
        );
      })}
    </div>
  );
}
