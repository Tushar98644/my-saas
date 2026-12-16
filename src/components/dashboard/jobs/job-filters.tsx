"use client";

import {
  ChevronDown,
  Layers,
  List,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { placeLabel } from "@/lib/job-feed/looking-for";
import type { JobFilters, WorkMode } from "@/lib/job-feed/types";
import { resumeTitle } from "@/lib/resume/ops";
import type { Resume } from "@/lib/resume/schema";
import { cn } from "@/lib/utils";
import {
  filterChips,
  NO_PLACE,
  type FilterChip,
  type FilterMemory,
  type Point,
} from "./filter-memory";
import { LocationFilter, useRegionName, type PlacePick } from "./near-filter";
import type { JobView } from "./use-job-matches";
import { areaLabel, cityLabel } from "./view";

export type JobLayout = "cards" | "list" | "map";

const TYPE_DELAY_MS = 350;

// The home page's view keys (hero .vt): a grey track, the pressed key a white tile on it.
const TRACK =
  "flex w-max shrink-0 gap-0.5 rounded-[10px] bg-(--surface-3) p-0.5 shadow-[inset_0_0_0_1px_var(--line)]";
const SEGMENT =
  "flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[length:var(--text-13,0.8125rem)] font-medium text-muted -outline-offset-2 transition-colors hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-[var(--ring),var(--sh-1)] pointer-coarse:h-10 [&>svg]:size-3.5";
const CHECKBOX = "flex min-h-11 items-center gap-2 text-sm text-ink";
// A short way back inside a line of text ("Undo", "Back to India").
export const TEXT_BUTTON =
  "rounded-md px-1 font-medium text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:bg-ink/5";
// The Looking for line's chips (looking-for-card.tsx), each with its own way out.
const CHIP =
  "inline-flex min-h-8 max-w-full items-center gap-0.5 rounded-lg bg-(--surface-2) py-0.5 pr-0.5 pl-2.5 text-[length:var(--text-13,0.8125rem)] font-medium text-ink shadow-[inset_0_0_0_1px_var(--line)] pointer-coarse:min-h-10";

// Cards, List or Map, in the page header like the home page's Jobs map pane.
export function LayoutToggle({
  layout,
  onLayout,
}: {
  layout: JobLayout;
  onLayout: (layout: JobLayout) => void;
}) {
  const { filters: t } = useMessages("jobs");
  return (
    <div role="group" aria-label={t.layout} className={TRACK}>
      <button
        type="button"
        aria-pressed={layout === "cards"}
        onClick={() => onLayout("cards")}
        className={SEGMENT}
      >
        <Layers aria-hidden />
        {t.cards}
      </button>
      <button
        type="button"
        aria-pressed={layout === "list"}
        onClick={() => onLayout("list")}
        className={SEGMENT}
      >
        <List aria-hidden />
        {t.list}
      </button>
      <button
        type="button"
        aria-pressed={layout === "map"}
        onClick={() => onLayout("map")}
        className={SEGMENT}
      >
        <MapIcon aria-hidden />
        {t.map}
      </button>
    </div>
  );
}

function SearchInput({ value, onCommit }: { value: string; onCommit: (value: string) => void }) {
  const { filters: t } = useMessages("jobs");
  const [text, setText] = useState(value);
  const [shown, setShown] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const latest = useRef(onCommit);
  // A search remembered from an earlier visit, or cleared elsewhere, lands after the first render.
  if (value !== shown) {
    setShown(value);
    if (text.trim() !== value.trim()) setText(value);
  }
  useEffect(() => {
    latest.current = onCommit;
  });
  useEffect(() => {
    if (text.trim() === value.trim()) return;
    const timer = window.setTimeout(() => latest.current(text.trim()), TYPE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [text, value]);

  return (
    <div className="relative min-w-0 flex-1">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
      />
      <Input
        ref={inputRef}
        type="search"
        value={text}
        maxLength={100}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") onCommit(text.trim());
          if (event.key === "Escape" && text) {
            event.preventDefault();
            setText("");
            onCommit("");
          }
        }}
        placeholder={t.search}
        aria-label={t.searchLabel}
        autoComplete="off"
        spellCheck={false}
        className={cn(
          "h-9 rounded-lg pl-9.5 text-sm pointer-coarse:h-11 [&::-webkit-search-cancel-button]:appearance-none",
          text && "pr-10",
        )}
      />
      {text ? (
        <button
          type="button"
          aria-label={t.clear}
          onClick={() => {
            setText("");
            onCommit("");
            inputRef.current?.focus();
          }}
          className="absolute top-1/2 right-1 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/6 hover:text-ink pointer-coarse:size-9"
        >
          <X aria-hidden className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

export type JobFiltersBarProps = {
  resumes: readonly Resume[];
  resumeId: string | null;
  onResume: (id: string) => void;
  view: JobView;
  onView: (view: JobView) => void;
  savedCount: number;
  filters: JobFilters;
  onFilters: (patch: Partial<Omit<FilterMemory, "resumeId">>) => void;
  onRemote: ((remote: boolean) => void) | null;
  profileReady: boolean;
  memory: FilterMemory;
  point: Point | null;
  // A country picked in the Location box, while it's the Looking for line's place.
  country: string | null;
  onPlace: (pick: PlacePick) => void;
  // A country can be picked only once the Looking for line can change.
  countries: boolean;
  // The country a picked city or state moved the Looking for line to, said out loud with a way back.
  movedTo: string | null;
  onUndoMove: () => void;
  onClear: () => void;
  alerts?: ReactNode;
};

function useChipLabel(memory: FilterMemory, filters: JobFilters, country: string | null) {
  const { filters: t } = useMessages("jobs");
  const format = useFormat();
  const regionName = useRegionName();
  const km = format.number(filters.near?.km ?? 0);
  return (chip: FilterChip): string => {
    switch (chip.id) {
      case "place":
        return memory.nearCity
          ? cityLabel(memory.nearCity, regionName)
          : memory.area
            ? areaLabel(memory.area, regionName)
            : "";
      case "country":
        return country ? placeLabel(`c:${country}`, undefined, regionName) : "";
      case "distance":
        return fmt(t.withinKm, { count: km });
      case "nearMe":
        return fmt(t.nearYou, { count: km });
      case "mode":
        return filters.workMode ? t[filters.workMode] : "";
      case "posted":
        return filters.postedWithin === 7 ? t.last7 : t.last30;
      case "hiring":
        return t.hiringChip;
      case "startup":
        return t.startupChip;
      case "eligible":
        return t.eligibleChip;
    }
  };
}

// Every filter that narrows the list, each removable, and one way back to none.
function ActiveFilters({
  chips,
  label,
  onRemove,
  onClear,
}: {
  chips: readonly FilterChip[];
  label: (chip: FilterChip) => string;
  onRemove: (chip: FilterChip) => void;
  onClear: () => void;
}) {
  const { filters: t, page } = useMessages("jobs");
  return (
    <div role="group" aria-label={t.active} className="flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => {
        const text = label(chip);
        return (
          <span key={chip.id} className={CHIP}>
            <span className="truncate">{text}</span>
            <button
              type="button"
              aria-label={fmt(t.removeFilter, { filter: text })}
              onClick={() => onRemove(chip)}
              className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/6 hover:text-ink pointer-coarse:size-9"
            >
              <X aria-hidden className="size-3.5" />
            </button>
          </span>
        );
      })}
      <button
        type="button"
        onClick={onClear}
        className="inline-flex min-h-8 items-center rounded-lg px-2 text-[length:var(--text-13,0.8125rem)] font-medium text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:bg-ink/5 pointer-coarse:min-h-10"
      >
        {page.clearFilters}
      </button>
    </div>
  );
}

export function JobFiltersBar({
  resumes,
  resumeId,
  onResume,
  view,
  onView,
  savedCount,
  filters,
  onFilters,
  onRemote,
  profileReady,
  memory,
  point,
  country,
  onPlace,
  countries,
  movedTo,
  onUndoMove,
  onClear,
  alerts,
}: JobFiltersBarProps) {
  const { filters: t, page } = useMessages("jobs");
  const format = useFormat();
  const ids = useId();
  const [open, setOpen] = useState(false);
  const chips = filterChips(filters, country);
  const active = chips.length;
  const chipLabel = useChipLabel(memory, filters, country);
  const regionName = useRegionName();
  const mode = filters.remote ? "remote" : (filters.workMode ?? "");

  function changeMode(value: string) {
    if (value === "remote") {
      onRemote?.(true);
      onFilters({ workMode: null });
      return;
    }
    if (filters.remote) onRemote?.(false);
    onFilters({ workMode: value === "hybrid" || value === "onsite" ? (value as WorkMode) : null });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div role="group" aria-label={t.show} className={TRACK}>
          <button
            type="button"
            aria-pressed={view === "matches"}
            onClick={() => onView("matches")}
            className={SEGMENT}
          >
            {t.best}
          </button>
          <button
            type="button"
            aria-pressed={view === "saved"}
            onClick={() => onView("saved")}
            className={SEGMENT}
          >
            {t.saved}
            <span className="inline-flex h-5 min-w-5 items-center justify-center font-mono text-[11px]/none text-subtle tabular-nums">
              {format.number(savedCount)}
            </span>
          </button>
        </div>
        {view === "matches" ? (
          <div className="flex min-w-0 flex-1 gap-2">
            <SearchInput value={filters.q} onCommit={(q) => onFilters({ q })} />
            <Button
              variant="secondary"
              size="sm"
              aria-expanded={open}
              aria-controls={`${ids}-panel`}
              onClick={() => setOpen((current) => !current)}
            >
              <SlidersHorizontal aria-hidden />
              {t.filters}
              {active > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-pass-soft px-1.5 font-mono text-[11px]/none text-pass-ink tabular-nums">
                  {format.number(active)}
                  <span className="sr-only">{t.on}</span>
                </span>
              ) : null}
              <ChevronDown
                aria-hidden
                className={cn("text-muted transition-transform", open && "rotate-180")}
              />
            </Button>
          </div>
        ) : null}
      </div>

      {view === "matches" && active > 0 ? (
        <ActiveFilters
          chips={chips}
          label={chipLabel}
          onRemove={(chip) =>
            chip.place ? onPlace({ ...NO_PLACE, point: null }) : onFilters(chip.clear)
          }
          onClear={onClear}
        />
      ) : null}

      {view === "matches" && movedTo ? (
        <p role="status" className="text-sm/6 text-muted">
          {fmt(t.movedTo, { place: placeLabel(`c:${movedTo}`, undefined, regionName) })}{" "}
          <button type="button" onClick={onUndoMove} className={TEXT_BUTTON}>
            {page.undo}
          </button>
        </p>
      ) : null}

      <div id={`${ids}-panel`}>
        {view === "matches" && open ? (
          <div className="grid gap-x-6 gap-y-3 rounded-xl bg-(--surface-2) p-4 shadow-[inset_0_0_0_1px_var(--line)] motion-safe:animate-fade-in sm:grid-cols-2 sm:p-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${ids}-posted`}>{t.posted}</Label>
              <Select
                id={`${ids}-posted`}
                value={filters.postedWithin === null ? "" : String(filters.postedWithin)}
                onChange={(event) => {
                  const value = event.target.value;
                  onFilters({ postedWithin: value === "7" ? 7 : value === "30" ? 30 : null });
                }}
              >
                <option value="">{t.anyTime}</option>
                <option value="7">{t.last7}</option>
                <option value="30">{t.last30}</option>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${ids}-mode`}>{t.workMode}</Label>
              <Select
                id={`${ids}-mode`}
                value={mode}
                onChange={(event) => changeMode(event.target.value)}
              >
                <option value="">{t.anyMode}</option>
                {onRemote || filters.remote ? <option value="remote">{t.remoteMode}</option> : null}
                <option value="hybrid">{t.hybrid}</option>
                <option value="onsite">{t.onsite}</option>
              </Select>
            </div>
            {resumes.length > 1 ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${ids}-resume`}>{t.resume}</Label>
                <Select
                  id={`${ids}-resume`}
                  value={resumeId ?? ""}
                  onChange={(event) => onResume(event.target.value)}
                >
                  {resumes.map((resume) => (
                    <option key={resume.id} value={resume.id}>
                      {resumeTitle(resume)}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
            <LocationFilter
              city={memory.nearCity}
              area={memory.area}
              country={country}
              km={memory.nearKm}
              point={point}
              onPlace={onPlace}
              onKm={(nearKm) => onFilters({ nearKm })}
              countries={countries}
            />
            <div className="flex flex-wrap gap-x-6 sm:col-span-2">
              <label className={CHECKBOX}>
                <input
                  type="checkbox"
                  checked={filters.hiring}
                  onChange={(event) => onFilters({ hiring: event.target.checked })}
                  className="size-4 accent-ink"
                />
                {t.hiring}
              </label>
              <label className={CHECKBOX}>
                <input
                  type="checkbox"
                  checked={filters.startup}
                  onChange={(event) => onFilters({ startup: event.target.checked })}
                  className="size-4 accent-ink"
                />
                {t.startup}
              </label>
              {profileReady ? (
                <label className={CHECKBOX}>
                  <input
                    type="checkbox"
                    checked={filters.eligibleOnly}
                    onChange={(event) => onFilters({ eligibleOnly: event.target.checked })}
                    className="size-4 accent-ink"
                  />
                  {t.eligible}
                </label>
              ) : null}
            </div>
            {alerts}
          </div>
        ) : null}
      </div>
    </div>
  );
}
