"use client";

import { type ReactNode, useState } from "react";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import type { Messages } from "@/i18n/messages";
import { namesOfKinds, type WorkKind } from "@/features/board/lib/kinds";
import { EMPLOYMENT_TYPES, type EmploymentType, type Seniority } from "@/features/jobs/lib/types";
import { WORKPLACES } from "../search/address";
import { FindCountry, Group, LEVELS, Option, ShowAll, SideFrame } from "../search/filters";
import { withoutKinds } from "../search/filter-chips";
import { KindFilter } from "../search/kind-filter";
import type { CompaniesQuery, CompanyFacets, CompanySize, Workplace } from "../data/types";
import { NO_FILTERS } from "./use-companies";
import { type BoardWords, useBoardWords } from "../ui/words";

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
    role: (value) => words.kindOrGroup(value as WorkKind) ?? value,
    workplace: (value) => words.workplaceChoice(value as Workplace) ?? value,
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

const without = (query: CompaniesQuery, key: ListKey, value: string): Patch =>
  key === "role"
    ? { role: withoutKinds(query.role, value) }
    : { [key]: (query[key] as string[]).filter((each) => each !== value) };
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
      (key === "role" ? namesOfKinds(query.role) : (query[key] as string[])).map((value) => ({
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
          <ShowAll
            all={open}
            count={choices.length}
            onAll={() => setAll({ ...all, [key]: !open })}
          />
        ) : null}
      </Group>
    );
  };
  const flags = (facets: CompanyFacets, title: string, keys: Flag[]) =>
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

  const groups = (facets: CompanyFacets) => (
    <>
      <KindFilter
        title={t.hiringFor}
        on={query.role}
        counts={facets.role}
        groups={facets.roleGroup ?? {}}
        onChange={(role) => onChange({ role })}
      />
      {group(
        "workplace",
        f.workplace,
        WORKPLACES.map((value) => [value, facets.workplace[value]]),
      )}
      {flags(facets, f.company, ["week", "startup"])}
      {flags(facets, f.payVisa, ["pay", "visa"])}
      {group(
        "country",
        f.country,
        facets.country
          .filter(({ code }) => !word || words.country(code).toLowerCase().includes(word))
          .map(({ code, n }) => [code, n]),
        { before: <FindCountry value={find} onFind={setFind} /> },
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
    </>
  );

  return (
    <SideFrame
      inSheet={inSheet}
      onClear={companyChips(query, words, t).length ? () => onChange(NO_FILTERS) : null}
    >
      {facets ? groups(facets) : null}
    </SideFrame>
  );
}
