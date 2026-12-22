import { and, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { jobBoards, packedJobs } from "@/db/schema";
import { cityById } from "@/features/jobs/lib/geo/cities";
import { familyOf, seniorityOf, toMinutes } from "../store/codes";
import {
  FROM,
  mergeNamed,
  NAME,
  POSTED,
  publicConditions,
  REMOTE,
  type Tally,
  withTimeout,
} from "./public-pages";
import { rowsOf } from "../read/records";
import { SENIORITIES, type RoleFamily, type Seniority } from "../types";

// The public /startup-hiring-report: startup jobs against every other company's, from the same rows the job pages show.
export const REPORT_LIMITS = {
  companies: 25,
  cities: 15,
  countries: 15,
  newDays: 7,
} as const;

const DAY_MS = 24 * 60 * 60 * 1_000;

export type ReportSide = {
  total: number;
  companies: number;
  remote: number;
  // Posted or first read in the last REPORT_LIMITS.newDays days.
  newWeek: number;
  // Jobs whose location names a city, the base of the city and country tables.
  withCity: number;
  families: Tally<RoleFamily>[];
  levels: Tally<Seniority>[];
};

export type HiringReport = {
  // Boards on the startup list, open jobs or not.
  boards: number;
  startups: ReportSide & { yc: number; ycCompanies: number };
  others: ReportSide;
  // view: it has no page of its own, so it is linked to the board's view (public-pages-load.ts).
  companies: { name: string; slug: string; yc: string | null; n: number; view?: true }[];
  cities: Tally<number>[];
  // ISO 3166 codes.
  countries: Tally<string>[];
};

const emptySide = (): ReportSide => ({
  total: 0,
  companies: 0,
  remote: 0,
  newWeek: 0,
  withCity: 0,
  families: [],
  levels: [],
});

const byCount = <K>(a: Tally<K>, b: Tally<K>) => b.n - a.n;

// Every city's startup jobs, the most first, and the same summed by country.
export function placeTallies(rows: readonly Tally<number>[]): {
  cities: Tally<number>[];
  countries: Tally<string>[];
} {
  const countries = new Map<string, number>();
  const cities: Tally<number>[] = [];
  for (const row of rows) {
    const city = cityById(row.key);
    if (!city) continue;
    cities.push(row);
    countries.set(city.country, (countries.get(city.country) ?? 0) + row.n);
  }
  return {
    cities: cities.sort((a, b) => b.n - a.n || a.key - b.key).slice(0, REPORT_LIMITS.cities),
    countries: [...countries]
      .map(([key, n]) => ({ key, n }))
      .sort((a, b) => b.n - a.n || a.key.localeCompare(b.key))
      .slice(0, REPORT_LIMITS.countries),
  };
}

export async function hiringReport(db: Db, now: number): Promise<HiringReport> {
  const where = and(...publicConditions(now)) as SQL;
  const startup = sql`${jobBoards.startup}`;
  const isYc = sql`coalesce(${jobBoards.yc}, '') <> ''`;
  const fresh = toMinutes(now - REPORT_LIMITS.newDays * DAY_MS);
  return withTimeout(db, async (tx) => {
    const totals = rowsOf<{
      startup: boolean;
      total: number;
      companies: number;
      remote: number;
      yc: number;
      yc_companies: number;
      new_week: number;
      with_city: number;
    }>(
      await tx.execute(sql`
        select ${startup} as startup, count(*)::int as total,
          count(distinct ${NAME})::int as companies,
          (count(*) filter (where ${REMOTE}))::int as remote,
          (count(*) filter (where ${isYc}))::int as yc,
          (count(distinct ${NAME}) filter (where ${isYc}))::int as yc_companies,
          (count(*) filter (where ${POSTED} >= ${fresh}))::int as new_week,
          (count(*) filter (where ${packedJobs.city} > 0))::int as with_city
        ${FROM}
        where ${where}
        group by 1
      `),
    );
    const families = rowsOf<{ startup: boolean; family: number; n: number }>(
      await tx.execute(sql`
        select ${startup} as startup, ${packedJobs.family} as family, count(*)::int as n
        ${FROM}
        where ${where} and ${packedJobs.family} > 0
        group by 1, 2
      `),
    );
    const levels = rowsOf<{ startup: boolean; level: number; n: number }>(
      await tx.execute(sql`
        select ${startup} as startup, ${packedJobs.level} as level, count(*)::int as n
        ${FROM}
        where ${where}
        group by 1, 2
      `),
    );
    const named = rowsOf<{ name: string; yc: string | null; n: number }>(
      await tx.execute(sql`
        select ${NAME} as name, max(${jobBoards.yc}) as yc, count(*)::int as n
        ${FROM}
        where ${where} and ${startup}
        group by 1 order by 3 desc, 1
        limit ${REPORT_LIMITS.companies * 3}::int
      `),
    );
    const places = rowsOf<{ city: number; n: number }>(
      await tx.execute(sql`
        select ${packedJobs.city} as city, count(*)::int as n
        ${FROM}
        where ${where} and ${startup} and ${packedJobs.city} > 0
        group by 1
      `),
    );

    const [boards] = rowsOf<{ n: number }>(
      await tx.execute(sql`select count(*)::int as n from ${jobBoards} where ${jobBoards.startup}`),
    );

    const sides = { startups: emptySide(), others: emptySide() };
    const side = (isStartup: boolean) => (isStartup ? sides.startups : sides.others);
    let yc = 0;
    let ycCompanies = 0;
    for (const row of totals) {
      Object.assign(side(Boolean(row.startup)), {
        total: Number(row.total),
        companies: Number(row.companies),
        remote: Number(row.remote),
        newWeek: Number(row.new_week),
        withCity: Number(row.with_city),
      });
      if (row.startup) {
        yc = Number(row.yc);
        ycCompanies = Number(row.yc_companies);
      }
    }
    for (const row of families) {
      const family = familyOf(Number(row.family));
      if (family) side(Boolean(row.startup)).families.push({ key: family, n: Number(row.n) });
    }
    for (const row of levels) {
      const level = seniorityOf(Number(row.level));
      if (!level) continue;
      const list = side(Boolean(row.startup)).levels;
      const found = list.find((tally) => tally.key === level);
      if (found) found.n += Number(row.n);
      else list.push({ key: level, n: Number(row.n) });
    }
    for (const one of [sides.startups, sides.others]) {
      one.families.sort(byCount);
      one.levels.sort((a, b) => SENIORITIES.indexOf(a.key) - SENIORITIES.indexOf(b.key));
    }
    return {
      boards: Number(boards?.n ?? 0),
      startups: { ...sides.startups, yc, ycCompanies },
      others: sides.others,
      companies: mergeNamed(named).slice(0, REPORT_LIMITS.companies),
      ...placeTallies(places.map((row) => ({ key: Number(row.city), n: Number(row.n) }))),
    };
  });
}
