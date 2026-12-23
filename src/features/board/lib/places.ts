import type { Db } from "@/db/client";
import { logoOf } from "@/features/companies/lib/facts/logos";
import { COUNTRY_CODES } from "@/features/eligibility/lib/places";
import { cityById, citiesNamed, cityKey, type City } from "@/features/jobs/lib/geo/cities";
import { cityPhoto, type CityPhoto } from "@/features/jobs/lib/geo/city-photos";
import { toMinutes } from "@/features/jobs/lib/store/codes";
import { currencyOfCode, currencyPart } from "@/features/jobs/lib/facts/pay";
import { companySlug, plainName } from "@/features/jobs/lib/companies/public-pages";
import { DAY_MS } from "@/lib/time";
import { boardData } from "./data";
import { cityLabel } from "./display";
import { byJobs, WORK_KINDS, type WorkKind } from "./kinds";
import { currencyCounts, median, PAY_MIN_N, sortedYearly } from "./pay";
import { qRowsFor } from "./postings";
import type { PlacesQuery } from "./query";
import {
  preparedFor,
  roleFacet,
  roleRankOf,
  searchBoard,
  type BoardFacets,
  type Prepared,
} from "./search";

// The Map page (GET /api/board/places): where the board's open jobs are, city by city and country by country, for one
// search and its filters. A job posted in several cities counts once in each, so a city's number is its own.

export type PlaceCity = {
  id: number;
  // Its page's address (/map/<slug>) and the words that ask the board for it (`where`).
  slug: string;
  where: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  jobs: number;
  companies: number;
  week: number;
  remote: number;
  // Its usual yearly pay in the currency most of its jobs pay in, when PAY_MIN_N or more say.
  pay: { currency: string; median: number; n: number } | null;
  // What most of its jobs are, and those with a logo among the three companies with the most of them.
  roles: WorkKind[];
  top: { name: string; logo: string }[];
  photo: CityPhoto | null;
};
export type PlaceCountry = { code: string; jobs: number; companies: number; cities: number };
export type PlacesResponse = {
  total: number;
  // Cities with a job, of which `cities` lists the largest PLACES_MAX.
  inCities: number;
  cities: PlaceCity[];
  countries: PlaceCountry[];
  facets: BoardFacets;
};

export const PLACES_MAX = 300;
const TOP_COMPANIES = 3;
const TOP_ROLES = 2;

// "london", and "london-ca" or "portland-me" for the smaller places of the same name.
export function citySlug(city: City): string {
  const key = cityKey(city.name);
  const slug = key.replace(/ /g, "-");
  if (citiesNamed(key)[0]?.id === city.id) return slug;
  const area = /^[A-Z]{2}$/.test(city.admin) ? city.admin : city.country;
  return `${slug}-${area.toLowerCase()}`;
}

export function cityOfSlug(slug: string): City | null {
  const key = slug.replace(/-/g, " ");
  const plain = citiesNamed(key)[0];
  if (plain) return plain;
  const cut = key.lastIndexOf(" ");
  if (cut < 0) return null;
  const area = key.slice(cut + 1).toUpperCase();
  const named = citiesNamed(key.slice(0, cut));
  return (
    named.find((city) => city.admin === area && citySlug(city) === slug) ??
    named.find((city) => city.country === area && citySlug(city) === slug) ??
    null
  );
}

type Count = {
  rows: number[];
  companies: Map<number, number>;
  week: number;
  remote: number;
  kinds: number[];
  // The last listing counted here, so one posted twice in a city counts once.
  last: number;
};
const none = (): Count => ({
  rows: [],
  companies: new Map(),
  week: 0,
  remote: 0,
  kinds: new Array<number>(32).fill(0),
  last: -1,
});

export function placesOf(
  prep: Prepared,
  query: PlacesQuery,
  qRows: Uint8Array | null,
  now: number,
): PlacesResponse {
  const { scan } = prep.data;
  const result = searchBoard(prep, {
    query: { ...query, where: "", company: "", sort: "new", page: 1, companies: false, job: "" },
    qRows,
    where: null,
    now,
    rank: roleRankOf(query.q),
    every: true,
  });
  const weekCut = toMinutes(now - 7 * DAY_MS);
  const perCity = new Map<number, Count>();
  const perCountry = new Map<
    number,
    { jobs: number; last: number; companies: Set<number>; cities: Set<number> }
  >();
  for (const lead of result.every ?? []) {
    for (const row of [lead, ...(result.folded.get(lead) ?? [])]) {
      const id = scan.city[row]!;
      const city = id > 0 && prep.cityCountry[row]! >= 0 ? id : 0;
      const country = city ? prep.cityCountry[row]! : prep.country[row]!;
      const company = prep.companyOf[row]!;
      if (country >= 0) {
        let at = perCountry.get(country);
        if (!at)
          perCountry.set(
            country,
            (at = { jobs: 0, last: -1, companies: new Set(), cities: new Set() }),
          );
        if (at.last !== lead) at.jobs++;
        at.last = lead;
        if (company >= 0) at.companies.add(company);
        if (city) at.cities.add(city);
      }
      if (!city) continue;
      let at = perCity.get(city);
      if (!at) perCity.set(city, (at = none()));
      if (at.last === lead) continue;
      at.last = lead;
      at.rows.push(row);
      if (company >= 0) at.companies.set(company, (at.companies.get(company) ?? 0) + 1);
      if (scan.posted[row]! >= weekCut) at.week++;
      if (prep.workplace[row] === 1) at.remote++;
      at.kinds[prep.kind[row]!]!++;
    }
  }

  const cities = [...perCity]
    .sort((a, b) => b[1].rows.length - a[1].rows.length || a[0] - b[0])
    .slice(0, PLACES_MAX)
    .flatMap(([id, count]): PlaceCity[] => {
      const city = cityById(id);
      if (!city) return [];
      const kinds = roleFacet(count.kinds);
      const slug = citySlug(city);
      return [
        {
          id,
          slug,
          where: cityLabel(id) ?? city.name,
          name: city.name,
          country: city.country,
          lat: city.lat,
          lon: city.lng,
          jobs: count.rows.length,
          companies: count.companies.size,
          week: count.week,
          remote: count.remote,
          pay: usualPay(prep, count.rows),
          roles: WORK_KINDS.filter((kind) => kind !== "other" && kinds[kind])
            .sort(byJobs(kinds))
            .slice(0, TOP_ROLES),
          top: [...count.companies]
            .sort((a, b) => b[1] - a[1] || a[0] - b[0])
            .slice(0, TOP_COMPANIES)
            .flatMap(([company]) => {
              const name = plainName(prep.companyList[company]!.name);
              const logo = logoOf(companySlug(name) || null);
              return logo ? [{ name, logo }] : [];
            }),
          photo: cityPhoto(id),
        },
      ];
    });
  return {
    total: result.total,
    inCities: perCity.size,
    cities,
    countries: [...perCountry]
      .map(([at, count]) => ({
        code: COUNTRY_CODES[at]! as string,
        jobs: count.jobs,
        companies: count.companies.size,
        cities: count.cities.size,
      }))
      .sort((a, b) => b.jobs - a.jobs || (a.code < b.code ? -1 : 1)),
    facets: result.facets,
  };
}

function usualPay(prep: Prepared, rows: readonly number[]): PlaceCity["pay"] {
  const { scan } = prep.data;
  const paid = rows.filter((row) => scan.payCode[row] !== 0 && prep.payOdd[row] !== 1);
  const main = currencyCounts(scan, paid)[0];
  if (!main || main[1] < PAY_MIN_N) return null;
  const sorted = sortedYearly(
    scan,
    paid.filter((row) => currencyPart(scan.payCode[row]!) === main[0]),
  );
  return { currency: currencyOfCode(main[0] << 3)!, median: median(sorted), n: sorted.length };
}

export async function boardPlaces(
  db: Db,
  query: PlacesQuery,
  now = Date.now(),
): Promise<PlacesResponse> {
  const data = await boardData(db);
  return placesOf(preparedFor(data, now), query, await qRowsFor(data, query.q), now);
}
