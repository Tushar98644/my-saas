"use client";

import { type ReactNode, useState } from "react";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { type WorkKind, WORK_KINDS } from "@/features/board/lib/kinds";
import {
  EMPLOYMENT_TYPES,
  type EmploymentType,
  type Seniority,
} from "@/features/jobs/lib/feed/types";
import { Group, Option } from "./filters";
import type { CompaniesQuery, CompanyFacets, CompanySize, Workplace } from "./types";
import { NO_FILTERS } from "./use-companies";
import { type BoardWords, useBoardWords } from "./words";

const WORKPLACES: Workplace[] = ["remote", "hybrid", "onsite"];
const LEVELS: Seniority[] = ["intern", "junior", "mid", "senior", "lead", "director"];
const SIZES: CompanySize[] = ["1-10", "11-50", "51-200", "201"];
const SHORT = 6;

type Patch = Partial<CompaniesQuery>;
type ListKey = "role" | "workplace" | "country" | "level" | "type" | "size";
const LISTS: ListKey[] = ["role", "workplace", "country", "level", "type", "size"];
const FLAGS = ["week", "startup", "pay", "visa"] as const;
type Flag = (typeof FLAGS)[number];

// What each choice and each on-or-off filter is called, in the reader's language.
const labelsOf = (words: BoardWords, t: Messages["boardCompanies"]) => ({
  list: {
    role: (value) => words.kind(value as WorkKind) ?? value,
    workplace: (value) => words.workplace(value as Workplace) ?? value,
    country: words.country,
    level: (value) => words.level(value as Seniority) ?? value,
    type: (value) => words.type(value as EmploymentType) ?? value,
    size: (value) => fmt(t.sizeJobs, { size: t.size[value as CompanySize] ?? value }),
  } satisfies { [K in ListKey]: (value: string) => string } as Record<
    ListKey,
    (value: string) => string
  >,
  flag: {
    week: t.week,
    startup: words.t.filters.startups,
    pay: words.t.filters.pay,
    visa: t.visa,
  } satisfies Record<Flag, string>,
});

const without = (query: CompaniesQuery, key: ListKey, value: string): Patch => ({
  [key]: (query[key] as string[]).filter((each) => each !== value),
});
const toggled = (query: CompaniesQuery, key: ListKey, value: string): Patch =>
  (query[key] as string[]).includes(value)
    ? without(query, key, value)
    : { [key]: [...query[key], value] };

// Every filter that is on, each with the change that takes it off.
export function companyChips(
  query: CompaniesQuery,
  words: BoardWords,
  t: Messages["boardCompanies"],
): { key: string; label: string; patch: Patch }[] {
  const labels = labelsOf(words, t);
  return [
    ...LISTS.flatMap((key) =>
      (query[key] as string[]).map((value) => ({
        key: `${key}-${value}`,
        label: labels.list[key](value),
        patch: without(query, key, value),
      })),
    ),
    ...FLAGS.filter((key) => query[key]).map((key) => ({
      key,
      label: labels.flag[key],
      patch: { [key]: false } as Patch,
    })),
  ];
}

// The Jobs page's sidebar, asked of companies: the number beside each choice is how many companies it would list.
export function CompanyFilters({
  query,
  facets,
  onChange,
  inSheet = false,
}: {
  query: CompaniesQuery;
  facets: CompanyFacets | null;
  onChange: (patch: Patch) => void;
  inSheet?: boolean;
}) {
  const words = useBoardWords();
  const t = useMessages("boardCompanies");
  const f = words.t.filters;
  const labels = labelsOf(words, t);
  const [find, setFind] = useState("");
  const [all, setAll] = useState<Partial<Record<ListKey, boolean>>>({});
  if (!facets)
    return (
      <aside
        className={
          inSheet
            ? "b-side-sheet flex flex-col gap-5.5 max-sm:gap-0"
            : "b-side2 sticky top-[calc(var(--navH)_+_12px)] flex flex-col gap-0 pt-0 max-wide:hidden"
        }
        aria-label={f.title}
        aria-busy="true"
      >
        <div className="flex min-h-5.5 items-baseline justify-between text-[15px] font-semibold in-[.b-side-sheet]:hidden in-[.b-side2]:px-0 in-[.b-side2]:pt-3.5 in-[.b-side2]:pb-2.5 in-[.b-side2]:text-[15px]">
          <span>{f.title}</span>
        </div>
        <div className="grid gap-4 py-3" aria-hidden>
          {Array.from({ length: 12 }, (_, i) => (
            <i
              className="block h-3 rounded-md bg-[#eceff5] [&:nth-child(4n_+_1)]:mt-2.5 [&:nth-child(4n_+_1)]:h-3.5 [&:nth-child(4n_+_1)]:w-[45%]"
              key={i}
            />
          ))}
        </div>
      </aside>
    );

  // A list's choices that find a company, or are on; null when there are none, and its group goes with them.
  const group = (
    key: ListKey,
    title: string,
    values: [string, number][],
    o: { open?: boolean; before?: ReactNode } = {},
  ) => {
    const on = query[key] as string[];
    const missing = on.filter((value) => !values.some(([each]) => each === value));
    const choices = [...values.filter(([value, n]) => n > 0 || on.includes(value))];
    if (!choices.length && !missing.length && !o.before) return null;
    const open = all[key] || !!(key === "country" && find.trim());
    const shown = open ? choices : choices.filter(([value], i) => i < SHORT || on.includes(value));
    return (
      <Group title={title} on={on.length} open={o.open}>
        {o.before}
        {[...missing.map((value): [string, number] => [value, 0]), ...shown].map(([value, n]) => (
          <Option
            key={value}
            on={on.includes(value)}
            label={key === "size" ? t.size[value as CompanySize] : labels.list[key](value)}
            count={n}
            onClick={() => onChange(toggled(query, key, value))}
          />
        ))}
        {choices.length > SHORT && !(key === "country" && find.trim()) ? (
          <button
            type="button"
            className="mt-1 cursor-pointer py-1 text-[13px] font-medium text-pen-700 hover:underline hover:underline-offset-3"
            onClick={() => setAll({ ...all, [key]: !open })}
          >
            {open ? f.fewer : fmt(f.all, { count: words.n(choices.length) })}
          </button>
        ) : null}
      </Group>
    );
  };
  const flags = (title: string, keys: Flag[]) =>
    keys.some((key) => query[key] || facets[key] > 0) ? (
      <Group title={title} on={keys.filter((key) => query[key]).length}>
        {keys.map((key) => (
          <Option
            key={key}
            on={query[key]}
            label={labels.flag[key]}
            count={facets[key]}
            onClick={() => onChange({ [key]: !query[key] })}
          />
        ))}
      </Group>
    ) : null;
  const word = find.trim().toLowerCase();

  return (
    <aside
      className={
        inSheet
          ? "b-side-sheet flex flex-col gap-5.5 max-sm:gap-0"
          : "b-side2 sticky top-[calc(var(--navH)_+_12px)] flex flex-col gap-0 pt-0 max-wide:hidden"
      }
      aria-label={f.title}
    >
      <div className="flex min-h-5.5 items-baseline justify-between text-[15px] font-semibold in-[.b-side-sheet]:hidden in-[.b-side2]:px-0 in-[.b-side2]:pt-3.5 in-[.b-side2]:pb-2.5 in-[.b-side2]:text-[15px]">
        <span>{f.title}</span>
        {companyChips(query, words, t).length ? (
          <button
            type="button"
            className="cursor-pointer text-[13px] font-normal text-neutral-600 underline decoration-[#c9c9c9] underline-offset-3 hover:text-neutral-950 in-[.b-side2]:font-medium in-[.b-side2]:text-pen-700 in-[.b-side2]:no-underline"
            onClick={() => onChange(NO_FILTERS)}
          >
            {words.t.clearAll}
          </button>
        ) : null}
      </div>
      {group(
        "role",
        t.hiringFor,
        WORK_KINDS.map((value): [string, number] => [value, facets.role[value] ?? 0]).sort(
          (a, b) => b[1] - a[1],
        ),
      )}
      {group(
        "workplace",
        f.workplace,
        WORKPLACES.map((value) => [value, facets.workplace[value]]),
      )}
      {flags(f.company, ["week", "startup"])}
      {flags(f.payVisa, ["pay", "visa"])}
      {group(
        "country",
        f.country,
        facets.country
          .filter(({ code }) => !word || words.country(code).toLowerCase().includes(word))
          .map(({ code, n }) => [code, n]),
        {
          before: (
            <input
              className="mt-1 mb-1.5 w-full rounded-[9px] border border-neutral-200 bg-white px-2.5 py-2 text-[13.5px] placeholder:text-[#6b6b6b]"
              type="search"
              value={find}
              onChange={(e) => setFind(e.target.value)}
              placeholder={f.findCountry}
              aria-label={f.findCountry}
            />
          ),
        },
      )}
      {group(
        "size",
        t.head.open,
        SIZES.map((value) => [value, facets.size[value]]),
      )}
      {group(
        "level",
        f.level,
        LEVELS.map((value) => [value, facets.level[value] ?? 0]),
        { open: false },
      )}
      {group(
        "type",
        f.type,
        EMPLOYMENT_TYPES.map((value) => [value, facets.type[value] ?? 0]),
        { open: false },
      )}
    </aside>
  );
}
