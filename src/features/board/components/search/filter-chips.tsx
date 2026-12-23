"use client";

import type { BoardFacets, BoardQuery, Posted, Workplace } from "../data/types";
import { CloseIcon } from "../ui/sheet";
import { CHIP } from "../ui/ui";
import { useBoardWords, type BoardWords } from "../ui/words";
import { fmt } from "@/i18n/fmt";
import { kindsNamed, namesOfKinds, type WorkKind } from "@/features/board/lib/kinds";
import { cn } from "@/lib/utils";

export const CLEAR_FILTERS: Partial<BoardQuery> = {
  posted: "any",
  workplace: [],
  level: [],
  region: [],
  type: [],
  role: [],
  country: [],
  startup: false,
  pay: false,
  visa: false,
};

export type FilterChip = { key: string; label: string; patch: Partial<BoardQuery> };

export type ListKey = "role" | "type" | "workplace" | "level" | "country" | "region";
export const listOf = (query: BoardQuery, key: ListKey) => (query[key] ?? []) as string[];
// The change that turns one choice of a list on, or off again.
export const toggled = (query: BoardQuery, key: ListKey, value: string): Partial<BoardQuery> => {
  const list = listOf(query, key);
  return { [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
};
export const toggleRemote = <T extends { workplace: Workplace[] }>({ workplace }: T) => ({
  workplace: workplace.includes("remote")
    ? workplace.filter((each) => each !== "remote")
    : [...workplace, "remote" as const],
});

// The kinds of work left when a group, or one kind, is taken off.
export const withoutKinds = (kinds: readonly WorkKind[] = [], name: string): WorkKind[] => {
  const off = kindsNamed([name]);
  return kinds.filter((kind) => !off.includes(kind));
};

// Every filter that is on, each with the change that takes it off: the chips above the list.
export function filterChips(query: BoardQuery, words: BoardWords): FilterChip[] {
  const t = words.t.filters;
  const list = <T extends string>(key: ListKey, short: string, name: (value: T) => string) =>
    listOf(query, key).map((value) => ({
      key: `${short}-${value}`,
      label: name(value as T),
      patch: toggled(query, key, value),
    }));
  const flag = (key: "startup" | "pay" | "visa", label: string) =>
    query[key] ? [{ key, label, patch: { [key]: false } }] : [];
  const { posted } = query;
  return [
    ...(posted === "any"
      ? []
      : [{ key: `posted-${posted}`, label: t[posted], patch: { posted: "any" as const } }]),
    ...namesOfKinds(query.role ?? []).map((name) => ({
      key: `role-${name}`,
      label: words.kindOrGroup(name),
      patch: { role: withoutKinds(query.role, name) },
    })),
    ...list("type", "type", words.type),
    ...list("workplace", "wp", words.workplaceChoice),
    ...list("level", "lv", words.levelChoice),
    ...flag("startup", t.startups),
    ...list("country", "c", words.country),
    ...list("region", "r", words.region),
    ...flag("pay", t.pay),
    ...flag("visa", t.visa),
  ];
}

// The filters that are on, each to take off with a click.
export function Chips<P>({
  chips,
  className,
  onRemove,
}: {
  chips: { key: string; label: string; patch: P }[];
  className: string;
  onRemove: (patch: P) => void;
}) {
  const { removeFilter } = useBoardWords().t.jobs;
  if (!chips.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          className={CHIP}
          onClick={() => onRemove(chip.patch)}
          aria-label={fmt(removeFilter, { filter: chip.label })}
        >
          {chip.label}
          <CloseIcon />
        </button>
      ))}
    </div>
  );
}

// The most used filters as one-tap pills above the list, with the sidebar's own counts and state.
export type FilterPill = { label: string; count: number; on: boolean; patch: Partial<BoardQuery> };
// The removable chips (filterChips keys) a pressed pill already stands for.
export const NOT_PILLS: ReadonlySet<string> = new Set([
  "wp-remote",
  "posted-24h",
  "posted-7d",
  "startup",
]);

export function filterPills(
  query: BoardQuery,
  facets: BoardFacets | null,
  words: BoardWords,
): FilterPill[] {
  if (!facets) return [];
  const t = words.t.filters;
  const posted = (value: Posted): FilterPill => ({
    label: t[value],
    count: facets.posted[value],
    on: query.posted === value,
    patch: { posted: query.posted === value ? "any" : value },
  });
  const pills: FilterPill[] = [
    {
      label: words.workplace("remote"),
      count: facets.workplace.remote,
      on: query.workplace.includes("remote"),
      patch: toggleRemote(query),
    },
    posted("24h"),
    posted("7d"),
    {
      label: t.startups,
      count: facets.startup ?? 0,
      on: !!query.startup,
      patch: { startup: !query.startup },
    },
  ];
  return pills.filter((pill) => pill.on || pill.count > 0);
}
