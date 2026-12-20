import {
  COUNTRY_CODES,
  countryName,
  findPlaces,
  isCountryCode,
  placeContains,
  type PlaceGroup,
} from "@/lib/eligibility/places";
import { logoIndex } from "@/lib/company-facts/logos";
import { citiesNamed, cityById, cityKey, distanceKm, type City } from "@/lib/geo/cities";
import { areaNamed, cityNameOf, namesOfCity } from "@/lib/geo/geocode";
import {
  employmentTypeOf,
  familyCode,
  FLAG,
  packOccupation,
  toMinutes,
} from "@/lib/job-feed/codes";
import { readTitle } from "@/lib/job-feed/occupations";
import { queryWords } from "@/lib/job-feed/records";
import { isRegionName } from "@/lib/job-feed/job-city";
import { FACTS_SHIFT, FRESH_FOR_MS, HOT_HYBRID } from "@/lib/job-feed/packs";
import { currencyOfCode, currencyPart } from "@/lib/job-feed/pay";
import { companySlug } from "@/lib/job-feed/public-pages";
import { HIDDEN_SOURCE } from "@/lib/job-feed/public-search";
import {
  EMPLOYMENT_TYPES,
  SENIORITIES,
  type EmploymentType,
  type Seniority,
} from "@/lib/job-feed/types";
import { companyKey, sponsorRegions } from "@/lib/job-feed/visa";
import { REGIONS, regionOfCountry, regionsOfToken, type Region } from "@/lib/job-files/regions";
import { DAY_MS } from "@/lib/time";
import type { BoardData } from "./data";
import { cityLabel } from "./display";
import { kindOf } from "./kind-of";
import { kindCode, WORK_KINDS, type WorkKind } from "./kinds";
import { byPay, currencyCounts, median, oddPay, PAY_MIN_N, sortedYearly } from "./pay";
import {
  BOARD_PAGE_SIZE,
  WORKPLACES,
  type BoardQuery,
  type JobFilters,
  type Posted,
  type Workplace,
} from "./query";

// Filtering and facet counts over the scan arrays: one pass over the shown jobs, newest first. Each facet's counts
// apply every other active filter but not its own; q, where and company narrow everything.

// The oldest job shown, in minutes. Its 90 days count back from when the data was made, not from the visit, so every
// answer from one run counts the same jobs, whenever it was worked out.
export const oldestShown = (data: Pick<BoardData, "updatedAt">) =>
  toMinutes(data.updatedAt - FRESH_FOR_MS);

// ---- Per run: what each scan row says, worked out once.

export type Prepared = {
  data: BoardData;
  // Rows any public page may show (openings, not general applications, never Himalayas'), newest first. Freshness
  // (oldestShown) is checked per request.
  order: Int32Array;
  shown: Uint8Array;
  // Region bits (REGIONS index), workplace (0 none, then WORKPLACES index + 1), level code, visa sponsor (0/1).
  region: Uint16Array;
  workplace: Uint8Array;
  level: Uint8Array;
  visa: Uint8Array;
  // Its board is a startup's (0/1), and its job type (EMPLOYMENT_TYPES index + 1, 0 for none).
  startup: Uint8Array;
  type: Uint8Array;
  // Its kind of work (kinds.ts kindCode), 0 for none.
  kind: Uint8Array;
  // The job's country (COUNTRY_CODES index) from its places, else its city's; and its city's alone; -1 for none.
  country: Int16Array;
  cityCountry: Int16Array;
  placeTokens: string[][];
  names: string[];
  // Each row's company (index into companyList, by companyKey), -1 for none.
  companyOf: Int32Array;
  companyList: { key: string; name: string }[];
  // Each companyList entry's slug (companySlug: what BoardJob.companySlug says), as an index into slugs; -1 for a
  // name with no slug. Names that differ only in ways the slug drops share one.
  slugOf: Int32Array;
  slugs: string[];
  slugAt: Map<string, number>;
  companies: number;
  countries: number;
  // Rows whose pay no median counts and "Best pay" puts last (pay.ts oddPay): on-target earnings and outliers.
  payOdd: Uint8Array;
  // The scan numbers repeats (format.ts rep): searchBoard lists each group once; else board.ts groups each page.
  hasRep: boolean;
};

const ALL_REGIONS = (1 << REGIONS.length) - 1;
const COUNTRY_INDEX = new Map(COUNTRY_CODES.map((code, i) => [code, i]));
const REMOTE = FLAG.remote | FLAG.openingRemote;
const HIDE = FLAG.evergreen | FLAG.copy;
const regionBit = (region: Region) => 1 << REGIONS.indexOf(region);

function tokenRegions(token: string): number {
  if (token === "*") return ALL_REGIONS;
  let bits = 0;
  for (const region of regionsOfToken(token) ?? []) bits |= regionBit(region);
  return bits;
}

// An employer's one country: at least this many of its jobs name a country, and this share of them the same one.
const HOME_MIN_JOBS = 20;
const HOME_SHARE = 0.97;

export function prepareBoard(data: BoardData, now: number): Prepared {
  const { scan } = data;
  const n = scan.n;
  const placeTokens = scan.dicts.places.map((places) => places.split(" ").filter(Boolean));
  const placeRegions = placeTokens.map((tokens) =>
    tokens.reduce((bits, token) => bits | tokenRegions(token), 0),
  );
  const placeCountries = placeTokens.map((tokens) =>
    tokens.filter((token) => isCountryCode(token)).map((code) => COUNTRY_INDEX.get(code)!),
  );
  const cityCountries = new Map<number, number>();
  const countryOfCity = (city: number) => {
    let at = cityCountries.get(city);
    if (at === undefined) {
      const found = cityById(city);
      // A "city" that is only a region's name ("Asia") is no city.
      const code = found && !isRegionName(found.name) ? found.country : null;
      at = code ? (COUNTRY_INDEX.get(code) ?? -1) : -1;
      cityCountries.set(city, at);
    }
    return at;
  };
  const named = new Map<string, number>();
  // A job in several countries: its city's, else its pay's currency's, else the one its place names first; none when
  // its place names none of them (a "Remote" post whose text lists offices).
  const countryAmong = (row: number, list: readonly number[], cityAt: number): number => {
    if (cityAt >= 0 && list.includes(cityAt)) return cityAt;
    const currency = currencyOfCode(scan.payCode[row]!);
    const payCountry = currency ? COUNTRY_INDEX.get(currency.slice(0, 2)) : undefined;
    if (payCountry !== undefined && list.includes(payCountry)) return payCountry;
    const location = scan.dicts.location[scan.location[row]!] ?? "";
    const key = `${scan.places[row]}|${location}`;
    let at = named.get(key);
    if (at === undefined) {
      const first = findPlaces(location).find(
        (spot) =>
          spot.place.kind === "country" && list.includes(COUNTRY_INDEX.get(spot.place.code)!),
      );
      at = first?.place.kind === "country" ? COUNTRY_INDEX.get(first.place.code)! : -1;
      named.set(key, at);
    }
    return at;
  };
  const visaOfName = new Map<string, number>();
  const visaOf = (name: string) => {
    let value = visaOfName.get(name);
    if (value === undefined) {
      const facts = data.visa.get(companyKey(name)) ?? null;
      value = sponsorRegions(facts, now).length > 0 ? 1 : 0;
      visaOfName.set(name, value);
    }
    return value;
  };
  const boardNames = new Map<number, string>();
  const shownBoard = new Map<number, boolean>();
  const startupBoard = new Map<number, number>();

  const shownRow = new Uint8Array(n);
  const region = new Uint16Array(n);
  const workplace = new Uint8Array(n);
  const level = new Uint8Array(n);
  const visa = new Uint8Array(n);
  const startup = new Uint8Array(n);
  const type = new Uint8Array(n);
  const work = new Uint8Array(n);
  const workOf = new Map<number, number>();
  const country = new Int16Array(n);
  const cityCountry = new Int16Array(n);
  const names: string[] = new Array<string>(n);
  // Newest first, then by row (id order): posted (minutes, under 2^26) and the row in one sortable number.
  const keys = new Float64Array(n);
  let shownRows = 0;
  const ROW_BITS = 2 ** 22;
  const companies = new Set<string>();
  const companyOf = new Int32Array(n).fill(-1);
  const companyList: { key: string; name: string }[] = [];
  const companyAt = new Map<string, number>();
  const keyOfName = new Map<string, string>();
  const countries = new Set<number>();
  const fresh = oldestShown(data);
  // Per board: its jobs by country, and those whose place names none ("Main Campus"), remote ones aside.
  const boardCountries = new Map<number, Map<number, number>>();
  const unplaced: number[] = [];
  for (let i = 0; i < n; i++) {
    const facts = scan.facts[i]!;
    const board = scan.board[i]!;
    let shown = shownBoard.get(board);
    if (shown === undefined) {
      const source = data.boardSource(board);
      shown = source !== undefined && source !== HIDDEN_SOURCE;
      shownBoard.set(board, shown);
      boardNames.set(board, data.boardCompany(board));
      startupBoard.set(board, data.boardStartup(board) ? 1 : 0);
    }
    if (!shown || (facts & HIDE) !== 0) continue;
    shownRow[i] = 1;
    const places = scan.places[i]!;
    const city = scan.city[i]!;
    cityCountry[i] = city > 0 ? countryOfCity(city) : -1;
    const among = placeCountries[places]!;
    country[i] =
      among.length === 0
        ? cityCountry[i]!
        : among.length === 1
          ? among[0]!
          : countryAmong(i, among, cityCountry[i]!);
    let bits = placeRegions[places]!;
    if (bits === 0 && cityCountry[i]! >= 0)
      bits = regionBit(regionOfCountry(COUNTRY_CODES[cityCountry[i]!]!));
    region[i] = bits;
    if (country[i]! >= 0) {
      const seen = boardCountries.get(board) ?? new Map<number, number>();
      boardCountries.set(board, seen.set(country[i]!, (seen.get(country[i]!) ?? 0) + 1));
    } else if (among.length === 0 && bits === 0 && (facts & REMOTE) === 0) unplaced.push(i);
    workplace[i] =
      (facts & REMOTE) !== 0
        ? 1
        : (facts & HOT_HYBRID) !== 0
          ? 2
          : placeTokens[places]!.length > 0 || city > 0 || scan.dicts.location[scan.location[i]!]
            ? 3
            : 0;
    level[i] = (facts >> FACTS_SHIFT.level) & 7;
    startup[i] = startupBoard.get(board)!;
    const kind = employmentTypeOf(facts);
    type[i] = kind ? EMPLOYMENT_TYPES.indexOf(kind) + 1 : 0;
    // Few pairs of occupation and family, so each is worked out once (families are under 32).
    const family = (facts >> FACTS_SHIFT.family) & 31;
    const pair = scan.occ[i]! * 32 + family;
    let workKind = workOf.get(pair);
    if (workKind === undefined) workOf.set(pair, (workKind = kindOf(scan.occ[i]!, family)));
    work[i] = workKind;
    const name = scan.dicts.company[scan.company[i]!] || boardNames.get(board)!;
    names[i] = name;
    if (name) {
      let key = keyOfName.get(name);
      if (key === undefined) keyOfName.set(name, (key = companyKey(name)));
      let at = companyAt.get(key);
      if (at === undefined && key) {
        at = companyList.push({ key, name }) - 1;
        companyAt.set(key, at);
      }
      companyOf[i] = at ?? -1;
    }
    visa[i] = name ? visaOf(name) : 0;
    keys[shownRows++] = (2 ** 26 - scan.posted[i]!) * ROW_BITS + i;
    if (scan.posted[i]! >= fresh) {
      if (companyOf[i]! >= 0) companies.add(companyList[companyOf[i]!]!.key);
      if (country[i]! >= 0) countries.add(country[i]!);
    }
  }
  // "Main Campus" at a hospital whose other jobs are in the US is in the US too. Never for a remote job, nor for an
  // employer in several countries.
  const home = new Map<number, number>();
  for (const [board, seen] of boardCountries) {
    const total = [...seen.values()].reduce((sum, count) => sum + count, 0);
    const [most, count] = [...seen].reduce((a, b) => (b[1] > a[1] ? b : a));
    if (total >= HOME_MIN_JOBS && count >= total * HOME_SHARE) home.set(board, most);
  }
  for (const i of unplaced) {
    const at = home.get(scan.board[i]!);
    if (at === undefined) continue;
    country[i] = at;
    region[i] = regionBit(regionOfCountry(COUNTRY_CODES[at]!));
  }
  const slugOf = new Int32Array(companyList.length).fill(-1);
  const slugs: string[] = [];
  const slugAt = new Map<string, number>();
  companyList.forEach(({ name }, c) => {
    const slug = companySlug(name);
    if (!slug) return;
    let at = slugAt.get(slug);
    if (at === undefined) slugAt.set(slug, (at = slugs.push(slug) - 1));
    slugOf[c] = at;
  });
  const sorted = keys.subarray(0, shownRows).sort();
  const order = new Int32Array(sorted.length);
  for (let k = 0; k < sorted.length; k++) order[k] = sorted[k]! % ROW_BITS;
  const payOdd = oddPay(scan, Array.from(order));
  return {
    data,
    order,
    shown: shownRow,
    region,
    workplace,
    level,
    visa,
    country,
    cityCountry,
    placeTokens,
    names,
    companyOf,
    companyList,
    slugOf,
    slugs,
    slugAt,
    startup,
    type,
    kind: work,
    companies: companies.size,
    countries: countries.size,
    payOdd,
    hasRep: !!scan.rep && scan.rep.some((group) => group !== 0),
  };
}

let prepared: { version: string; value: Prepared } | null = null;

// The run's prepared arrays, once per run (or database load) per instance.
export function preparedFor(data: BoardData, now: number): Prepared {
  if (prepared?.version !== data.version)
    prepared = { version: data.version, value: prepareBoard(data, now) };
  return prepared.value;
}

// ---- Where: a country (code or name) or a city.

export const COUNTRY_ALIASES: Readonly<Record<string, string>> = {
  usa: "US",
  "united states of america": "US",
  america: "US",
  uk: "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  britain: "GB",
  "great britain": "GB",
  uae: "AE",
  holland: "NL",
  "south korea": "KR",
  korea: "KR",
  czech: "CZ",
  "czech republic": "CZ",
};
let countryNames: Map<string, string> | null = null;

export function countryCodeOf(text: string): string | null {
  const trimmed = text.trim();
  if (/^[a-z]{2}$/i.test(trimmed) && isCountryCode(trimmed.toUpperCase()))
    return trimmed.toUpperCase();
  if (!countryNames) {
    countryNames = new Map(COUNTRY_CODES.map((code) => [cityKey(countryName(code)), code]));
    for (const [name, code] of Object.entries(COUNTRY_ALIASES)) countryNames.set(name, code);
  }
  return countryNames.get(cityKey(trimmed)) ?? null;
}

export type RowTest = (row: number) => boolean;

// The distinct place texts' words, and which texts hold each word: once per run, so a city search reads only the
// texts that could name it instead of every one.
type PlaceTexts = { words: string[][]; holding: Map<string, number[]> };
const placeTexts = new WeakMap<Prepared, PlaceTexts>();
function placeTextsOf(prep: Prepared): PlaceTexts {
  const known = placeTexts.get(prep);
  if (known) return known;
  const words = prep.data.scan.dicts.location.map((location) =>
    location ? cityKey(location).split(" ") : [],
  );
  const holding = new Map<string, number[]>();
  words.forEach((list, at) => {
    for (const word of new Set(list))
      (holding.get(word) ?? holding.set(word, []).get(word)!).push(at);
  });
  const built = { words, holding };
  placeTexts.set(prep, built);
  return built;
}

// A city as the place box holds it, which whereTest reads back: "Berlin, Germany", "Portland, OR", and "New York, NY"
// for what GeoNames files as New York City.
export const placeLabel = (city: number): string | null =>
  cityLabel(city)?.replace(/^New York City,/, "New York,") ?? null;

// The cities a name means, in the country or the US state or Canadian province after its comma when one is given
// ("San Francisco, CA" is California's, though CA is Canada's code too).
export function citiesOf(name: string, rest: string): { cities: City[]; within: string | null } {
  const named = citiesNamed(cityNameOf(name));
  if (!rest) return { cities: [...named], within: null };
  const area = areaNamed(cityKey(rest));
  const inArea = area
    ? named.filter((city) => city.country === area.country && city.admin === area.admin)
    : [];
  if (inArea.length > 0) return { cities: inArea, within: area!.country };
  const within = countryCodeOf(rest);
  return { cities: named.filter((city) => !within || city.country === within), within };
}

export function whereTest(prep: Prepared, text: string): RowTest | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const { scan } = prep.data;
  // "Remote" is every remote job, not the place texts that say the word.
  if (/^remote$/i.test(trimmed)) return (row) => prep.workplace[row] === 1;
  const code = countryCodeOf(trimmed);
  if (code) {
    const index = COUNTRY_INDEX.get(code)!;
    const placeOk = prep.placeTokens.map((tokens) =>
      tokens.some((token) =>
        token.startsWith("g:")
          ? placeContains({ kind: "group", group: token.slice(2) as PlaceGroup }, code)
          : isCountryCode(token) && placeContains({ kind: "country", code }, token),
      ),
    );
    return (row) => placeOk[scan.places[row]!]! || prep.cityCountry[row] === index;
  }
  // "Berlin" or "Berlin, Germany": the city's GeoNames ids (in that country when one is named), or a stored place
  // text that names it. A city goes by its everyday names too ("New York", "NYC", "SF").
  const [cityPart = "", ...rest] = trimmed.split(",");
  const typed = cityKey(cityPart);
  if (!typed) return () => false;
  const name = cityNameOf(typed);
  const { cities, within } = citiesOf(typed, rest.join(",").trim());
  const ids = new Set(cities.map((city) => city.id));
  const keys = [...new Set([typed, ...namesOfCity(name)])];
  const { words, holding } = placeTextsOf(prep);
  const locationOk = new Uint8Array(words.length);
  for (const key of keys)
    for (const at of holding.get(key.split(" ")[0]!) ?? [])
      if (locationOk[at] === 0 && namesPlace(words[at]!, [key], cities, keys)) locationOk[at] = 1;
  if (!within) return (row) => ids.has(scan.city[row]!) || locationOk[scan.location[row]!] === 1;
  // With its country or state given, a text that names the city counts only where the job's own city is that one or
  // next to it, or, with no known city, where its country isn't another: "London, Ontario" is not "London, UK".
  const country = COUNTRY_INDEX.get(within)!;
  const near = new Map<number, boolean>();
  const nearby = (id: number) => {
    let is = near.get(id);
    if (is === undefined) {
      const own = cityById(id);
      is = !!own && cities.some((city) => distanceKm(city, own) <= SAME_AREA_KM);
      near.set(id, is);
    }
    return is;
  };
  return (row) => {
    const city = scan.city[row]!;
    if (ids.has(city)) return true;
    if (locationOk[scan.location[row]!] !== 1) return false;
    if (prep.cityCountry[row]! >= 0) return nearby(city);
    return prep.country[row] === country || prep.country[row] === -1;
  };
}

const SAME_AREA_KM = 60;

// Whether a place text's words name one of the keys, and not a longer name of a city elsewhere: "York" is not in
// "New York", nor "London" in "East London"; "South San Francisco" is next to San Francisco, so it stays.
function namesPlace(
  words: readonly string[],
  keys: readonly string[],
  cities: readonly City[],
  same: readonly string[],
) {
  const elsewhere = (longer: string) => {
    if (same.includes(longer)) return false;
    const others = citiesNamed(cityNameOf(longer));
    return (
      others.length > 0 &&
      cities.length > 0 &&
      !others.some((other) => cities.some((city) => distanceKm(city, other) <= SAME_AREA_KM))
    );
  };
  return keys.some((key) => {
    const size = key.split(" ").length;
    return words.some((_, at) => {
      if (words.slice(at, at + size).join(" ") !== key) return false;
      const before = words[at - 1];
      const after = words[at + size];
      return !(
        (before && elsewhere(`${before} ${key}`)) ||
        (after && elsewhere(`${key} ${after}`))
      );
    });
  });
}

// ---- One request.

export type BoardFacets = {
  posted: Record<Posted, number>;
  level: Partial<Record<Seniority, number>>;
  workplace: Record<Workplace, number>;
  region: Partial<Record<Region, number>>;
  pay: number;
  visa: number;
  type: Partial<Record<EmploymentType, number>>;
  startup: number;
  // The countries with the most matching jobs (a job's one country, see Prepared.country), most first, up to 30.
  country: { code: string; n: number }[];
  role: Partial<Record<WorkKind, number>>;
};

export type PayByLevel = Partial<
  Record<Seniority, { median: number; currency: string; n: number }>
>;

export type BoardResult = {
  total: number;
  newToday: number;
  facets: BoardFacets;
  // The page's scan rows, newest day first, companies with a logo first within a day (logosFirst).
  rows: number[];
  // Up to WINDOW_ROWS rows just before the page and just after it, in the same order (board.ts groups repeats).
  before: number[];
  after: number[];
  // The companies with the most matching jobs (companyList indexes), most first, and their counts.
  topCompanies: { company: number; count: number }[];
  // Jobs posted on each of the last POSTED_DAYS UTC days, oldest first (ignores the posted filter, like its facet).
  postedByDay: number[];
  // The cities (GeoNames ids) with the most matching jobs, most first; jobs with no city are left out.
  topCities: { city: number; count: number }[];
  // Median yearly pay per level, in the result's main currency (most jobs posting pay), levels with PAY_MIN_N or more.
  payByLevel: PayByLevel;
  // With repeats numbered (Prepared.hasRep): each listed row's other postings of the same job that match too.
  folded: Map<number, number[]>;
  // With `every` asked for: every listed row of the result, newest first (fit.ts ranks them).
  every?: number[];
};

export const DIM = {
  posted: 1,
  level: 2,
  workplace: 4,
  region: 8,
  pay: 16,
  visa: 32,
  type: 64,
  startup: 128,
  country: 256,
  role: 512,
  // Only relaxCounts uses it: the place narrows every facet.
  where: 1024,
} as const;
export type RelaxFilter = keyof typeof DIM;
export const TOP_COUNTRIES = 30;
const POSTED_MS: Record<Exclude<Posted, "any">, number> = {
  "24h": DAY_MS,
  "7d": 7 * DAY_MS,
  "30d": 30 * DAY_MS,
};

export type BoardFilters = {
  query: BoardQuery;
  // Rows the q words found (null: no q), and the where test (null: no where).
  qRows: Uint8Array | null;
  where: RowTest | null;
  now: number;
  // A query that names a role (roleRankOf): its jobs first, and only them when `only`.
  rank?: RoleRank | null;
  every?: boolean;
};

// What a role query reads as (occupations readTitle): the occupation without its O*NET detail ("15-2051" of
// "15-2051.01", packed / 100) and the kind of role (codes.ts familyCode); 0 for none.
export type RoleRank = { occupation: number; family: number; only: boolean };

// A query that reads as a role ("data analyst", "marketing"): null for a skill, a company or a place. Two words or
// more that name an occupation keep only that occupation's and kind of role's jobs.
export function roleRankOf(q: string): RoleRank | null {
  const words = queryWords(q);
  if (words.length === 0) return null;
  const { family, occupation } = readTitle(q);
  if (!family && !occupation) return null;
  return {
    occupation: occupation ? Math.floor(packOccupation(occupation) / 100) : 0,
    family: familyCode(family),
    only: occupation !== null && words.length >= 2,
  };
}

const familyAt = (prep: Prepared, row: number) =>
  (prep.data.scan.facts[row]! >> FACTS_SHIFT.family) & 31;

// Which of the query's filters a row fails, as DIM bits (0: none). q, where and company are checked apart.
export function failsOf(
  prep: Prepared,
  query: Pick<BoardQuery, keyof JobFilters>,
  now: number,
): (row: number) => number {
  const { posted, payCode } = prep.data.scan;
  const postedCut = query.posted === "any" ? null : toMinutes(now - POSTED_MS[query.posted]);
  let levelMask = 0;
  for (const value of query.level) levelMask |= 1 << SENIORITIES.indexOf(value);
  let workMask = 0;
  for (const value of query.workplace) workMask |= 1 << (WORKPLACES.indexOf(value) + 1);
  let regionMask = 0;
  for (const value of query.region) regionMask |= regionBit(value);
  let typeMask = 0;
  for (const value of query.type ?? []) typeMask |= 1 << (EMPLOYMENT_TYPES.indexOf(value) + 1);
  let roleMask = 0;
  for (const value of query.role ?? []) roleMask |= 1 << kindCode(value);
  const countrySet = new Set((query.country ?? []).map((code) => COUNTRY_INDEX.get(code) ?? -2));
  return (i) => {
    let fails = 0;
    if (postedCut !== null && posted[i]! < postedCut) fails |= DIM.posted;
    if (levelMask !== 0 && (levelMask & (1 << prep.level[i]!)) === 0) fails |= DIM.level;
    if (workMask !== 0 && (workMask & (1 << prep.workplace[i]!)) === 0) fails |= DIM.workplace;
    if (regionMask !== 0 && (regionMask & prep.region[i]!) === 0) fails |= DIM.region;
    if (query.pay && payCode[i] === 0) fails |= DIM.pay;
    if (query.visa && prep.visa[i] !== 1) fails |= DIM.visa;
    if (typeMask !== 0 && (typeMask & (1 << prep.type[i]!)) === 0) fails |= DIM.type;
    if (query.startup && prep.startup[i] !== 1) fails |= DIM.startup;
    if (countrySet.size > 0 && !countrySet.has(prep.country[i]!)) fails |= DIM.country;
    if (roleMask !== 0 && (roleMask & (1 << prep.kind[i]!)) === 0) fails |= DIM.role;
    return fails;
  };
}

// One row per repeat group: whether a matching row is the same listing as its group's newest matching one (same
// pay, or one without). Give it matching rows newest first; it answers the leader to fold into, or -1 to count it.
function repeatsOf(prep: Prepared): (row: number) => number {
  const { scan } = prep.data;
  const { payCode } = scan;
  const rep = prep.hasRep ? scan.rep! : null;
  const leaders = new Map<number, number>();
  return (i) => {
    if (rep === null || rep[i] === 0) return -1;
    const lead = leaders.get(rep[i]!);
    if (lead === undefined) {
      leaders.set(rep[i]!, i);
      return -1;
    }
    const same =
      payCode[lead] === 0 ||
      payCode[i] === 0 ||
      (payCode[lead] === payCode[i] &&
        scan.payMin[lead] === scan.payMin[i] &&
        scan.payMax[lead] === scan.payMax[i]);
    return same ? lead : -1;
  };
}

// How many jobs a search with no filter but its words and place lists (searchBoard's total), and its postings that
// state pay the medians count (salaries.ts).
export function countBoard(
  prep: Prepared,
  filters: Pick<BoardFilters, "qRows" | "where" | "rank">,
): { total: number; paid: number[] } {
  const { qRows, where } = filters;
  const rank = filters.rank ?? null;
  const { posted, payCode } = prep.data.scan;
  const fresh = oldestShown(prep.data);
  const foldInto = repeatsOf(prep);
  const paid: number[] = [];
  let total = 0;
  for (const i of prep.order) {
    if (posted[i]! < fresh) break;
    if (qRows && qRows[i] !== 1) continue;
    if (where && !where(i)) continue;
    if (payCode[i] !== 0 && prep.payOdd[i] !== 1) paid.push(i);
    if (rank?.only && tierOf(prep, rank, i) === 2) continue;
    if (foldInto(i) < 0) total++;
  }
  return { total, paid };
}

// Each company's rows, newest first, by its slug's index: worked out once a load, so one company's page walks its own
// jobs and not every open one.
const companyRows = new WeakMap<Prepared, Int32Array[]>();
const NO_ROWS = new Int32Array(0);
function rowsOfCompany(prep: Prepared, company: string): Int32Array {
  let lists = companyRows.get(prep);
  if (!lists) {
    const rows: number[][] = prep.slugs.map(() => []);
    for (const i of prep.order) {
      const slug = prep.companyOf[i]! < 0 ? -1 : prep.slugOf[prep.companyOf[i]!]!;
      if (slug >= 0) rows[slug]!.push(i);
    }
    lists = rows.map((list) => Int32Array.from(list));
    companyRows.set(prep, lists);
  }
  return lists[prep.slugAt.get(company) ?? -1] ?? NO_ROWS;
}

export const RELAX_MAX = 3;

// For a search with no jobs: what it finds without each one of its filters, in one pass; the best few, most first.
export function relaxCounts(
  prep: Prepared,
  filters: BoardFilters,
): { filter: RelaxFilter; count: number }[] {
  const { query, qRows, where, now } = filters;
  const rank = filters.rank ?? null;
  const { posted } = prep.data.scan;
  const fresh = oldestShown(prep.data);
  const fails = failsOf(prep, query, now);
  const dims = (Object.keys(DIM) as RelaxFilter[]).map((filter) => ({
    filter,
    bit: DIM[filter],
    count: 0,
    foldInto: repeatsOf(prep),
  }));
  for (const i of query.company ? rowsOfCompany(prep, query.company) : prep.order) {
    if (posted[i]! < fresh) break;
    if (qRows && qRows[i] !== 1) continue;
    if (rank?.only && tierOf(prep, rank, i) === 2) continue;
    let bits = fails(i);
    if ((bits & (bits - 1)) !== 0) continue;
    if (where && !where(i)) bits |= DIM.where;
    if (bits === 0 || (bits & (bits - 1)) !== 0) continue;
    const dim = dims[31 - Math.clz32(bits)]!;
    if (dim.foldInto(i) < 0) dim.count++;
  }
  return dims
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, RELAX_MAX)
    .map(({ filter, count }) => ({ filter, count }));
}

// 0: the same occupation, 1: the same kind of role, 2: neither.
function tierOf(prep: Prepared, rank: RoleRank, row: number): number {
  const { scan } = prep.data;
  if (rank.occupation > 0 && Math.floor(scan.occ[row]! / 100) === rank.occupation) return 0;
  if (rank.family > 0 && familyAt(prep, row) === rank.family) return 1;
  return 2;
}

// Whether each company (companyList index) has a logo to show: worked out once per load and logo list.
const logoFlags = new WeakMap<Prepared, { index: object; has: Uint8Array }>();
function withLogo(prep: Prepared): Uint8Array {
  const index = logoIndex();
  let flags = logoFlags.get(prep);
  if (flags?.index !== index) {
    const has = Uint8Array.from(prep.slugOf, (slug) =>
      slug >= 0 && Object.hasOwn(index, prep.slugs[slug]!) ? 1 : 0,
    );
    logoFlags.set(prep, (flags = { index, has }));
  }
  return flags.has;
}

// The first `to` of the rows given newest first: day by day (UTC), and within a day the companies with a logo first
// (owner, 2026-12-20), so a list opens with names people know and a newer day still comes before an older one.
function logosFirst(to: number, hasLogo: (row: number) => boolean) {
  const picked: number[] = [];
  let day = -1;
  let logo: number[] = [];
  let plain: number[] = [];
  const close = () => {
    picked.push(...logo.concat(plain).slice(0, to - picked.length));
    logo = [];
    plain = [];
  };
  return {
    add(row: number, minutes: number) {
      const at = Math.floor(minutes / (DAY_MS / 60_000));
      if (at !== day) close();
      day = at;
      if (picked.length >= to) return;
      const list = hasLogo(row) ? logo : plain;
      if (list.length < to) list.push(row);
    },
    rows(): number[] {
      close();
      return picked;
    },
  };
}

export function searchBoard(prep: Prepared, filters: BoardFilters): BoardResult {
  const { query, qRows, where, now } = filters;
  const rank = filters.rank ?? null;
  const { scan } = prep.data;
  const posted = scan.posted;
  const fresh = oldestShown(prep.data);
  const cut = {
    day: toMinutes(now - POSTED_MS["24h"]),
    week: toMinutes(now - POSTED_MS["7d"]),
    month: toMinutes(now - POSTED_MS["30d"]),
  };
  const failsAt = failsOf(prep, query, now);

  const postedCounts = { any: 0, day: 0, week: 0, month: 0 };
  const levelCounts = new Array<number>(8).fill(0);
  const workCounts = [0, 0, 0, 0];
  const regionCounts = new Array<number>(REGIONS.length).fill(0);
  let visaCount = 0;
  let startupCount = 0;
  const typeCounts = new Array<number>(EMPLOYMENT_TYPES.length + 1).fill(0);
  const countryCounts = new Uint32Array(COUNTRY_CODES.length);
  const roleCounts = new Array<number>(32).fill(0);
  const perCompany = new Uint32Array(prep.companyList.length);
  const postedByDay = new Array<number>(POSTED_DAYS).fill(0);
  const today = Math.floor(now / DAY_MS);
  const perCity = new Map<number, number>();
  let total = 0;
  let newToday = 0;
  const skip = (query.page - 1) * BOARD_PAGE_SIZE;
  // The page and WINDOW_ROWS on each side of it: positions from + 1 to to (1-based).
  const from = Math.max(0, skip - WINDOW_ROWS);
  const to = skip + BOARD_PAGE_SIZE + WINDOW_ROWS;
  const { payCode } = scan;
  const logos = withLogo(prep);
  const hasLogo = (row: number) => prep.companyOf[row]! >= 0 && logos[prep.companyOf[row]!] === 1;
  let payCount = 0;
  // Matching rows that post pay (newest first), and for sort=pay the newest ones that don't, as far as the page.
  const paidRows: number[] = [];
  const unpaid = logosFirst(to, hasLogo);
  const byPaySort = query.sort === "pay";
  // Newest first (logosFirst) as far as the page; with a role query, within each tier (tierOf).
  const tiers = [0, 1, 2].map(() => logosFirst(to, hasLogo));
  // One row per repeat group: its newest matching posting leads, the others fold into it.
  const foldInto = repeatsOf(prep);
  const folded = new Map<number, number[]>();
  const every: number[] | null = filters.every ? [] : null;

  const countPosted = (p: number) => {
    postedCounts.any++;
    if (p >= cut.day) postedCounts.day++;
    if (p >= cut.week) postedCounts.week++;
    if (p >= cut.month) postedCounts.month++;
  };
  const countRegions = (bits: number) => {
    for (let r = 0; bits !== 0; r++, bits >>= 1) if (bits & 1) regionCounts[r]!++;
  };

  // New today on the whole board, whatever was asked.
  for (const i of prep.order) {
    if (posted[i]! < fresh || posted[i]! < cut.day) break;
    newToday++;
  }
  const order = query.company ? rowsOfCompany(prep, query.company) : prep.order;
  for (let k = 0; k < order.length; k++) {
    const i = order[k]!;
    const p = posted[i]!;
    // Newest first: every row after this one is older than 90 days too.
    if (p < fresh) break;
    if (qRows && qRows[i] !== 1) continue;
    if (where && !where(i)) continue;
    const tier = rank ? tierOf(prep, rank, i) : 0;
    if (rank?.only && tier === 2) continue;
    const fails = failsAt(i);
    const lead = fails === 0 ? foldInto(i) : -1;
    if (lead >= 0) {
      // Counted once: the total, the pages and every facet count listings, not postings.
      (folded.get(lead) ?? folded.set(lead, []).get(lead)!).push(i);
      continue;
    }
    if (fails === 0) {
      total++;
      every?.push(i);
      if (prep.companyOf[i]! >= 0) perCompany[prep.companyOf[i]!]!++;
      const city = scan.city[i]!;
      if (city > 0 && prep.cityCountry[i]! >= 0) perCity.set(city, (perCity.get(city) ?? 0) + 1);
      if (payCode[i] !== 0) paidRows.push(i);
      if (byPaySort) {
        if (payCode[i] === 0) unpaid.add(i, p);
      } else tiers[tier]!.add(i, p);
    } else if ((fails & (fails - 1)) !== 0) continue;
    // Here: passes all, or fails exactly one filter (that facet's counts only).
    if (fails === 0 || fails === DIM.posted) {
      countPosted(p);
      const day = POSTED_DAYS - 1 - (today - Math.floor((p * 60_000) / DAY_MS));
      if (day >= 0 && day < POSTED_DAYS) postedByDay[day]!++;
    }
    if (fails === 0 || fails === DIM.level) levelCounts[prep.level[i]!]!++;
    if (fails === 0 || fails === DIM.workplace) workCounts[prep.workplace[i]!]!++;
    if (fails === 0 || fails === DIM.region) countRegions(prep.region[i]!);
    if ((fails === 0 || fails === DIM.visa) && prep.visa[i] === 1) visaCount++;
    if ((fails === 0 || fails === DIM.pay) && payCode[i] !== 0) payCount++;
    if (fails === 0 || fails === DIM.type) typeCounts[prep.type[i]!]!++;
    if ((fails === 0 || fails === DIM.startup) && prep.startup[i] === 1) startupCount++;
    if ((fails === 0 || fails === DIM.country) && prep.country[i]! >= 0)
      countryCounts[prep.country[i]!]!++;
    if (fails === 0 || fails === DIM.role) roleCounts[prep.kind[i]!]!++;
  }
  let rows = tiers.flatMap((tier) => tier.rows()).slice(from, to);
  // Jobs that post pay first (pay.ts byPay), then the rest newest first.
  if (byPaySort) {
    const ranked = byPay(scan, paidRows, prep.payOdd);
    const unpaidRows = unpaid.rows();
    rows =
      to <= ranked.length
        ? ranked.slice(from, to)
        : [...ranked.slice(from), ...unpaidRows.slice(Math.max(0, from - ranked.length))].slice(
            0,
            to - from,
          );
  }
  const before = rows.slice(0, skip - from);
  const after = rows.slice(skip - from + BOARD_PAGE_SIZE);
  rows = rows.slice(skip - from, skip - from + BOARD_PAGE_SIZE);

  const level: Partial<Record<Seniority, number>> = {};
  SENIORITIES.forEach((value, code) => {
    if (levelCounts[code]! > 0) level[value] = levelCounts[code]!;
  });
  const region: Partial<Record<Region, number>> = {};
  REGIONS.forEach((value, r) => {
    if (regionCounts[r]! > 0) region[value] = regionCounts[r]!;
  });
  return {
    total,
    newToday,
    rows,
    before,
    after,
    topCompanies: topOf(perCompany, query.companies ? CITY_COMPANIES : TOP_COMPANIES),
    postedByDay,
    topCities: [...perCity]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, TOP_CITIES)
      .map(([city, count]) => ({ city, count })),
    facets: {
      posted: {
        any: postedCounts.any,
        "24h": postedCounts.day,
        "7d": postedCounts.week,
        "30d": postedCounts.month,
      },
      level,
      workplace: { remote: workCounts[1]!, hybrid: workCounts[2]!, onsite: workCounts[3]! },
      region,
      pay: payCount,
      visa: visaCount,
      type: typeFacet(typeCounts),
      startup: startupCount,
      country: topOf(countryCounts, TOP_COUNTRIES).map(({ company, count }) => ({
        code: COUNTRY_CODES[company]!,
        n: count,
      })),
      role: roleFacet(roleCounts),
    },
    payByLevel: payByLevelOf(prep, paidRows),
    folded,
    ...(every ? { every } : {}),
  };
}

export function typeFacet(counts: readonly number[]): Partial<Record<EmploymentType, number>> {
  const out: Partial<Record<EmploymentType, number>> = {};
  EMPLOYMENT_TYPES.forEach((value, i) => {
    if (counts[i + 1]! > 0) out[value] = counts[i + 1]!;
  });
  return out;
}

export function roleFacet(counts: readonly number[]): Partial<Record<WorkKind, number>> {
  const out: Partial<Record<WorkKind, number>> = {};
  for (const kind of WORK_KINDS) {
    const n = counts[kindCode(kind)]!;
    if (n > 0) out[kind] = n;
  }
  return out;
}

function payByLevelOf(prep: Prepared, paidRows: readonly number[]): PayByLevel {
  const { scan } = prep.data;
  const counted = paidRows.filter((row) => prep.payOdd[row] !== 1);
  const [main] = currencyCounts(scan, counted);
  if (!main) return {};
  const currency = currencyOfCode(main[0] << 3)!;
  const perLevel = new Map<number, number[]>();
  for (const row of counted) {
    if (currencyPart(scan.payCode[row]!) !== main[0]) continue;
    const level = prep.level[row]!;
    const list = perLevel.get(level);
    if (list) list.push(row);
    else perLevel.set(level, [row]);
  }
  const out: PayByLevel = {};
  SENIORITIES.forEach((level, code) => {
    const list = perLevel.get(code);
    if (list && list.length >= PAY_MIN_N)
      out[level] = { median: median(sortedYearly(scan, list)), currency, n: list.length };
  });
  return out;
}

export const TOP_COMPANIES = 5;
// With companies=1 (a city's page): the companies hiring there, most jobs first.
export const CITY_COMPANIES = 60;

// The k largest counts (index order on a tie), most first.
function topOf(counts: Uint32Array, k: number): { company: number; count: number }[] {
  const top: { company: number; count: number }[] = [];
  for (let c = 0; c < counts.length; c++) {
    const count = counts[c]!;
    if (count === 0 || (top.length === k && count <= top[k - 1]!.count)) continue;
    let at = top.length;
    while (at > 0 && top[at - 1]!.count < count) at--;
    top.splice(at, 0, { company: c, count });
    if (top.length > k) top.pop();
  }
  return top;
}

export const POSTED_DAYS = 30;
// Rows read on each side of a page, so a job posted again in several places shows once (board.ts).
export const WINDOW_ROWS = 20;
export const TOP_CITIES = 80;
