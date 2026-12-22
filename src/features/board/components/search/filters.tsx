"use client";

import { type ReactNode, useState } from "react";
import { fmt } from "@/i18n/fmt";
import { WORK_KINDS } from "@/features/board/lib/kinds";
import { BOARD_LEVELS, EMPLOYMENT_TYPES, type Seniority } from "@/features/jobs/lib/types";
import { cn } from "@/lib/utils";
import { POSTED, REGIONS, WORKPLACES } from "./address";
import type { BoardFacets, BoardQuery } from "../data/types";
import { useBoardWords } from "../ui/words";
import { CLEAR_FILTERS, filterChips, listOf, toggled, type ListKey } from "./filter-chips";

export const LEVELS: Seniority[] = ["intern", "junior", "mid", "senior", "lead", "director"];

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

const FIND =
  "mt-1 mb-1.5 w-full rounded-[9px] border border-neutral-200 bg-white px-2.5 py-2 text-[13.5px] placeholder:text-[#6b6b6b]";

// The box that narrows a long list of countries.
export function FindCountry({ value, onFind }: { value: string; onFind: (value: string) => void }) {
  const { findCountry } = useBoardWords().t.filters;
  return (
    <input
      className={FIND}
      type="search"
      value={value}
      onChange={(e) => onFind(e.target.value)}
      placeholder={findCountry}
      aria-label={findCountry}
    />
  );
}

// Shows a long list whole, or short again.
export function ShowAll({ all, count, onAll }: { all: boolean; count: number; onAll: () => void }) {
  const { t, n } = useBoardWords();
  return (
    <button
      type="button"
      className="mt-1 cursor-pointer py-1 text-[13px] font-medium text-pen-700 hover:underline hover:underline-offset-3"
      onClick={onAll}
    >
      {all ? t.filters.fewer : fmt(t.filters.all, { count: n(count) })}
    </button>
  );
}

// The left sidebar around its groups: a heading, "Clear all" when something is on, and grey lines before the first
// answer (no children yet), so the groups don't jump in one by one.
export function SideFrame({
  id,
  className,
  inSheet,
  onClear,
  children,
}: {
  id?: string;
  className?: string;
  // In the phone's filter sheet: no heading, as the sheet has one.
  inSheet: boolean;
  onClear: (() => void) | null;
  children: ReactNode;
}) {
  const { t } = useBoardWords();
  return (
    <aside
      id={children ? id : undefined}
      className={
        inSheet
          ? "b-side-sheet flex flex-col gap-5.5 max-sm:gap-0"
          : cn(
              "b-side2 sticky top-[calc(var(--navH)_+_12px)] flex flex-col gap-0 pt-0 max-wide:hidden",
              className,
            )
      }
      aria-label={t.filters.title}
      aria-busy={children ? undefined : "true"}
    >
      <div className="flex min-h-5.5 items-baseline justify-between text-[15px] font-semibold in-[.b-side-sheet]:hidden in-[.b-side2]:px-0 in-[.b-side2]:pt-3.5 in-[.b-side2]:pb-2.5 in-[.b-side2]:text-[15px]">
        <span>{t.filters.title}</span>
        {children && onClear ? (
          <button
            type="button"
            className="cursor-pointer text-[13px] font-normal text-neutral-600 underline decoration-[#c9c9c9] underline-offset-3 hover:text-neutral-950 in-[.b-side2]:font-medium in-[.b-side2]:text-pen-700 in-[.b-side2]:no-underline"
            onClick={onClear}
          >
            {t.clearAll}
          </button>
        ) : null}
      </div>
      {children ?? (
        <div className="grid gap-4 py-3" aria-hidden>
          {Array.from({ length: 12 }, (_, i) => (
            <i
              className="block h-3 rounded-md bg-[#eceff5] [&:nth-child(4n_+_1)]:mt-2.5 [&:nth-child(4n_+_1)]:h-3.5 [&:nth-child(4n_+_1)]:w-[45%]"
              key={i}
            />
          ))}
        </div>
      )}
    </aside>
  );
}

const SHORT = 6;

// Plain lists with the job count beside every choice. No box, no charts.
export function FilterSide({
  query,
  facets,
  onChange,
  inSheet = false,
}: {
  query: BoardQuery;
  facets: BoardFacets | null;
  onChange: (patch: Partial<BoardQuery>) => void;
  // No ids in the sheet: the tour's ids stay on the sidebar.
  inSheet?: boolean;
}) {
  const words = useBoardWords();
  const t = words.t.filters;
  const idOf = (id: string) => (inSheet ? undefined : id);
  const [find, setFind] = useState("");
  const [allCountries, setAllCountries] = useState(false);
  const [allKinds, setAllKinds] = useState(false);

  // The choices that find a job, or are on: a group with none left in this search is hidden with them.
  const live = <T extends string>(
    key: ListKey,
    values: readonly T[],
    counts?: Partial<Record<T, number>>,
  ) => values.filter((v) => (counts?.[v] ?? 0) > 0 || listOf(query, key).includes(v));
  const options = <T extends string>(
    key: ListKey,
    values: readonly T[],
    name: (value: T) => string,
    count: (value: T) => number | undefined,
    ids = false,
  ) =>
    values.map((value) => (
      <Option
        key={value}
        id={ids ? idOf(`${key}-${value}`) : undefined}
        on={listOf(query, key).includes(value)}
        label={name(value)}
        count={count(value)}
        onClick={() => onChange(toggled(query, key, value))}
      />
    ));
  const flag = (key: "startup" | "pay" | "visa", label: string, id?: string) => (
    <Option
      id={id && idOf(id)}
      on={!!query[key]}
      label={label}
      count={facets?.[key]}
      onClick={() => onChange({ [key]: !query[key] })}
    />
  );
  const groups = (facets: BoardFacets) => {
    const kinds = live("role", WORK_KINDS, facets.role).sort(
      (a, b) => (facets.role?.[b] ?? 0) - (facets.role?.[a] ?? 0),
    );
    const types = live("type", EMPLOYMENT_TYPES, facets.type);
    const workplaces = live("workplace", WORKPLACES, facets.workplace);
    const levels = live("level", BOARD_LEVELS, facets.level);
    const regions = live("region", REGIONS, facets.region);
    const word = find.trim().toLowerCase();
    const countries = (facets.country ?? []).filter(
      (c) => !word || words.country(c.code).toLowerCase().includes(word),
    );
    const shownCountries = allCountries || word ? countries : countries.slice(0, SHORT);
    return (
      <>
        <Group title={t.posted} on={query.posted === "any" ? 0 : 1}>
          {POSTED.map((value) => (
            <Option
              key={value}
              id={idOf(`posted-${value}`)}
              radio
              on={query.posted === value}
              label={t[value]}
              count={facets.posted[value]}
              onClick={() => onChange({ posted: value })}
            />
          ))}
        </Group>
        {kinds.length ? (
          <Group title={t.kind} on={listOf(query, "role").length}>
            {options(
              "role",
              allKinds ? kinds : kinds.filter((k, i) => i < SHORT || query.role?.includes(k)),
              words.kind,
              (k) => facets.role?.[k],
            )}
            {kinds.length > SHORT ? (
              <ShowAll all={allKinds} count={kinds.length} onAll={() => setAllKinds(!allKinds)} />
            ) : null}
          </Group>
        ) : null}
        {types.length ? (
          <Group title={t.type} on={listOf(query, "type").length}>
            {options("type", types, words.type, (type) => facets.type?.[type], true)}
          </Group>
        ) : null}
        {workplaces.length ? (
          <Group title={t.workplace} on={query.workplace.length}>
            {options(
              "workplace",
              workplaces,
              words.workplaceChoice,
              (w) => facets.workplace[w],
              true,
            )}
          </Group>
        ) : null}
        {levels.length ? (
          <Group title={t.level} on={query.level.length}>
            {options("level", levels, words.levelChoice, (l) => facets.level[l])}
          </Group>
        ) : null}
        {(facets.startup ?? 0) > 0 || query.startup ? (
          <Group title={t.company} on={query.startup ? 1 : 0}>
            {flag("startup", t.startups, "startup")}
          </Group>
        ) : null}
        {facets.country?.length ? (
          <Group title={t.country} on={listOf(query, "country").length}>
            <FindCountry value={find} onFind={setFind} />
            {options(
              "country",
              shownCountries.map((c) => c.code),
              words.country,
              (code) => countries.find((c) => c.code === code)?.n,
            )}
            {!word && countries.length > SHORT ? (
              <ShowAll
                all={allCountries}
                count={countries.length}
                onAll={() => setAllCountries(!allCountries)}
              />
            ) : null}
          </Group>
        ) : null}
        {regions.length ? (
          <Group title={t.region} on={query.region.length} open={false}>
            {options("region", regions, words.region, (r) => facets.region[r])}
          </Group>
        ) : null}
        {facets.pay > 0 || facets.visa > 0 || query.pay || query.visa ? (
          <Group title={t.payVisa} on={(query.pay ? 1 : 0) + (query.visa ? 1 : 0)}>
            {flag("pay", t.pay, "pay")}
            {flag("visa", t.visa)}
          </Group>
        ) : null}
      </>
    );
  };

  return (
    <SideFrame
      id={idOf("board-filters")}
      className="max-[1280px]:wide:in-[.b-board.b-open]:hidden"
      inSheet={inSheet}
      onClear={filterChips(query, words).length ? () => onChange(CLEAR_FILTERS) : null}
    >
      {facets ? groups(facets) : null}
    </SideFrame>
  );
}
