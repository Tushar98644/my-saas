"use client";

import {
  Globe,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useFormat, useLocale, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { api } from "@/lib/api/client";
import { COUNTRY_CODES, countryName } from "@/features/eligibility/lib/places";
import { regionNamesFor, type RegionName } from "@/features/jobs/lib/feed/looking-for";
import {
  NEAR_KM,
  type AreaOption,
  type CityOption,
  type NearKm,
} from "@/features/jobs/lib/feed/types";
import { cn } from "@/lib/utils";
import { NO_PLACE, POINT_KM, type FilterMemory, type Point } from "./filter-memory";
import { locate } from "./geolocate";
import { areaLabel, cityLabel } from "./view";
import { QUIET_FIELD } from "@/features/dashboard/components/paint";

const TYPING_PAUSE_MS = 200;
const COUNTRIES_SHOWN = 2;

type Results =
  { query: string; cities: CityOption[]; areas: AreaOption[] } | { query: string; error: true };

// One place for the Location box: a city, a state, a country or the person's own spot, or none.
export type PlacePick = Pick<FilterMemory, "nearCity" | "area" | "country" | "nearKm"> & {
  point: Point | null;
};

type LocationFilterProps = {
  city: CityOption | null;
  area: AreaOption | null;
  // A picked country, while it's the Looking for line's place.
  country: string | null;
  km: NearKm | null;
  point: Point | null;
  onPlace: (pick: PlacePick) => void;
  onKm: (km: NearKm | null) => void;
  // A country is the Looking for line's place, so it can be picked only once that line can change.
  countries: boolean;
};

export function useRegionName() {
  const locale = useLocale();
  return useMemo(() => regionNamesFor(locale), [locale]);
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

// Countries whose name, in the reader's words or in English, starts with what was typed.
function countriesFor(typed: string, regionName: RegionName | undefined): string[] {
  const key = plain(typed);
  if (key.length < 2) return [];
  return COUNTRY_CODES.filter((code) =>
    [regionName?.(code), countryName(code)].some((name) => name && plain(name).startsWith(key)),
  ).slice(0, COUNTRIES_SHOWN);
}

type Option = { key: string; label: string; kind: string; icon: LucideIcon; pick: () => void };

export function LocationFilter({
  city,
  area,
  country,
  km,
  point,
  onPlace,
  onKm,
  countries,
}: LocationFilterProps) {
  const { filters: t } = useMessages("jobs");
  const format = useFormat();
  const regionName = useRegionName();
  const ids = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [cursor, setCursor] = useState({ query: "", index: 0 });
  const [closed, setClosed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [denied, setDenied] = useState(false);
  // After a pick the box becomes the place and its ✕; after the ✕ it's the box again. Focus follows.
  const focusNext = useRef<"remove" | "input" | null>(null);
  const typed = query.trim();

  useEffect(() => {
    if (typed.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api
        .searchCities(typed, controller.signal)
        .then((res) => setResults({ query: typed, cities: res.cities, areas: res.areas ?? [] }))
        .catch(() => {
          if (!controller.signal.aborted) setResults({ query: typed, error: true });
        });
    }, TYPING_PAUSE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [typed]);

  function findMe() {
    setLocating(true);
    setDenied(false);
    locate()
      .then((found) => onPlace({ ...NO_PLACE, nearKm: km ?? POINT_KM, point: found }))
      .catch(() => setDenied(true))
      .finally(() => setLocating(false));
  }

  function pick(patch: Partial<PlacePick>) {
    focusNext.current = "remove";
    onPlace({ ...NO_PLACE, point: null, ...patch });
    setQuery("");
  }

  function remove() {
    focusNext.current = "input";
    onPlace({ ...NO_PLACE, point: null });
  }

  const current = typed.length >= 2 && results?.query === typed ? results : null;
  const searching = typed.length >= 2 && current === null;
  const chosen = point
    ? t.yourLocation
    : city
      ? cityLabel(city, regionName)
      : area
        ? areaLabel(area, regionName)
        : country
          ? (regionName?.(country) ?? countryName(country))
          : null;
  const options: Option[] =
    current && !("error" in current)
      ? [
          ...(countries ? countriesFor(typed, regionName) : []).map((code) => ({
            key: `c:${code}`,
            label: regionName?.(code) ?? countryName(code),
            kind: t.placeKinds.country,
            icon: Globe,
            pick: () => pick({ country: code }),
          })),
          ...current.areas.map((option) => ({
            key: `a:${option.country}.${option.admin}`,
            label: areaLabel(option, regionName),
            kind: t.placeKinds.area,
            icon: MapIcon,
            pick: () => pick({ area: option }),
          })),
          ...current.cities.map((option) => ({
            key: `p:${option.id}`,
            label: cityLabel(option, regionName),
            kind: t.placeKinds.city,
            icon: MapPin,
            pick: () => pick({ nearCity: option }),
          })),
        ]
      : [];
  const open = !chosen && !closed && current !== null;
  const listed = open && options.length > 0;
  // The first suggestion is the one Enter picks until the arrow keys move.
  const active = cursor.query === typed ? Math.min(cursor.index, options.length - 1) : 0;
  const optionId = (index: number) => `${ids}-option-${index}`;
  // Only a city or the person's own spot has a middle to measure from; near me always measures.
  const measured = point !== null || city !== null;
  const status = !current
    ? ""
    : "error" in current
      ? t.cityFailed
      : options.length === 0
        ? t.cityNone
        : format.plural(t.cityFound, options.length);

  function move(index: number) {
    const count = options.length;
    if (count === 0) return;
    setClosed(false);
    setCursor({ query: typed, index: (index + count) % count });
  }

  const inputId = `${ids}-city`;
  const listId = `${ids}-list`;

  function onInputKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move(closed ? 0 : active + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter" && listed) {
      event.preventDefault();
      options[active]?.pick();
    } else if (event.key === "Escape" && (open || query)) {
      event.preventDefault();
      if (open) setClosed(true);
      else setQuery("");
    }
  }

  function onOptionKey(event: KeyboardEvent<HTMLLIElement>, index: number) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
      move(next);
      document.getElementById(optionId(next))?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      options[index]?.pick();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setClosed(true);
      document.getElementById(inputId)?.focus();
    }
  }

  return (
    <div className="flex flex-col gap-1.5 sm:col-span-2">
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-56 flex-1 flex-col gap-1.5">
          <Label id={`${ids}-label`} htmlFor={chosen ? undefined : inputId}>
            {t.near}
          </Label>
          {chosen ? (
            <div
              role="group"
              aria-labelledby={`${ids}-label`}
              className="inline-flex h-10 min-w-0 items-center gap-1.5 rounded-xl bg-surface pr-1 pl-3 text-sm text-ink shadow-[inset_0_0_0_1px_var(--line)]"
            >
              {point ? (
                <LocateFixed aria-hidden className="size-4 shrink-0 text-muted" />
              ) : country && !city && !area ? (
                <Globe aria-hidden className="size-4 shrink-0 text-muted" />
              ) : (
                <MapPin aria-hidden className="size-4 shrink-0 text-muted" />
              )}
              <span className="min-w-0 flex-1 truncate">{chosen}</span>
              <button
                ref={(node) => {
                  if (node && focusNext.current === "remove") {
                    focusNext.current = null;
                    node.focus();
                  }
                }}
                type="button"
                aria-label={fmt(t.remove, { place: chosen })}
                onClick={remove}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/6 hover:text-ink"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
          ) : (
            <div
              className="relative min-w-0"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setClosed(true);
              }}
            >
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
              />
              <Input
                ref={(node) => {
                  if (node && focusNext.current === "input") {
                    focusNext.current = null;
                    node.focus();
                  }
                }}
                id={inputId}
                type="search"
                role="combobox"
                value={query}
                maxLength={60}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setClosed(false);
                }}
                onClick={() => setClosed(false)}
                onKeyDown={onInputKey}
                placeholder={t.cityPlaceholder}
                aria-label={t.cityLabel}
                aria-expanded={listed}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={listed ? optionId(active) : undefined}
                autoComplete="off"
                spellCheck={false}
                className={cn(QUIET_FIELD, "pl-10")}
              />
              <div
                className={cn(
                  "absolute inset-x-0 top-full z-20 mt-1 rounded-xl bg-surface p-1 shadow-[var(--ring),var(--sh-2)]",
                  !open && !searching && "hidden",
                )}
              >
                {searching ? (
                  <p className="flex items-center gap-2 px-3 py-2 text-sm text-muted">
                    <Spinner className="size-4" /> {t.citySearching}
                  </p>
                ) : listed ? null : (
                  <p className="px-3 py-2 text-sm text-muted">{status}</p>
                )}
                <ul
                  id={listId}
                  role="listbox"
                  aria-label={t.cityLabel}
                  className={cn("flex flex-col gap-0.5", !listed && "hidden")}
                >
                  {listed
                    ? options.map((option, index) => (
                        <li
                          key={option.key}
                          id={optionId(index)}
                          role="option"
                          aria-selected={index === active}
                          tabIndex={index === active ? 0 : -1}
                          onClick={option.pick}
                          onKeyDown={(event) => onOptionKey(event, index)}
                          onMouseMove={() => {
                            if (index !== active) setCursor({ query: typed, index });
                          }}
                          className={cn(
                            "flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink -outline-offset-2",
                            index === active && "bg-ink/5",
                          )}
                        >
                          <option.icon aria-hidden className="size-4 shrink-0 text-subtle" />
                          <span className="min-w-0 flex-1 truncate">{option.label}</span>
                          <span className="shrink-0 text-xs text-subtle">{option.kind}</span>
                        </li>
                      ))
                    : null}
                </ul>
              </div>
            </div>
          )}
        </div>
        {measured ? (
          <div className="flex w-full flex-col gap-1.5 sm:w-44">
            <Label htmlFor={`${ids}-km`}>{t.within}</Label>
            <Select
              id={`${ids}-km`}
              value={km === null ? (point ? String(POINT_KM) : "") : String(km)}
              onChange={(event) => {
                const value = Number(event.target.value);
                onKm((NEAR_KM as readonly number[]).includes(value) ? (value as NearKm) : null);
              }}
            >
              {point ? null : <option value="">{t.anyDistance}</option>}
              {NEAR_KM.map((value) => (
                <option key={value} value={value}>
                  {fmt(t.withinKm, { count: format.number(value) })}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
        {point ? null : (
          <Button
            variant="secondary"
            loading={locating}
            onClick={findMe}
            className="shrink-0 max-sm:w-full"
          >
            <LocateFixed aria-hidden />
            {t.useLocation}
          </Button>
        )}
      </div>
      {/* Only how many places were found is read out, not the list itself. */}
      <p aria-live="polite" className="sr-only">
        {chosen ? "" : status}
      </p>
      {locating ? (
        <p role="status" className="text-xs/5 text-muted">
          {t.locating}
        </p>
      ) : null}
      {denied ? (
        <p role="alert" className="text-xs/5 text-fail-ink">
          {t.locationOff}
        </p>
      ) : null}
      <p className="text-xs/5 text-subtle">{t.nearHint}</p>
    </div>
  );
}
