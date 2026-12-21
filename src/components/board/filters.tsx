"use client";

import { type ReactNode, useState } from "react";
import { fmt } from "@/i18n/fmt";
import { WORK_KINDS } from "@/lib/board/kinds";
import { EMPLOYMENT_TYPES, type EmploymentType, type Seniority } from "@/lib/job-feed/types";
import { POSTED, REGIONS, WORKPLACES } from "./address";
import type { BoardFacets, BoardQuery, Posted } from "./types";
import { useBoardWords, type BoardWords } from "./words";

const COUNTRY = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code: string) => {
  try {
    return COUNTRY.of(code) ?? code;
  } catch {
    return code;
  }
};

const LEVELS: Seniority[] = ["intern", "junior", "mid", "senior", "lead", "director"];

export function Option({
  on,
  label,
  count,
  onClick,
  id,
  radio = false,
}: {
  on: boolean;
  label: string;
  count: number | undefined;
  onClick: () => void;
  id?: string;
  radio?: boolean;
}) {
  const { n } = useBoardWords();
  // A choice with no jobs in this search is left out, unless it is on.
  if (count === 0 && !on) return null;
  return (
    <button
      type="button"
      id={id}
      role={radio ? "radio" : "checkbox"}
      aria-checked={on}
      className="b-opt relative isolate flex min-h-10 w-full cursor-pointer items-center gap-2.75 rounded-[9px] px-2.5 text-left text-[14.5px] text-neutral-950 hover:bg-[#eaecf5] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pen-500 in-[.b-grp]:-mx-2 in-[.b-grp]:my-0 in-[.b-grp]:min-h-8.5 in-[.b-grp]:w-[calc(100%_+_16px)] in-[.b-grp]:gap-2.5 in-[.b-grp]:rounded-lg in-[.b-grp]:px-2 in-[.b-grp]:py-0 in-[.b-grp]:text-[14px] in-[.b-grp]:text-neutral-600 in-[.b-side-sheet]:-mx-2 in-[.b-side-sheet]:my-0 in-[.b-side-sheet]:min-h-8.5 in-[.b-side-sheet]:w-[calc(100%_+_16px)] in-[.b-side-sheet]:gap-2.5 in-[.b-side-sheet]:rounded-lg in-[.b-side-sheet]:px-2 in-[.b-side-sheet]:py-0 in-[.b-side-sheet]:text-[14px] in-[.b-grp]:aria-checked:font-medium in-[.b-grp]:aria-checked:text-neutral-950 max-sm:min-h-11 max-sm:[.b-grp_&]:min-h-11 max-sm:[.b-side-sheet_&]:min-h-11 [@media(hover:none)]:hover:bg-transparent"
      onClick={onClick}
    >
      <span
        className={
          radio
            ? 'size-4 flex-none rounded-full border-[1.5px] border-[#cfcfcf] in-[.b-opt[aria-checked="true"]]:border-pen-600 in-[.b-opt[aria-checked="true"]]:bg-pen-600 in-[.b-opt[aria-checked="true"]]:shadow-[inset_0_0_0_3px_#fff]'
            : 'size-4 flex-none rounded-[5px] border-[1.5px] border-[#cfcfcf] transition-[background-color,border-color,box-shadow] duration-150 in-[.b-opt[aria-checked="true"]]:border-pen-600 in-[.b-opt[aria-checked="true"]]:bg-pen-600 in-[.b-opt[aria-checked="true"]]:bg-tick in-[.b-opt[aria-checked="true"]]:bg-[length:14px] in-[.b-opt[aria-checked="true"]]:bg-center in-[.b-opt[aria-checked="true"]]:bg-no-repeat in-[.b-opt[aria-checked="true"]]:shadow-none'
        }
        aria-hidden
      />
      <span className="flex-1">{label}</span>
      <span className="min-w-9 text-right text-[13px] text-[#616161] tabular-nums">
        {count === undefined ? "" : n(count)}
      </span>
    </button>
  );
}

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

// Every filter that is on, each with the change that takes it off: the chips above the list.
export function filterChips(query: BoardQuery, words: BoardWords): FilterChip[] {
  const t = words.t.filters;
  const without = <T,>(list: T[], value: T) => list.filter((v) => v !== value);
  const chips: FilterChip[] = [];
  if (query.posted !== "any")
    chips.push({
      key: `posted-${query.posted}`,
      label: t[query.posted],
      patch: { posted: "any" },
    });
  for (const r of query.role ?? [])
    chips.push({
      key: `role-${r}`,
      label: words.kind(r),
      patch: { role: without(query.role ?? [], r) },
    });
  for (const type of query.type ?? [])
    chips.push({
      key: `type-${type}`,
      label: words.type(type),
      patch: { type: without(query.type ?? [], type) },
    });
  for (const w of query.workplace)
    chips.push({
      key: `wp-${w}`,
      label: words.workplace(w),
      patch: { workplace: without(query.workplace, w) },
    });
  for (const l of query.level)
    chips.push({
      key: `lv-${l}`,
      label: words.level(l),
      patch: { level: without(query.level, l) },
    });
  if (query.startup) chips.push({ key: "startup", label: t.startups, patch: { startup: false } });
  for (const c of query.country ?? [])
    chips.push({
      key: `c-${c}`,
      label: words.country(c),
      patch: { country: without(query.country ?? [], c) },
    });
  for (const r of query.region)
    chips.push({
      key: `r-${r}`,
      label: words.region(r),
      patch: { region: without(query.region, r) },
    });
  if (query.pay) chips.push({ key: "pay", label: t.pay, patch: { pay: false } });
  if (query.visa) chips.push({ key: "visa", label: t.visa, patch: { visa: false } });
  return chips;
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
  const remote = query.workplace.includes("remote");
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
      on: remote,
      patch: {
        workplace: remote
          ? query.workplace.filter((w) => w !== "remote")
          : [...query.workplace, "remote"],
      },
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

// A titled group that opens and closes; shows how many of its choices are on.
export function Group({
  title,
  on,
  open: start = true,
  children,
}: {
  title: string;
  on: number;
  open?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(start || on > 0);
  return (
    <fieldset className="b-grp min-w-0 in-[.b-side2]:border-0 in-[.b-side2]:px-0 in-[.b-side2]:pt-2 in-[.b-side2]:pb-2.5 in-[.b-side2]:shadow-[inset_0_1px_0_var(--color-rule)] max-sm:in-[.b-side-sheet]:first-of-type:border-t-0 [&_legend]:mb-1 [&_legend]:p-0 [&_legend]:text-[13px] [&_legend]:text-soft max-sm:[.b-side-sheet_&]:border-t max-sm:[.b-side-sheet_&]:border-rule max-sm:[.b-side-sheet_&]:px-0 max-sm:[.b-side-sheet_&]:pt-1 max-sm:[.b-side-sheet_&]:pb-2">
      <legend className="float-left w-full [&+*]:clear-both">
        <button
          className="flex min-h-9 w-full cursor-pointer items-center gap-2 text-left text-[14px] font-semibold text-neutral-950 focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen-500 max-sm:min-h-11 max-sm:text-[15px]"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className="first:flex-1">{title}</span>
          {on ? (
            <span className="grid h-4.5 min-w-4.5 place-items-center rounded-[9px] bg-pen-600 px-1.25 text-[11px] font-semibold text-white first:flex-1">
              {on}
            </span>
          ) : null}
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            aria-hidden
            className={
              'text-soft transition-[transform] duration-150 in-[button[aria-expanded="false"]]:[transform:rotate(-90deg)]'
            }
          >
            <path
              d="M3.5 5.25 7 8.75l3.5-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </legend>
      {open ? <div className="mt-0.5">{children}</div> : null}
    </fieldset>
  );
}

// The left sidebar: plain lists with the job count beside every choice. No box, no charts.
export function FilterSide({
  query,
  facets,
  onChange,
  inSheet = false,
}: {
  query: BoardQuery;
  facets: BoardFacets | null;
  onChange: (patch: Partial<BoardQuery>) => void;
  // In the phone's filter sheet: no heading (the sheet has one) and no ids (the tour's ids stay on the sidebar).
  inSheet?: boolean;
}) {
  const words = useBoardWords();
  const t = words.t.filters;
  const idOf = (id: string) => (inSheet ? undefined : id);
  const toggle = <T,>(list: T[], value: T) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  const regions = REGIONS.filter((r) => (facets?.region[r] ?? 0) > 0 || query.region.includes(r));
  const [find, setFind] = useState("");
  const [allCountries, setAllCountries] = useState(false);
  const [allKinds, setAllKinds] = useState(false);
  const kinds = WORK_KINDS.filter(
    (k) => (facets?.role?.[k] ?? 0) > 0 || query.role?.includes(k),
  ).sort((a, b) => (facets?.role?.[b] ?? 0) - (facets?.role?.[a] ?? 0));
  const shownKinds = allKinds ? kinds : kinds.filter((k, i) => i < 6 || query.role?.includes(k));
  const types = EMPLOYMENT_TYPES.filter(
    (type) => (facets?.type?.[type] ?? 0) > 0 || query.type?.includes(type),
  );
  const countries = (facets?.country ?? []).filter(
    (c) => !find.trim() || words.country(c.code).toLowerCase().includes(find.trim().toLowerCase()),
  );
  const shownCountries = allCountries || find.trim() ? countries : countries.slice(0, 6);
  const levels = LEVELS.filter((l) => (facets?.level[l] ?? 0) > 0 || query.level.includes(l));
  const any = filterChips(query, words).length > 0;
  // A group with no choices left in this search is hidden with them.
  const workplaces = WORKPLACES.filter(
    (w) => (facets?.workplace[w] ?? 0) > 0 || query.workplace.includes(w),
  );
  const startups = (facets?.startup ?? 0) > 0 || !!query.startup;
  const perks = (facets?.pay ?? 0) > 0 || (facets?.visa ?? 0) > 0 || query.pay || query.visa;

  // Before the first answer: grey lines, so the groups don't jump in one by one.
  if (!facets)
    return (
      <aside
        className={
          inSheet
            ? "b-side-sheet flex flex-col gap-5.5 max-sm:gap-0"
            : "b-side2 sticky top-[calc(var(--navH)_+_12px)] flex flex-col gap-0 pt-0 max-wide:hidden max-[1361px]:wide:in-[.b-board.b-open]:hidden"
        }
        aria-label={t.title}
        aria-busy="true"
      >
        <div className="b-side-h flex min-h-5.5 items-baseline justify-between text-[15px] font-semibold in-[.b-side-sheet]:hidden in-[.b-side2]:px-0 in-[.b-side2]:pt-3.5 in-[.b-side2]:pb-2.5 in-[.b-side2]:text-[15px]">
          <span>{t.title}</span>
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

  return (
    <aside
      id={idOf("board-filters")}
      className={
        inSheet
          ? "b-side-sheet flex flex-col gap-5.5 max-sm:gap-0"
          : "b-side2 sticky top-[calc(var(--navH)_+_12px)] flex flex-col gap-0 pt-0 max-wide:hidden max-[1361px]:wide:in-[.b-board.b-open]:hidden"
      }
      aria-label={t.title}
    >
      <div className="b-side-h flex min-h-5.5 items-baseline justify-between text-[15px] font-semibold in-[.b-side-sheet]:hidden in-[.b-side2]:px-0 in-[.b-side2]:pt-3.5 in-[.b-side2]:pb-2.5 in-[.b-side2]:text-[15px]">
        <span>{t.title}</span>
        {any ? (
          <button
            type="button"
            className="b-clear cursor-pointer text-[13px] font-normal text-neutral-600 underline decoration-[#c9c9c9] underline-offset-3 hover:text-neutral-950 in-[.b-side2]:font-medium in-[.b-side2]:text-pen-700 in-[.b-side2]:no-underline"
            onClick={() => onChange(CLEAR_FILTERS)}
          >
            {words.t.clearAll}
          </button>
        ) : null}
      </div>
      <Group title={t.posted} on={query.posted === "any" ? 0 : 1}>
        {POSTED.map((value) => (
          <Option
            key={value}
            id={idOf(`posted-${value}`)}
            radio
            on={query.posted === value}
            label={t[value]}
            count={facets?.posted[value]}
            onClick={() => onChange({ posted: value })}
          />
        ))}
      </Group>
      {kinds.length ? (
        <Group title={t.kind} on={query.role?.length ?? 0}>
          {shownKinds.map((k) => (
            <Option
              key={k}
              on={!!query.role?.includes(k)}
              label={words.kind(k)}
              count={facets?.role?.[k]}
              onClick={() => onChange({ role: toggle(query.role ?? [], k) })}
            />
          ))}
          {kinds.length > 6 ? (
            <button
              type="button"
              className="mt-1 cursor-pointer py-1 text-[13px] font-medium text-pen-700 hover:underline hover:underline-offset-3"
              onClick={() => setAllKinds(!allKinds)}
            >
              {allKinds ? t.fewer : fmt(t.all, { count: words.n(kinds.length) })}
            </button>
          ) : null}
        </Group>
      ) : null}
      {types.length ? (
        <Group title={t.type} on={query.type?.length ?? 0}>
          {types.map((type) => (
            <Option
              key={type}
              id={idOf(`type-${type}`)}
              on={!!query.type?.includes(type)}
              label={words.type(type)}
              count={facets?.type?.[type]}
              onClick={() => onChange({ type: toggle<EmploymentType>(query.type ?? [], type) })}
            />
          ))}
        </Group>
      ) : null}
      {workplaces.length ? (
        <Group title={t.workplace} on={query.workplace.length}>
          {workplaces.map((w) => (
            <Option
              key={w}
              id={idOf(`workplace-${w}`)}
              on={query.workplace.includes(w)}
              label={words.workplace(w)}
              count={facets?.workplace[w]}
              onClick={() => onChange({ workplace: toggle(query.workplace, w) })}
            />
          ))}
        </Group>
      ) : null}
      {levels.length ? (
        <Group title={t.level} on={query.level.length}>
          {levels.map((l) => (
            <Option
              key={l}
              on={query.level.includes(l)}
              label={words.level(l)}
              count={facets?.level[l]}
              onClick={() => onChange({ level: toggle(query.level, l) })}
            />
          ))}
        </Group>
      ) : null}
      {startups ? (
        <Group title={t.company} on={query.startup ? 1 : 0}>
          <Option
            id={idOf("startup")}
            on={!!query.startup}
            label={t.startups}
            count={facets?.startup}
            onClick={() => onChange({ startup: !query.startup })}
          />
        </Group>
      ) : null}
      {facets?.country?.length ? (
        <Group title={t.country} on={query.country?.length ?? 0}>
          <input
            className="mt-1 mb-1.5 w-full rounded-[9px] border border-neutral-200 bg-white px-2.5 py-2 text-[13.5px] placeholder:text-[#6b6b6b]"
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder={t.findCountry}
            aria-label={t.findCountry}
          />
          {shownCountries.map((c) => (
            <Option
              key={c.code}
              on={!!query.country?.includes(c.code)}
              label={words.country(c.code)}
              count={c.n}
              onClick={() => onChange({ country: toggle(query.country ?? [], c.code) })}
            />
          ))}
          {!find.trim() && countries.length > 6 ? (
            <button
              type="button"
              className="mt-1 cursor-pointer py-1 text-[13px] font-medium text-pen-700 hover:underline hover:underline-offset-3"
              onClick={() => setAllCountries(!allCountries)}
            >
              {allCountries ? t.fewer : fmt(t.all, { count: words.n(countries.length) })}
            </button>
          ) : null}
        </Group>
      ) : null}
      {regions.length ? (
        <Group title={t.region} on={query.region.length} open={false}>
          {regions.map((r) => (
            <Option
              key={r}
              on={query.region.includes(r)}
              label={words.region(r)}
              count={facets?.region[r]}
              onClick={() => onChange({ region: toggle(query.region, r) })}
            />
          ))}
        </Group>
      ) : null}
      {perks ? (
        <Group title={t.payVisa} on={(query.pay ? 1 : 0) + (query.visa ? 1 : 0)}>
          <Option
            id={idOf("pay")}
            on={query.pay}
            label={t.pay}
            count={facets?.pay}
            onClick={() => onChange({ pay: !query.pay })}
          />
          <Option
            on={query.visa}
            label={t.visa}
            count={facets?.visa}
            onClick={() => onChange({ visa: !query.visa })}
          />
        </Group>
      ) : null}
    </aside>
  );
}
