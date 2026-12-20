"use client";

import { type ReactNode, useState } from "react";
import { fmt } from "@/i18n/fmt";
import { WORK_KINDS } from "@/lib/board/kinds";
import { EMPLOYMENT_TYPES, type EmploymentType, type Seniority } from "@/lib/job-feed/types";
import { POSTED, REGIONS, WORKPLACES } from "./address";
import s from "./board.module.css";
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
      className={s.opt}
      onClick={onClick}
    >
      <span className={radio ? s.rd : s.bx} aria-hidden />
      <span className={s.optL}>{label}</span>
      <span className={s.n}>{count === undefined ? "" : n(count)}</span>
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
    <fieldset className={s.grp}>
      <legend className={s.grpH}>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span>{title}</span>
          {on ? <span className={s.onN}>{on}</span> : null}
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className={s.chev}>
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
      {open ? <div className={s.grpBody}>{children}</div> : null}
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
      <aside className={inSheet ? s.sideSheet : s.side2} aria-label={t.title} aria-busy="true">
        <div className={s.sideH}>
          <span>{t.title}</span>
        </div>
        <div className={s.sideWait} aria-hidden>
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
      </aside>
    );

  return (
    <aside
      id={idOf("board-filters")}
      className={inSheet ? s.sideSheet : s.side2}
      aria-label={t.title}
    >
      <div className={s.sideH}>
        <span>{t.title}</span>
        {any ? (
          <button type="button" className={s.clear} onClick={() => onChange(CLEAR_FILTERS)}>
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
            <button type="button" className={s.moreOpt} onClick={() => setAllKinds(!allKinds)}>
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
            className={s.grpFind}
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
              className={s.moreOpt}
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
