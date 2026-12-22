"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { preload } from "react-dom";
import { useKept } from "@/lib/arrival";
import { fmt } from "@/i18n/fmt";
import { LateImage } from "@/components/ui/late-image";
import { Lazy, lazyComponent, whenUsed } from "@/components/ui/lazy";
import { cn } from "@/lib/utils";
import { queryFromAddress } from "../search/address";
import { Drawing } from "../ui/drawing";
import { CLEAR_FILTERS, filterChips, toggleRemote } from "../search/filter-chips";
import { moneyText } from "../ui/format";
import { Flag } from "../ui/flag";
import { Icon } from "../ui/icons";
import { Logo } from "../ui/logo";
import { GlobeMap } from "./globe";
import { CITIES_LISTED, GLOBE_URL, photoAt, type CityPoint } from "./map-files";
import { SuggestBox } from "../search/search-bar";
import { CloseIcon, FilterSheet } from "../ui/sheet";
import { BOARD_PATHS, useBoardHref } from "../ui/links";
import { SiteNav } from "../ui/site-nav";
import {
  EMPTY_QUERY,
  type BoardQuery,
  type PlaceCity,
  type PlaceCountry,
  type PlacesResponse,
} from "../data/types";
import { mapParams, usePlaces } from "./use-places";
import { useBoardMap, useBoardWords } from "../ui/words";
import { btn, CHIP, BADGE } from "../ui/ui";

const ROLES = ["role"] as const;
const PLACES = ["city", "country"] as const;
const SORTS = [
  ["jobs", "sortJobs"],
  ["companies", "sortCompanies"],
  ["week", "sortWeek"],
  ["pay", "sortPay"],
] as const;
type Sort = (typeof SORTS)[number][0];

// Best usual pay: one currency at a time, the one most of these cities pay in first, never converted.
function sorted(cities: readonly PlaceCity[], sort: Sort): PlaceCity[] {
  const list = [...cities];
  if (sort === "jobs") return list;
  if (sort !== "pay") return list.sort((a, b) => b[sort] - a[sort] || b.jobs - a.jobs);
  const uses = new Map<string, number>();
  for (const { pay } of list) if (pay) uses.set(pay.currency, (uses.get(pay.currency) ?? 0) + 1);
  return list.sort((a, b) => {
    if (!a.pay || !b.pay) return (a.pay ? 0 : 1) - (b.pay ? 0 : 1) || b.jobs - a.jobs;
    if (a.pay.currency !== b.pay.currency)
      return (
        uses.get(b.pay.currency)! - uses.get(a.pay.currency)! ||
        (a.pay.currency < b.pay.currency ? -1 : 1)
      );
    return b.pay.median - a.pay.median;
  });
}

// Where a city is, beside its name: "CA, United States", "Germany", and nothing for Singapore.
function landOf(city: PlaceCity, country: (code: string) => string): string {
  const land = country(city.country);
  const area = /, ([A-Z]{2})$/.exec(city.where)?.[1];
  if (area && city.country === "US") return `${area}, ${land}`;
  return land === city.name ? "" : land;
}

function CityCard({
  city,
  first,
  href,
  onPick,
  onHover,
}: {
  city: PlaceCity;
  // The list's first city has its photo across the card.
  first: boolean;
  href: string;
  onPick: () => void;
  onHover: (on: boolean) => void;
}) {
  const words = useBoardWords();
  const { count, n } = words;
  const t = useBoardMap();
  const photo = city.photo;
  const shown = city.top.filter((c) => c.logo);
  return (
    <a
      className={cn(
        "grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3.5 rounded-2xl px-2 py-2.25 text-neutral-950 hover:bg-[#eaecf5]",
        first &&
          photo &&
          "m-first grid-cols-[minmax(0,1fr)_auto] gap-x-3.5 gap-y-2.75 px-2 pt-2 pb-3",
      )}
      href={href}
      onClick={(event) => {
        // A new tab gets the city's own page.
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        onPick();
      }}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onFocus={() => onHover(true)}
      onBlur={() => onHover(false)}
    >
      {photo ? (
        <span className="block size-16 overflow-hidden rounded-[14px] bg-[#e4e7f2] in-[.m-first]:col-[1/3] in-[.m-first]:h-37 in-[.m-first]:w-full in-[.m-first]:rounded-2xl max-[861px]:in-[.m-first]:h-42.5">
          <LateImage
            className="size-full object-cover"
            src={photoAt(photo, first ? "wideSoft" : "listSoft")}
            sharp={photoAt(photo, first ? "wide" : "list")}
            alt=""
          />
        </span>
      ) : (
        <span
          className="grid size-16 place-items-center rounded-[14px] bg-[#e8ebf6] object-cover text-pen-700 in-[.m-first]:col-[1/3] in-[.m-first]:h-37 in-[.m-first]:w-full in-[.m-first]:rounded-2xl max-[861px]:in-[.m-first]:h-42.5"
          aria-hidden
        >
          <Icon name="place" size={20} />
        </span>
      )}
      <span className="block min-w-0">
        <span className="block truncate text-[15.5px] leading-[1.35] in-[.m-first]:text-[17px]">
          <b className="font-semibold">{city.name}</b>{" "}
          <span className="ml-1 text-[13.5px] text-soft">{landOf(city, words.country)}</span>
        </span>
        <span className="block truncate text-[13.5px] leading-[1.45] text-neutral-600 tabular-nums">
          {fmt(t.at, {
            jobs: count(t.jobs, city.jobs),
            companies: count(t.companies, city.companies),
          })}
          {city.week ? `, ${fmt(t.new, { count: n(city.week) })}` : ""}
        </span>
        <span className="block truncate text-[13.5px] leading-[1.45] text-neutral-600 tabular-nums">
          {city.pay
            ? fmt(t.usually, {
                pay: moneyText({ ...city.pay, min: city.pay.median, max: city.pay.median }),
              })
            : city.roles.length
              ? fmt(t.mostly, { kinds: words.kindInText(city.roles[0]!) })
              : ""}
        </span>
      </span>
      {shown.length ? (
        <span className="flex" aria-hidden>
          {shown.map((c) => (
            <Logo
              key={c.name}
              company={c.name}
              src={c.logo}
              className="m-logo size-7 rounded-full shadow-[0_0_0_1px_var(--color-neutral-200),0_0_0_3px_var(--color-page)] [&_img]:size-full [&_img]:object-contain [.m-logo+&]:-ml-1.5"
            />
          ))}
        </span>
      ) : null}
    </a>
  );
}

function CountryRow({ place, onPick }: { place: PlaceCountry; onPick: () => void }) {
  const { count, n, country } = useBoardWords();
  const t = useBoardMap();
  return (
    <button
      type="button"
      className="m-country grid w-full cursor-pointer grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-0 rounded-xl px-2 py-2.5 text-left text-neutral-950 hover:bg-[#eaecf5]"
      onClick={onPick}
    >
      <Flag
        code={place.code}
        className="row-[1/3] size-11 rounded-full shadow-[0_0_0_1px_rgb(20_24_50/0.1)]"
      />
      <span className="block self-end truncate text-[15.5px] leading-[1.35] [&_span]:ml-1 [&_span]:text-[13.5px] [&_span]:text-soft">
        <b className="font-semibold">{country(place.code)}</b>
      </span>
      <b className="text-[15px] font-semibold tabular-nums">{n(place.jobs)}</b>
      <span className="block self-start truncate text-[13.5px] leading-[1.45] text-neutral-600 tabular-nums">
        {count(t.companies, place.companies)}
        {place.cities ? `, ${count(t.cities, place.cities)}` : ""}
      </span>
    </button>
  );
}

// A picked city's panel, and the filters' sheet: both only after a click.
const cityPeek = lazyComponent(() => import("./city-peek").then((m) => m.CityPeek));
const filterSide = lazyComponent(() => import("../search/filters").then((m) => m.FilterSide));

// What the page says of a city it only draws.
const UNTOLD = {
  slug: "",
  where: "",
  country: "",
  companies: 0,
  week: 0,
  remote: 0,
  pay: null,
  roles: [],
  top: [],
  photo: null,
};

export function MapPage({
  initial = null,
  others = [],
}: {
  // Where all the jobs are, with the list's first cities; and what the map draws of the others.
  initial?: PlacesResponse | null;
  others?: CityPoint[];
}) {
  // The globe's shapes, asked for while the page's own script still loads.
  preload(GLOBE_URL, { as: "fetch", crossOrigin: "anonymous" });
  const linkTo = useBoardHref();
  const words = useBoardWords();
  const { count, n: num, country: countryName } = words;
  const t = useBoardMap();
  // Null until the page's address is read, so a shared map opens as it was.
  const [query, setQuery] = useState<BoardQuery | null>(null);
  const [typed, setTyped] = useState("");
  const [find, setFind] = useKept("find", "");
  const [tab, setTab] = useKept<"cities" | "countries">("tab", "cities");
  const [sort, setSort] = useKept<Sort>("sort", "jobs");
  const [shownN, setShownN] = useState(CITIES_LISTED);
  const [open, setOpen] = useState<string | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const side = useRef<HTMLElement>(null);
  const router = useRouter();
  // The page comes with the details of the first cities; the rest are fetched once it is used.
  const [used, setUsed] = useState(false);
  // What was asked for before they came: a place's name, or a city tapped on the map.
  const waiting = useRef<{ value: string | PlaceCity; from: BoardQuery } | null>(null);
  const opening = useMemo(() => {
    const rest = others.map(([name, lat, lon, jobs], at) => ({
      ...UNTOLD,
      id: -1 - at,
      name,
      lat,
      lon,
      jobs,
    }));
    return initial && { ...initial, cities: [...initial.cities, ...rest] };
  }, [initial, others]);
  const { data, failed } = usePlaces(query, opening, used || open !== null);

  useEffect(() => whenUsed(() => setUsed(true)), []);

  useEffect(() => {
    const start = { ...queryFromAddress(window.location.search), where: "", page: 1 };
    /* eslint-disable react-hooks/set-state-in-effect -- the address is only known in the browser */
    setQuery(start);
    setTyped(start.q);
    setOpen(new URLSearchParams(window.location.search).get("city"));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const now = query ?? EMPTY_QUERY;
  const address = (next: BoardQuery, city: string | null) => {
    const url = new URL(window.location.href);
    url.search = mapParams(next);
    if (city) url.searchParams.set("city", city);
    window.history.replaceState(window.history.state, "", url);
  };
  const change = (patch: Partial<BoardQuery>) => {
    const next = { ...now, ...patch };
    setQuery(next);
    setShownN(CITIES_LISTED);
    address(next, open);
    return next;
  };
  // from: the search it is picked under, when that changed in the same moment.
  const pick = (slug: string | null, from = now) => {
    setOpen(slug);
    setHover(null);
    address(from, slug);
    // The list and the city take turns in one place: each starts at its top. On a phone that is the page's own scroll.
    const el = side.current;
    el?.scrollTo({ top: 0 });
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  };

  const cities = useMemo(() => data?.cities ?? [], [data]);
  const city = cities.find((each) => each.slug === open) ?? null;
  const country = now.country?.length === 1 ? now.country[0]! : null;
  const word = find.trim().toLowerCase();
  const list = useMemo(
    () =>
      sorted(
        word
          ? cities.filter((c) =>
              `${c.name}, ${countryName(c.country)} ${c.where}`.toLowerCase().includes(word),
            )
          : cities,
        sort,
      ),
    [cities, word, sort, countryName],
  );
  const countries = (data?.countries ?? []).filter(
    (c) => !word || countryName(c.code).toLowerCase().includes(word),
  );
  const chips = filterChips(now, words);
  const facets = data?.facets ?? null;
  const quick: { label: string; on: boolean; n?: number; patch: Partial<BoardQuery> }[] = [
    {
      label: t.newWeek,
      on: now.posted === "7d",
      n: facets?.posted["7d"],
      patch: { posted: now.posted === "7d" ? "any" : "7d" },
    },
    {
      label: words.workplace("remote"),
      on: now.workplace.includes("remote"),
      n: facets?.workplace.remote,
      patch: toggleRemote(now),
    },
    { label: words.t.filters.pay, on: now.pay, n: facets?.pay, patch: { pay: !now.pay } },
    {
      label: words.t.filters.startups,
      on: !!now.startup,
      n: facets?.startup,
      patch: { startup: !now.startup },
    },
  ];

  const showsCities = tab === "cities" || country !== null;
  const toCountry = (code: string, from = now) => {
    setFind("");
    setTab("cities");
    setOpen(null);
    const next = { ...from, country: [code] };
    setQuery(next);
    setShownN(CITIES_LISTED);
    address(next, null);
  };
  // A place from the search box: a country's cities, a city on the map, or the job list for anywhere else. Asked while
  // the page still has only what it came with, it waits for the rest.
  const toPlace = (value: string, from = now) => {
    const text = value.trim().toLowerCase();
    if (!text) return;
    if (data && data === opening && !failed) return void (waiting.current = { value, from });
    const land = (data?.countries ?? []).find((c) => countryName(c.code).toLowerCase() === text);
    if (land) return toCountry(land.code, from);
    const here =
      cities.find((c) => c.where.toLowerCase() === text) ??
      cities.find((c) => c.name.toLowerCase() === text) ??
      (list.length === 1 ? list[0] : undefined);
    if (here) {
      setFind("");
      return pick(here.slug, from);
    }
    if (list.length === 0) {
      const q = from.q.trim();
      router.push(linkTo(BOARD_PATHS.jobs, { ...(q ? { q } : {}), where: value.trim() }));
    }
  };

  // A city the page only draws (UNTOLD) can't be opened yet: the tap waits for the rest too.
  const toCity = (tapped: PlaceCity | undefined) => {
    if (tapped && !tapped.slug && data === opening && !failed)
      waiting.current = { value: tapped, from: now };
    else pick(tapped?.slug || null);
  };

  useEffect(() => {
    const asked = waiting.current;
    if (!asked || (data === opening && !failed)) return;
    waiting.current = null;
    const { value, from } = asked;
    if (typeof value === "string") return toPlace(value, from);
    const away = (c: PlaceCity) => Math.hypot(c.lat - value.lat, c.lon - value.lon);
    const [same] = cities
      .filter((c) => c.name === value.name && c.slug)
      .sort((a, b) => away(a) - away(b));
    if (same) pick(same.slug, from);
  });

  return (
    <div className="board">
      <SiteNav active="map" />
      <main
        id="main"
        className={
          'grid h-[calc(100dvh_-_var(--navH))] min-h-140 border-t border-rule [--edge:max(40px,calc((100vw_-_1360px)/2_+_40px))] [grid-template:auto_minmax(0,1fr)/calc(var(--edge)_+_392px)_minmax(0,1fr)] max-wide:grid-cols-[calc(var(--edge)_+_340px)_minmax(0,1fr)] max-wide:[--edge:24px] max-[861px]:block max-[861px]:h-auto max-[861px]:min-h-0! max-[861px]:border-t-0 max-[861px]:[--edge:16px] max-sm:[&_button:not(h3_>_button)]:min-h-11 max-sm:[&_input:not([type="radio"],[type="checkbox"])]:min-h-11 max-sm:[&_nav]:items-center max-sm:[&_nav_a]:inline-flex max-sm:[&_nav_a]:min-h-11 max-sm:[&_nav_a]:items-center max-sm:[&_section>a]:inline-flex max-sm:[&_section>a]:min-h-11 max-sm:[&_section>a]:items-center max-sm:[&_select]:min-h-11'
        }
      >
        <div className="pt-7 pr-6 pl-(--edge) [grid-area:1/1] max-[861px]:px-4 max-[861px]:pt-4.5 max-[861px]:pb-3.5">
          <div className="flex items-center justify-between gap-4 [&_h1]:m-0 [&_h1]:font-title [&_h1]:text-[38px] [&_h1]:leading-[1.1] [&_h1]:font-normal [&_h1]:tracking-[-0.02em] max-[861px]:[&_h1]:text-[34px] [&_p]:mx-0 [&_p]:mt-1 [&_p]:mb-0 [&_p]:min-h-5.75 [&_p]:text-[15px] [&_p]:leading-[1.5] [&_p]:text-neutral-600 [&_p_b]:font-semibold [&_p_b]:text-neutral-950 [&_p_b]:tabular-nums">
            <div>
              <h1>{t.h1}</h1>
              <p aria-live="polite">
                {data
                  ? words.countRich(
                      now.q.trim() ? t.openFor : t.open,
                      data.total,
                      {},
                      {
                        title: now.q.trim(),
                        cities: count(t.cities, data.inCities),
                      },
                    )
                  : " "}
              </p>
            </div>
            <Drawing
              name="map-small"
              width={192}
              height={154}
              className="h-auto w-24 flex-none max-wide:w-20"
            />
          </div>
          <form
            role="search"
            className="relative z-5 mt-4 rounded-[22px] bg-white shadow-[0_0_0_1px_#d9d9d9] [&_label]:h-11.5 [&_label]:pr-3.5 [&>div+div]:border-t [&>div+div]:border-rule [&>div+div_label]:pr-14"
            onSubmit={(event) => {
              event.preventDefault();
              toPlace(find, typed.trim() === now.q.trim() ? now : change({ q: typed }));
            }}
          >
            <SuggestBox
              field="what"
              id="map-q"
              label={t.job}
              placeholder={t.jobHint}
              value={typed}
              kinds={ROLES}
              onType={setTyped}
              onPick={(q) => {
                setTyped(q);
                change({ q });
              }}
            />
            <SuggestBox
              field="where"
              id="map-where"
              label={t.place}
              placeholder={t.place}
              value={find}
              kinds={PLACES}
              onType={(value) => {
                setFind(value);
                setShownN(CITIES_LISTED);
              }}
              onPick={(value) => toPlace(value)}
            />
            <button
              type="submit"
              className="absolute right-1.25 bottom-1.25 grid size-9 cursor-pointer place-items-center rounded-full bg-neutral-950 text-white hover:bg-neutral-800 max-[861px]:right-0.5 max-[861px]:bottom-0.5 max-[861px]:size-10.5 max-[861px]:min-h-0!"
              aria-label={words.t.search.submit}
            >
              <Icon name="search" size={18} />
            </button>
          </form>
        </div>

        <div className="relative min-w-0 overflow-hidden border-l border-rule bg-[#e9effb] [grid-area:1/2/3/3] max-[861px]:h-[min(58dvh,460px)] max-[861px]:border-0 [&_.city-tip]:pointer-events-none [&_.city-tip_.maplibregl-popup-content]:overflow-hidden [&_.city-tip_.maplibregl-popup-content]:rounded-2xl! [&_.city-tip_.maplibregl-popup-content]:p-0! [&_.city-tip_.maplibregl-popup-content]:font-board [&_.city-tip_.maplibregl-popup-content]:shadow-pop! [&_.city-tip_.maplibregl-popup-tip]:hidden! [&_.maplibregl-ctrl-attrib]:mr-14! [&_.maplibregl-ctrl-attrib]:text-[11px]!">
          <GlobeMap
            cities={cities}
            picked={city}
            hover={hover}
            country={country}
            label={t.label}
            onPick={(id) => toCity(cities.find((c) => c.id === id))}
          />
          <div
            className="pointer-events-none absolute inset-x-4 top-4 z-2 flex flex-wrap gap-2 max-[861px]:pointer-events-auto max-[861px]:inset-x-0 max-[861px]:[scrollbar-width:none] max-[861px]:flex-nowrap max-[861px]:overflow-x-auto max-[861px]:px-3 max-[861px]:py-0.5"
            role="group"
            aria-label={t.filters}
          >
            <button
              type="button"
              className="pointer-events-auto inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-[14px] font-medium whitespace-nowrap text-neutral-950 shadow-[0_0_0_1px_rgb(10_20_45/0.1),0_1px_4px_rgb(10_20_45/0.08)]! hover:shadow-[0_0_0_1px_rgb(10_20_45/0.32),0_1px_4px_rgb(10_20_45/0.08)]! aria-pressed:bg-neutral-950 aria-pressed:text-white max-[861px]:h-11 max-[861px]:flex-none"
              aria-haspopup="dialog"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(true)}
            >
              <Icon name="filters" size={16} />
              {words.t.filters.title}
              {chips.length ? <span className={BADGE}>{chips.length}</span> : null}
            </button>
            {quick.map(({ label, on, n, patch }) => (
              <button
                className="pointer-events-auto inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-[14px] font-medium whitespace-nowrap text-neutral-950 shadow-[0_0_0_1px_rgb(10_20_45/0.1),0_1px_4px_rgb(10_20_45/0.08)]! hover:shadow-[0_0_0_1px_rgb(10_20_45/0.32),0_1px_4px_rgb(10_20_45/0.08)]! aria-pressed:bg-neutral-950 aria-pressed:text-white max-[861px]:h-11 max-[861px]:flex-none"
                key={label}
                type="button"
                aria-pressed={on}
                onClick={() => change(patch)}
              >
                {label}{" "}
                {n === undefined ? null : (
                  <small
                    className={
                      'text-[13px] font-normal text-neutral-600 tabular-nums in-[button[aria-pressed="true"]]:text-[#cfcfcf]'
                    }
                  >
                    {num(n)}
                  </small>
                )}
              </button>
            ))}
          </div>
        </div>

        <aside
          ref={side}
          className="[scrollbar-width:thin] [scrollbar-color:#d4d4d4_transparent] overflow-y-auto overscroll-contain pr-4 pb-8 pl-[calc(var(--edge)_-_8px)] [grid-area:2/1] max-[861px]:scroll-mt-(--navH) max-[861px]:overflow-visible max-[861px]:px-2 max-[861px]:pt-0 max-[861px]:pb-16"
          aria-label={city ? city.name : t.places}
        >
          {city ? (
            <>
              <div className="sticky top-0 z-2 flex min-h-14.5 items-center justify-between gap-3 bg-page px-2 pt-2.5 pb-2 max-[861px]:top-(--navH)">
                <button
                  type="button"
                  className="-ml-1.5 inline-flex h-8.5 cursor-pointer items-center gap-1.75 rounded-full pr-3.25 pl-2.25 text-[14.5px] font-medium text-neutral-950 hover:bg-[#eaecf5]"
                  onClick={() => pick(null)}
                >
                  <Icon name="back" size={16} />
                  {t.allCities}
                </button>
              </div>
              <Lazy
                key={city.id}
                loader={cityPeek}
                wanted
                props={{
                  city,
                  cities,
                  query: now,
                  onPick: (id) => pick(cities.find((c) => c.id === id)?.slug || null),
                }}
              />
            </>
          ) : (
            <>
              <div className="sticky top-0 z-2 flex min-h-14.5 items-center justify-between gap-3 bg-page px-2 pt-2.5 pb-2 max-[861px]:top-(--navH)">
                {country ? (
                  <button
                    type="button"
                    className={CHIP}
                    aria-label={fmt(t.remove, { filter: countryName(country) })}
                    onClick={() => change({ country: [] })}
                  >
                    <Flag
                      code={country}
                      className="row-[1/3] size-4.5 flex-none rounded-full shadow-[0_0_0_1px_rgb(20_24_50/0.1)]"
                    />
                    {countryName(country)}
                    <CloseIcon />
                  </button>
                ) : (
                  <div className="flex gap-1" role="group" aria-label={t.list}>
                    {(["cities", "countries"] as const).map((each) => (
                      <button
                        key={each}
                        className="h-8.5 cursor-pointer rounded-full px-3.25 text-[14.5px] font-medium text-neutral-600 hover:bg-[#eaecf5] hover:text-neutral-950 aria-pressed:bg-[#e4e7f2] aria-pressed:text-neutral-950"
                        type="button"
                        aria-pressed={tab === each}
                        onClick={() => setTab(each)}
                      >
                        {each === "cities" ? t.citiesTab : t.countriesTab}
                      </button>
                    ))}
                  </div>
                )}
                {showsCities ? (
                  <label>
                    <span className="sr-only">{t.sort}</span>
                    <select
                      className={
                        "[field-sizing:content] h-8.5 max-w-45 cursor-pointer appearance-none rounded-full bg-caret bg-[position:right_6px_center] bg-no-repeat pr-6 pl-2 text-[14px] text-neutral-600 hover:text-neutral-950"
                      }
                      value={sort}
                      onChange={(event) => setSort(event.target.value as Sort)}
                    >
                      {SORTS.map(([value, label]) => (
                        <option key={value} value={value}>
                          {t[label]}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
              {showsCities ? (
                <ul>
                  {list.slice(0, shownN).map((c, i) => (
                    <li key={c.id}>
                      <CityCard
                        city={c}
                        first={i === 0}
                        href={linkTo(
                          `${BOARD_PATHS.map}/${c.slug}`,
                          now.q.trim() ? { q: now.q.trim() } : {},
                        )}
                        onPick={() => pick(c.slug)}
                        onHover={(on) => setHover(on ? c.id : null)}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <ul>
                  {countries.map((c) => (
                    <li key={c.code}>
                      <CountryRow place={c} onPick={() => toCountry(c.code)} />
                    </li>
                  ))}
                </ul>
              )}
              {showsCities && list.length > shownN ? (
                <button
                  type="button"
                  className={btn("light", "lg", "mx-2 mt-3.5")}
                  onClick={() => setShownN(shownN + CITIES_LISTED)}
                >
                  {t.more}
                </button>
              ) : null}
              {!data && !failed ? (
                <div className="grid gap-3.5 px-2 py-3" aria-hidden>
                  {Array.from({ length: 7 }, (_, i) => (
                    <i className="h-16 rounded-[14px] bg-[#e8ebf4]" key={i} />
                  ))}
                </div>
              ) : null}
              {failed && !data ? (
                <p className="grid justify-items-start gap-3 px-2 py-4.5 text-[15px] text-neutral-600 [&_p]:m-0">
                  {t.failed}
                </p>
              ) : null}
              {data && (showsCities ? list : countries).length === 0 ? (
                <div className="grid justify-items-start gap-3 px-2 py-4.5 text-[15px] text-neutral-600">
                  <p>{word ? t.noPlace : t.noJob}</p>
                  <button
                    type="button"
                    className={btn("light", "sm")}
                    onClick={() => {
                      setFind("");
                      setTyped("");
                      change({ ...CLEAR_FILTERS, q: "" });
                    }}
                  >
                    {t.every}
                  </button>
                </div>
              ) : null}
              {data && list.length ? (
                <p className="mx-2 mt-5.5 text-[12.5px] text-soft">{t.credit}</p>
              ) : null}
            </>
          )}
        </aside>
      </main>

      <FilterSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        onClear={chips.length ? () => change(CLEAR_FILTERS) : null}
        show={data ? count(t.show, data.total) : t.showAny}
      >
        <Lazy
          loader={filterSide}
          wanted={filtersOpen}
          props={{ inSheet: true, query: now, facets, onChange: change }}
        />
      </FilterSheet>
    </div>
  );
}
