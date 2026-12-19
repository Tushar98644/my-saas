"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { preconnect, preload } from "react-dom";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { queryFromAddress } from "./address";
import s from "./board.module.css";
import { CityPeek } from "./city-peek";
import { Drawing } from "./drawing";
import { CLEAR_FILTERS, FilterSide, filterChips } from "./filters";
import f from "./fixes.module.css";
import { moneyText } from "./format";
import { Icon } from "./icons";
import { Logo } from "./logo";
import m from "./map.module.css";
import { FLAGS_URL, TILES_ORIGIN, WORLD_URL } from "./map-files";
import { SuggestBox } from "./search-bar";
import { CloseIcon, Sheet } from "./sheet";
import { BOARD_PATHS, SiteNav, useBoardHref } from "./site-nav";
import { EMPTY_QUERY, type BoardQuery, type PlaceCity, type PlaceCountry } from "./types";
import { mapParams, usePlaces } from "./use-places";
import { useBoardMap, useBoardWords } from "./words";

// MapLibre needs the browser; the page around it renders first.
const CityMap = dynamic(() => import("./city-map").then((x) => x.CityMap), { ssr: false });

const ROLES = ["role"] as const;
const PLACES = ["city", "country"] as const;
const PAGE = 40;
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
export function landOf(city: PlaceCity, country: (code: string) => string): string {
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
      className={cn(m.row, first && photo && m.first)}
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
        // eslint-disable-next-line @next/next/no-img-element -- loaded from Wikimedia Commons at the right size
        <img
          className={m.photo}
          src={first ? photo.large : photo.small}
          alt=""
          loading={first ? "eager" : "lazy"}
          decoding="async"
        />
      ) : (
        <span className={cn(m.photo, m.noPhoto)} aria-hidden>
          <Icon name="place" size={20} />
        </span>
      )}
      <span className={m.what}>
        <span className={m.name}>
          <b>{city.name}</b> <span>{landOf(city, words.country)}</span>
        </span>
        <span className={m.line}>
          {fmt(t.at, {
            jobs: count(t.jobs, city.jobs),
            companies: count(t.companies, city.companies),
          })}
          {city.week ? `, ${fmt(t.new, { count: n(city.week) })}` : ""}
        </span>
        <span className={m.line}>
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
        <span className={m.logos} aria-hidden>
          {shown.map((c) => (
            <Logo key={c.name} company={c.name} src={c.logo} className={m.logo} />
          ))}
        </span>
      ) : null}
    </a>
  );
}

function Flag({ code, className }: { code: string; className?: string }) {
  return (
    <svg className={cn(m.flag, className)} viewBox="0 0 512 512" aria-hidden>
      <use href={`${FLAGS_URL}#${code.toLowerCase()}`} />
    </svg>
  );
}

function CountryRow({ place, onPick }: { place: PlaceCountry; onPick: () => void }) {
  const { count, n, country } = useBoardWords();
  const t = useBoardMap();
  return (
    <button type="button" className={m.country} onClick={onPick}>
      <Flag code={place.code} />
      <span className={m.name}>
        <b>{country(place.code)}</b>
      </span>
      <b className={m.n}>{n(place.jobs)}</b>
      <span className={m.line}>
        {count(t.companies, place.companies)}
        {place.cities ? `, ${count(t.cities, place.cities)}` : ""}
      </span>
    </button>
  );
}

export function MapPage({ fixture = false }: { fixture?: boolean }) {
  // The map's first needs, asked for while the page's own script still loads.
  preconnect(TILES_ORIGIN, { crossOrigin: "anonymous" });
  preload(WORLD_URL, { as: "fetch", crossOrigin: "anonymous" });
  const linkTo = useBoardHref();
  const words = useBoardWords();
  const { count, n: num, country: countryName } = words;
  const t = useBoardMap();
  // Null until the page's address is read, so a shared map opens as it was.
  const [query, setQuery] = useState<BoardQuery | null>(null);
  const [typed, setTyped] = useState("");
  const [find, setFind] = useState("");
  const [tab, setTab] = useState<"cities" | "countries">("cities");
  const [sort, setSort] = useState<Sort>("jobs");
  const [shownN, setShownN] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const side = useRef<HTMLElement>(null);
  const router = useRouter();
  const { data, failed } = usePlaces(query);

  useEffect(() => {
    const start = { ...queryFromAddress(window.location.search), where: "", page: 1 };
    /* eslint-disable react-hooks/set-state-in-effect -- the address is only known in the browser */
    setQuery(start);
    setTyped(start.q);
    setOpen(new URLSearchParams(window.location.search).get("city"));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const now = query ?? EMPTY_QUERY;
  const address = useCallback(
    (next: BoardQuery, city: string | null) => {
      const url = new URL(window.location.href);
      url.search = mapParams(next);
      if (city) url.searchParams.set("city", city);
      if (fixture) url.searchParams.set("fixture", "1");
      window.history.replaceState(window.history.state, "", url);
    },
    [fixture],
  );
  const change = (patch: Partial<BoardQuery>) => {
    const next = { ...now, ...patch };
    setQuery(next);
    setShownN(PAGE);
    address(next, open);
  };
  const pick = (slug: string | null) => {
    setOpen(slug);
    setHover(null);
    address(now, slug);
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
  const remote = now.workplace.includes("remote");
  const quick: { label: string; on: boolean; n?: number; patch: Partial<BoardQuery> }[] = [
    {
      label: t.newWeek,
      on: now.posted === "7d",
      n: facets?.posted["7d"],
      patch: { posted: now.posted === "7d" ? "any" : "7d" },
    },
    {
      label: words.workplace("remote"),
      on: remote,
      n: facets?.workplace.remote,
      patch: {
        workplace: remote
          ? now.workplace.filter((each) => each !== "remote")
          : [...now.workplace, "remote"],
      },
    },
    { label: words.t.filters.pay, on: now.pay, n: facets?.pay, patch: { pay: !now.pay } },
    {
      label: words.t.filters.startups,
      on: !!now.startup,
      n: facets?.startup,
      patch: { startup: !now.startup },
    },
  ];

  const toCountry = (code: string) => {
    setFind("");
    setTab("cities");
    setOpen(null);
    const next = { ...now, country: [code] };
    setQuery(next);
    setShownN(PAGE);
    address(next, null);
  };
  // A place from the search box: a country's cities, a city on the map, or the job list for anywhere else.
  const toPlace = (value: string) => {
    const text = value.trim().toLowerCase();
    if (!text) return;
    const land = (data?.countries ?? []).find((c) => countryName(c.code).toLowerCase() === text);
    if (land) return toCountry(land.code);
    const here =
      cities.find((c) => c.where.toLowerCase() === text) ??
      cities.find((c) => c.name.toLowerCase() === text) ??
      (list.length === 1 ? list[0] : undefined);
    if (here) {
      setFind("");
      return pick(here.slug);
    }
    if (list.length === 0) router.push(linkTo(BOARD_PATHS.jobs, fixture, { where: value.trim() }));
  };

  return (
    <div className={s.root}>
      <SiteNav active="map" fixture={fixture} />
      <main id="main" className={cn(m.page, f.touch)}>
        <div className={m.head}>
          <div className={m.title}>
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
            <Drawing name="map" width={920} height={737} className={m.drawing} />
          </div>
          <form
            role="search"
            className={m.search}
            onSubmit={(event) => {
              event.preventDefault();
              if (typed.trim() !== now.q.trim()) change({ q: typed });
              toPlace(find);
            }}
          >
            <SuggestBox
              field="what"
              id="map-q"
              label={t.job}
              placeholder={t.jobHint}
              value={typed}
              fixture={fixture}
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
              fixture={fixture}
              kinds={PLACES}
              onType={(value) => {
                setFind(value);
                setShownN(PAGE);
              }}
              onPick={toPlace}
            />
            <button type="submit" className={m.go} aria-label={words.t.search.submit}>
              <Icon name="search" size={18} />
            </button>
          </form>
        </div>

        <div className={m.map}>
          <CityMap
            cities={cities}
            picked={city}
            hover={hover}
            country={country}
            label={t.label}
            onPick={(id) => pick(cities.find((c) => c.id === id)?.slug ?? null)}
          />
          <div className={m.tools} role="group" aria-label={t.filters}>
            <button
              type="button"
              className={m.filters}
              aria-haspopup="dialog"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(true)}
            >
              <Icon name="filters" size={16} />
              {words.t.filters.title}
              {chips.length ? <span className={s.onN}>{chips.length}</span> : null}
            </button>
            {quick.map(({ label, on, n, patch }) => (
              <button key={label} type="button" aria-pressed={on} onClick={() => change(patch)}>
                {label} {n === undefined ? null : <small>{num(n)}</small>}
              </button>
            ))}
          </div>
        </div>

        <aside ref={side} className={m.side} aria-label={city ? city.name : t.places}>
          {city ? (
            <>
              <div className={m.bar}>
                <button type="button" className={m.back} onClick={() => pick(null)}>
                  <Icon name="back" size={16} />
                  {t.allCities}
                </button>
              </div>
              <CityPeek
                key={city.id}
                city={city}
                cities={cities}
                query={now}
                fixture={fixture}
                onPick={(id) => pick(cities.find((c) => c.id === id)?.slug ?? null)}
              />
            </>
          ) : (
            <>
              <div className={m.bar}>
                {country ? (
                  <button
                    type="button"
                    className={s.chip}
                    aria-label={fmt(t.remove, { filter: countryName(country) })}
                    onClick={() => change({ country: [] })}
                  >
                    <Flag code={country} className={m.flagSmall} />
                    {countryName(country)}
                    <CloseIcon />
                  </button>
                ) : (
                  <div className={m.tabs} role="group" aria-label={t.list}>
                    <button
                      type="button"
                      aria-pressed={tab === "cities"}
                      onClick={() => setTab("cities")}
                    >
                      {t.citiesTab}
                    </button>
                    <button
                      type="button"
                      aria-pressed={tab === "countries"}
                      onClick={() => setTab("countries")}
                    >
                      {t.countriesTab}
                    </button>
                  </div>
                )}
                {tab === "cities" || country ? (
                  <label className={m.sort}>
                    <span className="sr-only">{t.sort}</span>
                    <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
                      {SORTS.map(([value, label]) => (
                        <option key={value} value={value}>
                          {t[label]}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
              {tab === "cities" || country ? (
                <ul className={m.list}>
                  {list.slice(0, shownN).map((c, i) => (
                    <li key={c.id}>
                      <CityCard
                        city={c}
                        first={i === 0}
                        href={linkTo(
                          `${BOARD_PATHS.map}/${c.slug}`,
                          fixture,
                          now.q.trim() ? { q: now.q.trim() } : {},
                        )}
                        onPick={() => pick(c.slug)}
                        onHover={(on) => setHover(on ? c.id : null)}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className={m.list}>
                  {countries.map((c) => (
                    <li key={c.code}>
                      <CountryRow place={c} onPick={() => toCountry(c.code)} />
                    </li>
                  ))}
                </ul>
              )}
              {(tab === "cities" || country) && list.length > shownN ? (
                <button
                  type="button"
                  className={cn(s.btn, s.line, s.big, m.showMore)}
                  onClick={() => setShownN(shownN + PAGE)}
                >
                  {t.more}
                </button>
              ) : null}
              {!data && !failed ? (
                <div className={m.wait} aria-hidden>
                  {Array.from({ length: 7 }, (_, i) => (
                    <i key={i} />
                  ))}
                </div>
              ) : null}
              {failed && !data ? <p className={m.note}>{t.failed}</p> : null}
              {data && (tab === "countries" && !country ? countries : list).length === 0 ? (
                <div className={m.note}>
                  <p>{word ? t.noPlace : t.noJob}</p>
                  <button
                    type="button"
                    className={cn(s.btn, s.line)}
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
              {data && list.length ? <p className={m.credit}>{t.credit}</p> : null}
            </>
          )}
        </aside>
      </main>

      <Sheet open={filtersOpen} onClose={() => setFiltersOpen(false)} label={words.t.filters.title}>
        <div className={s.sheetIn}>
          <div className={s.sheetH}>
            <h2>{words.t.filters.title}</h2>
            {chips.length ? (
              <button type="button" className={s.clear} onClick={() => change(CLEAR_FILTERS)}>
                {words.t.clearAll}
              </button>
            ) : null}
            <button
              type="button"
              className={s.x}
              onClick={() => setFiltersOpen(false)}
              aria-label={words.t.filters.close}
            >
              <CloseIcon />
            </button>
          </div>
          <div className={s.sheetBody}>
            <FilterSide inSheet query={now} facets={facets} onChange={change} />
          </div>
          <div className={s.sheetFoot}>
            <button
              type="button"
              className={cn(s.btn, s.fern, s.big, s.wide)}
              onClick={() => setFiltersOpen(false)}
            >
              {data ? count(t.show, data.total) : t.showAny}
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
