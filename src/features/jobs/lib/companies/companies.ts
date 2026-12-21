import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { companies, jobBoards } from "@/db/schema";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { cityById } from "@/features/jobs/lib/geo/cities";
import { DAY_MS } from "@/lib/time";
import { fromMinutes, toMinutes } from "../store/codes";
import { careersUrl } from "../read/careers";
import { rowsOf } from "../read/records";
import type { CompanySnapshot, JobSourceId } from "../types";
import { companyKey } from "../facts/visa";

// A company counts as hiring now when it posted a job this recently.
const HIRING_DAYS = 14;
const HYBRID = /\bhybrid\b/i;
const CHUNK = 500;

export type CompanyMember = {
  board: number;
  company: string;
  city: number;
  location: string;
  remote: boolean;
  lead: boolean;
  // Minutes since 1970.
  newest: number;
};

type CompanyRow = typeof companies.$inferInsert & {
  city: number;
  remote: number;
  hybrid: number;
};

type Tally = {
  slots: Map<string, { board: number; company: string }>;
  names: Map<string, number>;
  cities: Map<number, number>;
  roles: number;
  remote: number;
  hybrid: number;
  newest: number;
};

const slotOf = (row: { board: number; company: string }) => `${row.board}\u0000${row.company}`;

function most<T>(counts: ReadonlyMap<T, number>, fallback: T): T {
  let best = fallback;
  let top = 0;
  for (const [value, n] of counts) {
    if (n > top) {
      best = value;
      top = n;
    }
  }
  return best;
}

// One board's jobs under one stored name, tallied by the database (match-index.ts): every job counts toward its
// name, cities and newest; only openings' leads count as roles, remote or hybrid. cities: its most common
// named cities, [GeoNames id, jobs], the most first (a few are enough to find a company's most common city).
export type CompanySlot = {
  board: number;
  company: string;
  jobs: number;
  roles: number;
  remote: number;
  hybrid: number;
  // Minutes since 1970.
  newest: number;
  cities: readonly (readonly [number, number])[];
};

// One row per board and stored company name, each carrying its whole company's facts.
export function buildCompanies(
  members: readonly CompanyMember[],
  boardNames: ReadonlyMap<number, string>,
): CompanyRow[] {
  return buildCompaniesFromSlots(
    members.map((member) => {
      const lead = member.lead ? 1 : 0;
      return {
        board: member.board,
        company: member.company,
        jobs: 1,
        roles: lead,
        remote: lead && member.remote ? 1 : 0,
        hybrid: lead && !member.remote && HYBRID.test(member.location) ? 1 : 0,
        newest: member.newest,
        cities: member.city > 0 ? [[member.city, 1] as const] : [],
      };
    }),
    boardNames,
  );
}

export function buildCompaniesFromSlots(
  slots: readonly CompanySlot[],
  boardNames: ReadonlyMap<number, string>,
): CompanyRow[] {
  const tallies = new Map<string, Tally>();
  for (const slot of slots) {
    const name = (slot.company || boardNames.get(slot.board) || "").trim();
    const key = companyKey(name);
    if (!key) continue;
    let tally = tallies.get(key);
    if (!tally) {
      tally = {
        slots: new Map(),
        names: new Map(),
        cities: new Map(),
        roles: 0,
        remote: 0,
        hybrid: 0,
        newest: 0,
      };
      tallies.set(key, tally);
    }
    tally.slots.set(slotOf(slot), { board: slot.board, company: slot.company });
    tally.names.set(name, (tally.names.get(name) ?? 0) + slot.jobs);
    for (const [city, n] of slot.cities)
      if (city > 0) tally.cities.set(city, (tally.cities.get(city) ?? 0) + n);
    tally.newest = Math.max(tally.newest, slot.newest);
    tally.roles += slot.roles;
    tally.remote += slot.remote;
    tally.hybrid += slot.hybrid;
  }
  const rows: CompanyRow[] = [];
  for (const tally of tallies.values()) {
    if (tally.roles === 0) continue;
    const name = most(tally.names, "");
    const city = most(tally.cities, 0);
    for (const slot of tally.slots.values()) {
      rows.push({
        ...slot,
        name,
        city,
        roles: tally.roles,
        remote: tally.remote,
        hybrid: tally.hybrid,
        newest: tally.newest,
      });
    }
  }
  return rows;
}

// Writes only rows that changed and deletes companies with no open job left; returns how many it touched. The
// database compares the rows and sends back only those it changed: reading the whole table first sent about
// 60 bytes a company every build.
export async function writeCompanies(db: Db, rows: readonly CompanyRow[]): Promise<number> {
  let written = 0;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const done = await db
      .insert(companies)
      .values(rows.slice(i, i + CHUNK))
      .onConflictDoUpdate({
        target: [companies.board, companies.company],
        set: {
          name: sql`excluded.name`,
          city: sql`excluded.city`,
          roles: sql`excluded.roles`,
          remote: sql`excluded.remote`,
          hybrid: sql`excluded.hybrid`,
          newest: sql`excluded.newest`,
        },
        setWhere: sql`(${companies.name}, ${companies.city}, ${companies.roles}, ${companies.remote},
          ${companies.hybrid}, ${companies.newest}) is distinct from
          (excluded.name, excluded.city, excluded.roles, excluded.remote, excluded.hybrid, excluded.newest)`,
      })
      .returning({ board: companies.board });
    written += done.length;
  }
  // Every kept slot as one JSON value, so a big list never runs into the statement's parameter limit.
  const keep = JSON.stringify(rows.map((row) => [row.board, row.company]));
  const gone = await db.execute(sql`delete from ${companies}
    where (${companies.board}, ${companies.company}) not in (
      select (k->>0)::integer, k->>1 from jsonb_array_elements(${keep}::jsonb) as k)
    returning 1 as one`);
  return written + rowsOf<{ one: number }>(gone).length;
}

type CompanyFacts = {
  name: string;
  city: number;
  roles: number;
  remote: number;
  hybrid: number;
  newest: number;
  careers: string | null;
  slots: { board: number; company: string }[];
};

// Every company by its name's key (visa.ts companyKey) and by each board and stored name it has.
export type CompanyIndex = {
  byKey: Map<string, CompanyFacts>;
  bySlot: Map<string, CompanyFacts>;
};

let cached: { builtAt: number; index: CompanyIndex } | null = null;

export const companySlot = slotOf;

// Read once per match index build.
export async function companyIndex(db: Db, builtAt: number): Promise<CompanyIndex> {
  if (cached?.builtAt === builtAt) return cached.index;
  const rows = jobFilesOn()
    ? await fileCompanies()
    : await db
        .select({
          board: companies.board,
          company: companies.company,
          name: companies.name,
          city: companies.city,
          roles: companies.roles,
          remote: companies.remote,
          hybrid: companies.hybrid,
          newest: companies.newest,
          source: jobBoards.source,
          token: jobBoards.token,
        })
        .from(companies)
        .innerJoin(jobBoards, eq(jobBoards.id, companies.board));
  const byKey = new Map<string, CompanyFacts>();
  const bySlot = new Map<string, CompanyFacts>();
  for (const row of rows) {
    const key = companyKey(row.name);
    const careers = careersUrl(row.source as JobSourceId, row.token);
    let facts = byKey.get(key);
    if (facts) {
      facts.slots.push({ board: row.board, company: row.company });
      facts.careers ??= careers;
    } else {
      facts = {
        name: row.name,
        city: row.city,
        roles: row.roles,
        remote: row.remote,
        hybrid: row.hybrid,
        newest: fromMinutes(row.newest),
        careers,
        slots: [{ board: row.board, company: row.company }],
      };
      byKey.set(key, facts);
    }
    bySlot.set(slotOf(row), facts);
  }
  const index = { byKey, bySlot };
  cached = { builtAt, index };
  return index;
}

// companyIndex's rows from the job files' meta (src/features/jobs/lib/files).
async function fileCompanies() {
  const run = await (await import("@/features/jobs/lib/files/read")).jobRun();
  return run.meta.companies.flatMap(
    ([board, company, name, city, roles, remote, hybrid, newest]) => {
      const info = run.boards.get(board);
      return info
        ? [
            {
              board,
              company,
              name,
              city,
              roles,
              remote,
              hybrid,
              newest,
              source: info.source,
              token: info.token,
            },
          ]
        : [];
    },
  );
}

export const hiringSince = (now: number) => toMinutes(now - HIRING_DAYS * DAY_MS);

export function snapshotOf(facts: CompanyFacts, now: number): CompanySnapshot {
  const city = cityById(facts.city);
  return {
    name: facts.name,
    roles: facts.roles,
    remote: facts.remote,
    hybrid: facts.hybrid,
    hiring: facts.newest >= now - HIRING_DAYS * DAY_MS,
    city: city ? { name: city.name, country: city.country, admin: city.admin } : null,
    careers: facts.careers,
  };
}
