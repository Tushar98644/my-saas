import {
  COUNTRY_CODES,
  countryName,
  findPlaces,
  isCountryCode,
  placeContains,
  type PlaceGroup,
} from "@/features/eligibility/lib/places";
import { logoIndex } from "@/features/companies/lib/facts/logos";
import {
  citiesNamed,
  cityById,
  cityKey,
  distanceKm,
  type City,
} from "@/features/jobs/lib/geo/cities";
import { areaNamed, cityNameOf, namesOfCity } from "@/features/jobs/lib/geo/geocode";
import {
  FULL_OR_PART,
  typeCodeOf,
  familyCode,
  FLAG,
  packOccupation,
  toMinutes,
} from "@/features/jobs/lib/store/codes";
import { readTitle } from "@/features/jobs/lib/job-titles";
import { queryWords } from "@/features/jobs/lib/read/records";
import { isRegionName } from "@/features/jobs/lib/facts/job-city";
import { FACTS_SHIFT, SHOWN_FOR_MS, HOT_HYBRID } from "@/features/jobs/lib/store/packs";
import { currencyOfCode, currencyPart } from "@/features/jobs/lib/facts/pay";
import { companySlug } from "@/features/jobs/lib/companies/public-pages";
import { HIDDEN_SOURCE } from "@/features/jobs/lib/companies/public-search";
import {
  BOARD_LEVELS,
  EMPLOYMENT_TYPES,
  SENIORITIES,
  type BoardLevel,
  type EmploymentType,
  type Seniority,
} from "@/features/jobs/lib/types";
import { companyKey, sponsorsJob, type VisaFacts } from "@/features/jobs/lib/facts/visa";
import {
  REGIONS,
  regionOfCountry,
  regionsOfToken,
  type Region,
} from "@/features/jobs/lib/files/regions";
import { foldRepeats } from "@/features/jobs/lib/files/repeats";
import { DAY_MS } from "@/lib/time";
import type { BoardData } from "./data";
import { cityLabel } from "./display";
import { kindOf } from "./kind-of";
import { kindCode, WORK_KINDS, type WorkKind } from "./kinds";
import { byPay, currencyCounts, middleOf, oddPay, PAY_MIN_N, yearlyMid } from "./pay";
import {
  BOARD_MAX_PAGE,
  BOARD_PAGE_SIZE,
  WORKPLACES,
  type BoardQuery,
  type JobFilters,
  type Posted,
  type Workplace,
} from "./query";

// Filtering and facet counts over the scan arrays: one pass over the shown jobs, newest first. Each facet's counts
// apply every other active filter but not its own; q, where and company narrow everything.

// The oldest job shown, in minutes (SHOWN_FOR_MS). It counts back from when the data was made, not from the visit, so every
// answer from one run counts the same jobs, whenever it was worked out.
export const oldestShown = (data: Pick<BoardData, "updatedAt">) =>
  toMinutes(data.updatedAt - SHOWN_FOR_MS);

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
  // Its board is a startup's (0/1), and its job type (EMPLOYMENT_TYPES index + 1, 0 for none, codes.ts
  // FULL_OR_PART).
  startup: Uint8Array;
  type: Uint8Array;
  // Its kind of work (kinds.ts kindCode), 0 for none, and its kind of role (codes.ts familyCode).
  kind: Uint8Array;
  family: Uint8Array;
  // The job's country (COUNTRY_CODES index) from its places, else its city's; and its city's alone; -1 for none.
  country: Int16Array;
  cityCountry: Int16Array;
  placeTokens: string[][];
  // Its company's name as posted, and where it is, as something equal for two rows in one place.
  nameOf(row: number): string;
  spotOf(row: number): string | number;
  // Each row's company (index into companyList, by companyKey), -1 for none.
  companyOf: Int32Array;
  companyList: { name: string }[];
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
  // Worked out by the export (board-file.ts); without a board file, on the first question that needs them.
  ready?: BoardReady;
};

export type BoardReady = {
  // placeTextOf below, and suggest-index.ts companyText and spellings.
  readonly placeText: string;
  readonly companyText: string;
  readonly spellings: ReadonlyMap<string, { weight: number; known: boolean }>;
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

export const tokensOf = (places: string) => places.split(" ").filter(Boolean);

export function prepareBoard(data: BoardData, now: number): Prepared {
  const { scan } = data;
  const n = scan.n;
  const placeTokens = scan.dicts.places.map(tokensOf);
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
  // What the registers say of an employer; most are on none.
  const registered = new Map<string, VisaFacts | null>();
  const registeredAs = (name: string) => {
    let facts = registered.get(name);
    if (facts === undefined)
      registered.set(name, (facts = data.visa.get(companyKey(name)) ?? null));
    return facts;
  };
  const codeOf = (at: number) => (at >= 0 ? COUNTRY_CODES[at]! : null);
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
  const families = new Uint8Array(n);
  const workOf = new Map<number, number>();
  const country = new Int16Array(n);
  const cityCountry = new Int16Array(n);
  const nameOf = (row: number) =>
    scan.dicts.company[scan.company[row]!] || data.boardCompany(scan.board[row]!);
  // Newest first, then by row (id order): posted (minutes, under 2^26) and the row in one sortable number.
  const keys = new Float64Array(n);
  let shownRows = 0;
  const ROW_BITS = 2 ** 22;
  const companies = new Set<number>();
  const companyOf = new Int32Array(n).fill(-1);
  const companyList: { name: string }[] = [];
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
    type[i] = typeCodeOf(facts);
    // Few pairs of occupation and family, so each is worked out once (families are under 32).
    const family = (facts >> FACTS_SHIFT.family) & 31;
    families[i] = family;
    const pair = scan.occ[i]! * 32 + family;
    let workKind = workOf.get(pair);
    if (workKind === undefined) workOf.set(pair, (workKind = kindOf(scan.occ[i]!, family)));
    work[i] = workKind;
    const name = nameOf(i);
    if (name) {
      let key = keyOfName.get(name);
      if (key === undefined) keyOfName.set(name, (key = companyKey(name)));
      let at = companyAt.get(key);
      if (at === undefined && key) {
        at = companyList.push({ name }) - 1;
        companyAt.set(key, at);
      }
      companyOf[i] = at ?? -1;
    }
    const mark = (facts >> FACTS_SHIFT.visa) & 3;
    visa[i] =
      mark !== 0 && sponsorsJob(name ? registeredAs(name) : null, mark, codeOf(country[i]!), now)
        ? 1
        : 0;
    keys[shownRows++] = (2 ** 26 - scan.posted[i]!) * ROW_BITS + i;
    if (scan.posted[i]! >= fresh) {
      if (companyOf[i]! >= 0) companies.add(companyOf[i]!);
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
    nameOf,
    spotOf: (row) =>
      scan.city[row]! > 0 ? `c${scan.city[row]}` : `l${scan.location[row]}:${scan.places[row]}`,
    companyOf,
    companyList,
    slugOf,
    slugs,
    slugAt,
    startup,
    type,
    kind: work,
    family: families,
    companies: companies.size,
    countries: countries.size,
    payOdd,
    hasRep: !!scan.rep && scan.rep.some((group) => group !== 0),
  };
}

let prepared: { version: string; value: Prepared } | null = null;

// The run's prepared arrays, once per run (or database load) per instance.
export function preparedFor(data: BoardData, now: number): Prepared {
  if (data.prepared) return data.prepared;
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

// The distinct place texts by their words, " berlin germany " a line, and where each line starts: a city search then
// looks its name up in one long text.
export const placeTextOf = (locations: readonly string[]): string =>
  locations.map((location) => (location ? ` ${cityKey(location)} \n` : "\n")).join("");
const placeTexts = new WeakMap<Prepared, { text: string; starts: number[] }>();
function placeLines(prep: Prepared) {
  let lines = placeTexts.get(prep);
  if (!lines) {
    const text = prep.ready?.placeText ?? placeTextOf(prep.data.scan.dicts.location);
    const starts = [0];
    for (let at = text.indexOf("\n"); at >= 0; at = text.indexOf("\n", at + 1)) starts.push(at + 1);
    placeTexts.set(prep, (lines = { text, starts }));
  }
  return lines;
}

// Each line that holds these words, by its number and its own words.
function linesWith(prep: Prepared, key: string, found: (line: number, words: string[]) => void) {
  const { text, starts } = placeLines(prep);
  for (let at = text.indexOf(`${key} `); at >= 0;) {
    if (text[at - 1] !== " ") {
      at = text.indexOf(`${key} `, at + 1);
      continue;
    }
    let line = 0;
    for (let last = starts.length - 1; line < last;) {
      const mid = (line + last + 1) >>> 1;
      if (starts[mid]! <= at) line = mid;
      else last = mid - 1;
    }
    const end = starts[line + 1]!;
    found(line, text.slice(starts[line]! + 1, end - 2).split(" "));
    at = text.indexOf(`${key} `, end);
  }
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
  // Most rows are in another city, and by its id's last bits nearly all are told without the set.
  const last = new Uint8Array(1024);
  for (const id of ids) last[id & 1023] = 1;
  const inCity = (city: number) => last[city & 1023] === 1 && ids.has(city);
  const keys = [...new Set([typed, ...namesOfCity(name)])];
  const locationOk = new Uint8Array(placeLines(prep).starts.length);
  for (const key of keys)
    linesWith(prep, key, (line, words) => {
      if (locationOk[line] === 0 && namesPlace(words, [key], cities, keys)) locationOk[line] = 1;
    });
  const { city: cityOf, location } = scan;
  if (!within) return (row) => locationOk[location[row]!] === 1 || inCity(cityOf[row]!);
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
    const city = cityOf[row]!;
    if (inCity(city)) return true;
    if (locationOk[location[row]!] !== 1) return false;
    if (prep.cityCountry[row]! >= 0) return nearby(city);
    return prep.country[row] === country || prep.country[row] === -1;
  };
}

const SAME_AREA_KM = 60;

// For a run that counts thousands of names (suggest.ts countNames): each row's place in prep.order (-1: not shown), and
// the shown rows by all that whereTest reads of one, so a place is tested once a group. A server makes a few counts a
// question and never builds it.
export type RowGroups = { at: Int32Array; groups: number[][] };
export function groupRows({ data: { scan }, order, country, workplace }: Prepared): RowGroups {
  const at = new Int32Array(scan.n).fill(-1);
  const groups = new Map<string, number[]>();
  order.forEach((i, k) => {
    at[i] = k;
    const key = `${scan.location[i]} ${scan.city[i]} ${scan.places[i]} ${country[i]} ${workplace[i] === 1}`;
    const rows = groups.get(key);
    if (rows) rows.push(i);
    else groups.set(key, [i]);
  });
  return { at, groups: [...groups.values()] };
}

// The rows of prep.order that a search's words and place let through, in its order.
function matchingRows(
  { order }: Prepared,
  { qRows, where }: Pick<BoardFilters, "qRows" | "where">,
  { at, groups }: RowGroups,
): Int32Array {
  if (!qRows && !where) return order;
  const found = new Uint8Array(order.length);
  let n = 0;
  const add = (i: number) => {
    if (at[i]! < 0) return;
    found[at[i]!] = 1;
    n++;
  };
  if (qRows) {
    for (let i = qRows.indexOf(1); i >= 0; i = qRows.indexOf(1, i + 1))
      if (!where || where(i)) add(i);
  } else for (const rows of groups) if (where!(rows[0]!)) rows.forEach(add);
  const out = new Int32Array(n);
  for (let k = found.indexOf(1), to = 0; k >= 0; k = found.indexOf(1, k + 1)) out[to++] = order[k]!;
  return out;
}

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
  level: Partial<Record<BoardLevel, number>>;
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
  // With `cities` asked for: the ones (GeoNames ids) with the most matching jobs, most first; jobs with none are left out.
  topCities: { city: number; count: number }[];
  // Median yearly pay per level, in the result's main currency (most jobs posting pay), levels with PAY_MIN_N or more.
  payByLevel: PayByLevel;
  // With repeats numbered (Prepared.hasRep): each listed row's other postings of the same job that match too (of every
  // row with `every`, else as far as the last page).
  folded: Map<number, number[]>;
  // With `every` asked for: every listed row of the result, newest first (fit.ts ranks them).
  every?: number[];
};

// A search whole, whichever page is asked for: its next page is another slice of `list`, which goes as far as the last.
export type BoardListing = Omit<BoardResult, "rows" | "before" | "after"> & { list: number[] };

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
  cities?: boolean;
};

// What a role query reads as (occupations readTitle): the occupation without its O*NET detail ("15-2051" of
// "15-2051.01", packed / 100) and the kind of role (codes.ts familyCode); 0 for none.
export type RoleRank = { occupation: number; family: number; only: boolean };

// A query that reads as a role ("data analyst", "marketing"): null for a skill, a company or a place. Two words or
// more that name an occupation keep only that occupation's and kind of role's jobs.
export function roleRankOf(q: string): RoleRank | null {
  const words = queryWords(q);
  if (words.length === 0) return null;
  const { family, occupation, unsaid } = readTitle(q);
  // "systems engineer" is many kinds of work: its words find it.
  if (unsaid || (!family && !occupation)) return null;
  return {
    occupation: occupation ? Math.floor(packOccupation(occupation) / 100) : 0,
    family: familyCode(family),
    only: occupation !== null && words.length >= 2,
  };
}

// What a row's small columns say, in one number, so a search tests them all with one look and counts them with one step.
const MARKS = 1 << 16;
const marked = new WeakMap<Prepared, Uint16Array>();
function marksOf(prep: Prepared): Uint16Array {
  let marks = marked.get(prep);
  if (!marks) {
    const { workplace, level, type, kind, visa, startup } = prep;
    const { payCode } = prep.data.scan;
    marks = new Uint16Array(payCode.length);
    for (let i = 0; i < marks.length; i++)
      marks[i] =
        workplace[i]! |
        (level[i]! << 2) |
        (type[i]! << 5) |
        (kind[i]! << 8) |
        (visa[i]! << 13) |
        (startup[i]! << 14) |
        (payCode[i] === 0 ? 0 : 1 << 15);
    marked.set(prep, marks);
  }
  return marks;
}
const MARK = {
  workplace: (mark: number) => mark & 3,
  level: (mark: number) => (mark >> 2) & 7,
  type: (mark: number) => (mark >> 5) & 7,
  role: (mark: number) => (mark >> 8) & 31,
  visa: (mark: number) => (mark >> 13) & 1,
  startup: (mark: number) => (mark >> 14) & 1,
  pay: (mark: number) => mark >> 15,
};

// Full-time and part-time each keep the jobs open to both.
const HOURS = [
  EMPLOYMENT_TYPES.indexOf("full_time") + 1,
  EMPLOYMENT_TYPES.indexOf("part_time") + 1,
];
const withBothHours = (mask: number) =>
  HOURS.some((code) => (mask & (1 << code)) !== 0) ? mask | (1 << FULL_OR_PART) : mask;
// A type's bit; both hours' for a job open to both, so a company counts once for each.
export const typeBits = (code: number): number =>
  code === FULL_OR_PART ? HOURS.reduce((mask, one) => mask | (1 << one), 0) : 1 << code;

// Which of the query's filters a row fails, as DIM bits (0: none). q, where and company are checked apart.
export function failsOf(
  prep: Prepared,
  query: Pick<BoardQuery, keyof JobFilters>,
  now: number,
): (row: number) => number {
  const { posted } = prep.data.scan;
  const { region, country } = prep;
  const postedCut = query.posted === "any" ? 0 : toMinutes(now - POSTED_MS[query.posted]);
  const bits = <T>(values: readonly T[] | undefined, bitOf: (value: T) => number) =>
    (values ?? []).reduce((mask, value) => mask | (1 << bitOf(value)), 0);
  const regionMask = bits(query.region, (value) => REGIONS.indexOf(value));
  const countrySet = new Set((query.country ?? []).map((code) => COUNTRY_INDEX.get(code) ?? -2));
  // The values each of these filters lets through, and what that makes of every mark; 0 for a filter that is off.
  const masks = {
    level: bits(query.level, (value) => BOARD_LEVELS.indexOf(value)),
    workplace: bits(query.workplace, (value) => WORKPLACES.indexOf(value) + 1),
    type: withBothHours(bits(query.type, (value) => EMPLOYMENT_TYPES.indexOf(value) + 1)),
    role: bits(query.role, kindCode),
    pay: query.pay ? 2 : 0,
    visa: query.visa ? 2 : 0,
    startup: query.startup ? 2 : 0,
  };
  const marks = marksOf(prep);
  const failsAt = new Uint16Array(MARKS);
  for (const dim of Object.keys(masks) as (keyof typeof masks)[])
    if (masks[dim] !== 0)
      for (let mark = 0; mark < MARKS; mark++)
        if ((masks[dim] & (1 << MARK[dim](mark))) === 0) failsAt[mark]! |= DIM[dim];
  return (i) => {
    let fails = failsAt[marks[i]!]!;
    if (posted[i]! < postedCut) fails |= DIM.posted;
    if (regionMask !== 0 && (regionMask & region[i]!) === 0) fails |= DIM.region;
    if (countrySet.size > 0 && !countrySet.has(country[i]!)) fails |= DIM.country;
    return fails;
  };
}

const repeatsOf = (prep: Prepared) =>
  foldRepeats(prep.data.scan, prep.hasRep ? prep.data.scan.rep! : null);

// How many jobs a search with no filter but its words and place lists (searchBoard's total), and its postings that
// state pay the medians count (salaries.ts). With the rows' groups it looks only at those that match.
export function countBoard(
  prep: Prepared,
  filters: Pick<BoardFilters, "qRows" | "where" | "rank">,
  groups?: RowGroups,
): { total: number; paid: number[] } {
  // Rows already picked by their words and place need neither test again.
  const { qRows, where } = groups ? { qRows: null, where: null } : filters;
  const rank = filters.rank ?? null;
  const { posted, payCode } = prep.data.scan;
  const fresh = oldestShown(prep.data);
  const foldInto = repeatsOf(prep);
  const paid: number[] = [];
  let total = 0;
  for (const i of groups ? matchingRows(prep, filters, groups) : prep.order) {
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
  if (rank.family > 0 && prep.family[row] === rank.family) return 1;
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
      if (picked.length >= to) return;
      const at = Math.floor(minutes / (DAY_MS / 60_000));
      if (at !== day) close();
      day = at;
      const list = hasLogo(row) ? logo : plain;
      if (list.length < to) list.push(row);
    },
    rows(): number[] {
      close();
      return picked;
    },
  };
}

export const searchBoard = (prep: Prepared, filters: BoardFilters): BoardResult =>
  pageOf(listBoard(prep, filters), filters.query.page);

export function pageOf({ list, ...found }: BoardListing, page: number): BoardResult {
  const from = (page - 1) * BOARD_PAGE_SIZE;
  const to = from + BOARD_PAGE_SIZE;
  return {
    ...found,
    rows: list.slice(from, to),
    before: list.slice(Math.max(0, from - WINDOW_ROWS), from),
    after: list.slice(to, to + WINDOW_ROWS),
  };
}

// One pass over the rows, newest first. The columns are read into names of their own: a million rows, each looked at
// ten times.
export function listBoard(prep: Prepared, filters: BoardFilters): BoardListing {
  const { query, qRows, where, now } = filters;
  const rank = filters.rank ?? null;
  const { scan } = prep.data;
  const { posted, payCode } = scan;
  const { companyOf, region, country } = prep;
  const marks = marksOf(prep);
  const fresh = oldestShown(prep.data);
  const cuts = (["24h", "7d", "30d"] as const).map((age) => toMinutes(now - POSTED_MS[age]));
  const failsAt = failsOf(prep, query, now);

  // The rows that pass, by how old they are (under a day, a week, a month, older) and their mark. A row that fails one
  // filter alone counts for that facet only.
  const passed = new Uint32Array(4 * MARKS);
  const ages = new Uint32Array(4);
  const counts = {
    level: new Uint32Array(8),
    workplace: new Uint32Array(4),
    type: new Uint32Array(8),
    role: new Uint32Array(32),
    visa: new Uint32Array(2),
    startup: new Uint32Array(2),
    pay: new Uint32Array(2),
  };
  const dims = Object.keys(counts) as (keyof typeof counts)[];
  // By a row's regions together, then each on its own.
  const regionSets = new Uint32Array(ALL_REGIONS + 1);
  const countryCounts = new Uint32Array(COUNTRY_CODES.length);
  const perCompany = new Uint32Array(prep.companyList.length);
  const perCity = new Map<number, number>();
  let total = 0;
  let newToday = 0;
  const logos = withLogo(prep);
  const hasLogo = (row: number) => companyOf[row]! >= 0 && logos[companyOf[row]!] === 1;
  // Matching rows that post pay (newest first), and for sort=pay the newest ones that don't.
  const paidRows: number[] = [];
  const unpaid = logosFirst(LIST_MAX, hasLogo);
  const byPaySort = query.sort === "pay";
  // Newest first (logosFirst); with a role query, within each tier (tierOf).
  const tiers = [0, 1, 2].map(() => logosFirst(LIST_MAX, hasLogo));
  // One row per repeat group: its newest matching posting leads, the others fold into it.
  const foldInto = repeatsOf(prep);
  const foldedRow: number[] = [];
  const foldedLead: number[] = [];
  const every: number[] | null = filters.every ? [] : null;

  // New today on the whole board, whatever was asked.
  for (const i of prep.order) {
    if (posted[i]! < fresh || posted[i]! < cuts[0]!) break;
    newToday++;
  }
  const order = query.company ? rowsOfCompany(prep, query.company) : prep.order;
  let age = 0;
  for (let k = 0; k < order.length; k++) {
    const i = order[k]!;
    const p = posted[i]!;
    while (age < 3 && p < cuts[age]!) age++;
    // Newest first: every row after this one is too old as well.
    if (p < fresh) break;
    if (qRows !== null && qRows[i] !== 1) continue;
    if (where !== null && !where(i)) continue;
    const tier = rank ? tierOf(prep, rank, i) : 0;
    if (tier === 2 && rank!.only) continue;
    const fails = failsAt(i);
    // More than one filter against it: no facet counts it.
    if ((fails & (fails - 1)) !== 0) continue;
    if (fails === 0) {
      const lead = foldInto(i);
      if (lead >= 0) {
        // Counted once: the total, the pages and every facet count listings, not postings.
        foldedRow.push(i);
        foldedLead.push(lead);
        continue;
      }
      total++;
      every?.push(i);
      if (companyOf[i]! >= 0) perCompany[companyOf[i]!]!++;
      if (filters.cities && scan.city[i]! > 0 && prep.cityCountry[i]! >= 0)
        perCity.set(scan.city[i]!, (perCity.get(scan.city[i]!) ?? 0) + 1);
      if (payCode[i] !== 0) paidRows.push(i);
      if (!byPaySort) tiers[tier]!.add(i, p);
      else if (payCode[i] === 0) unpaid.add(i, p);
    }
    if (fails === 0) passed[age * MARKS + marks[i]!]!++;
    else if (fails === DIM.posted) ages[age]!++;
    else for (const dim of dims) if (fails === DIM[dim]) counts[dim][MARK[dim](marks[i]!)]!++;
    if (fails === 0 || fails === DIM.region) regionSets[region[i]!]!++;
    if ((fails === 0 || fails === DIM.country) && country[i]! >= 0) countryCounts[country[i]!]!++;
  }
  for (let at = 0; at < passed.length; at++) {
    const n = passed[at]!;
    if (n === 0) continue;
    ages[Math.floor(at / MARKS)]! += n;
    for (const dim of dims) counts[dim][MARK[dim](at % MARKS)]! += n;
  }
  // Jobs that post pay first (pay.ts byPay), then the rest newest first.
  const list = (
    byPaySort
      ? byPay(scan, paidRows, prep.payOdd, LIST_MAX).concat(unpaid.rows())
      : tiers.flatMap((tier) => tier.rows())
  ).slice(0, LIST_MAX);
  const folded = new Map<number, number[]>();
  if (foldedRow.length > 0) {
    const listed = every ? null : new Uint8Array(scan.n);
    if (listed) for (const row of list) listed[row] = 1;
    foldedLead.forEach((lead, at) => {
      if (listed && listed[lead] === 0) return;
      const others = folded.get(lead);
      if (others) others.push(foldedRow[at]!);
      else folded.set(lead, [foldedRow[at]!]);
    });
  }

  const [day, week, month, older] = ages;
  const levels: Partial<Record<BoardLevel, number>> = {};
  BOARD_LEVELS.forEach((value, code) => {
    if (counts.level[code]! > 0) levels[value] = counts.level[code]!;
  });
  const regions: Partial<Record<Region, number>> = {};
  REGIONS.forEach((value, r) => {
    let count = 0;
    regionSets.forEach((n, bits) => {
      if (n > 0 && (bits & (1 << r)) !== 0) count += n;
    });
    if (count > 0) regions[value] = count;
  });
  return {
    total,
    newToday,
    list,
    topCompanies: topOf(perCompany, query.companies ? CITY_COMPANIES : TOP_COMPANIES),
    topCities: [...perCity]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, TOP_CITIES)
      .map(([city, count]) => ({ city, count })),
    facets: {
      posted: {
        any: day! + week! + month! + older!,
        "24h": day!,
        "7d": day! + week!,
        "30d": day! + week! + month!,
      },
      level: levels,
      workplace: {
        remote: counts.workplace[1]!,
        hybrid: counts.workplace[2]!,
        onsite: counts.workplace[3]!,
      },
      region: regions,
      pay: counts.pay[1]!,
      visa: counts.visa[1]!,
      type: typeFacet(counts.type),
      startup: counts.startup[1]!,
      country: topOf(countryCounts, TOP_COUNTRIES).map(({ company, count }) => ({
        code: COUNTRY_CODES[company]!,
        n: count,
      })),
      role: roleFacet(counts.role),
    },
    payByLevel: payByLevelOf(
      prep,
      paidRows,
      where === null && !query.country?.length && !query.region?.length && !query.company,
    ),
    folded,
    ...(every ? { every } : {}),
  };
}

export function typeFacet(counts: ArrayLike<number>): Partial<Record<EmploymentType, number>> {
  const out: Partial<Record<EmploymentType, number>> = {};
  EMPLOYMENT_TYPES.forEach((value, i) => {
    const n = counts[i + 1]! + (HOURS.includes(i + 1) ? (counts[FULL_OR_PART] ?? 0) : 0);
    if (n > 0) out[value] = n;
  });
  return out;
}

export function roleFacet(counts: ArrayLike<number>): Partial<Record<WorkKind, number>> {
  const out: Partial<Record<WorkKind, number>> = {};
  for (const kind of WORK_KINDS) {
    const n = counts[kindCode(kind)]!;
    if (n > 0) out[kind] = n;
  }
  return out;
}

// A list of the whole world is in dollars when a fair share of its pay is: one country's register can hold more paid jobs
// than any other place, and its currency means nothing to the rest.
const USD_SHARE = 0.1;

function payByLevelOf(prep: Prepared, paidRows: readonly number[], world: boolean): PayByLevel {
  const { scan } = prep.data;
  const counted = paidRows.filter((row) => prep.payOdd[row] !== 1);
  const counts = currencyCounts(scan, counted);
  const [most] = counts;
  if (!most) return {};
  const dollars = world && counts.find(([code]) => currencyOfCode(code << 3) === "USD");
  const main = dollars && dollars[1] >= most[1] * USD_SHARE ? dollars : most;
  const currency = currencyOfCode(main[0] << 3)!;
  const perLevel: number[][] = Array.from({ length: 8 }, () => []);
  for (const row of counted)
    if (currencyPart(scan.payCode[row]!) === main[0])
      perLevel[prep.level[row]!]!.push(yearlyMid(scan, row));
  const out: PayByLevel = {};
  SENIORITIES.forEach((level, code) => {
    const list = perLevel[code]!;
    if (list.length >= PAY_MIN_N)
      out[level] = { median: middleOf(Float64Array.from(list)), currency, n: list.length };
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

// Rows read on each side of a page, so a job posted again in several places shows once (board.ts).
const WINDOW_ROWS = 20;
// As far as the last page goes.
const LIST_MAX = BOARD_MAX_PAGE * BOARD_PAGE_SIZE + WINDOW_ROWS;
export const TOP_CITIES = 80;
