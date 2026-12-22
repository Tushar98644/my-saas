import { sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { packedJobs } from "@/db/schema";
import type { WorkProfile } from "@/features/eligibility/lib/profile";
import { cityById } from "@/features/jobs/lib/geo/cities";
import type { ContentLang } from "@/i18n/languages";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { boardRange, FLAG, toMinutes } from "../store/codes";
import { companyIndex, companySlot, snapshotOf, type CompanyIndex } from "../companies/companies";
import { lookingForOf } from "./looking-for";
import { personFrom } from "./match";
import { indexWeights, poolCompanies, readStoredCounts } from "./match-index";
import { OCCUPATIONS } from "../job-titles";
import { poolQueryOf, withOccupation } from "./rank";
import {
  SHOWN_FOR_MS,
  listingRows,
  rowsOf,
  shownConditions,
  skillWeights,
  toFeedJob,
} from "../read/records";
import type {
  CompanyJobsResponse,
  JobFilters,
  JobMapResponse,
  LookingFor,
  MapPin,
  MatchedJob,
  MatchProfile,
} from "../types";
import { jobCity } from "../facts/job-city";
import { companyKey } from "../facts/visa";

type MapRequest = {
  profile: MatchProfile;
  filters: JobFilters;
  lookingFor: LookingFor | null;
  workProfile: WorkProfile | null;
  langs: readonly ContentLang[] | null;
  now: number;
};

const EMPTY: CompanyIndex = { byKey: new Map(), bySlot: new Map() };

// One pin per company and city: where its matching jobs are, else where most of its jobs are.
export async function mapCompanies(
  db: Db,
  request: MapRequest,
): Promise<Omit<JobMapResponse, "ok">> {
  const lookingFor = withOccupation(
    request.lookingFor ?? lookingForOf(request.profile, request.workProfile),
    request.profile.skills,
  );
  const person = personFrom(request.profile, lookingFor, OCCUPATIONS);
  const counts = await readStoredCounts(db);
  const weights = counts
    ? await indexWeights(db, counts).catch(() => skillWeights(db))
    : await skillWeights(db);
  const query = poolQueryOf(person, lookingFor, request.filters, weights, request.langs);
  const [pool, index] = await Promise.all([
    poolCompanies(db, query, counts, request.now),
    counts ? companyIndex(db, counts.builtAt).catch(() => EMPTY) : EMPTY,
  ]);
  const pins = new Map<string, MapPin>();
  let placed = 0;
  for (const row of pool.companies) {
    const facts = index.bySlot.get(companySlot(row));
    if (!facts) continue;
    const city = cityById(row.city) ?? cityById(facts.city);
    if (!city) continue;
    placed += row.roles;
    const key = `${companyKey(facts.name)}\u0000${city.id}`;
    const pin = pins.get(key);
    if (pin) {
      pin.roles += row.roles;
      continue;
    }
    const snapshot = snapshotOf(facts, request.now);
    pins.set(key, {
      name: facts.name,
      lat: city.lat,
      lng: city.lng,
      city: { name: city.name, country: city.country, admin: city.admin },
      roles: row.roles,
      total: facts.roles,
      hiring: snapshot.hiring,
    });
  }
  return { pins: [...pins.values()], openings: pool.openings, placed };
}

// The Free plan's map (owner, 2026-12-16: "show the map for whatever 5 jobs are open"): a pin per company and city
// for just the jobs it shows, from each job's first named city, so it costs no second search.
export function pinsForJobs(
  jobs: readonly Pick<MatchedJob, "company" | "location" | "employer">[],
): MapPin[] {
  const pins = new Map<string, MapPin>();
  for (const job of jobs) {
    const city = cityById(jobCity(job.location, ""));
    if (!city) continue;
    const key = `${companyKey(job.company)}\u0000${city.id}`;
    const pin = pins.get(key);
    if (pin) {
      pin.roles += 1;
      pin.total = Math.max(pin.total, pin.roles);
      continue;
    }
    pins.set(key, {
      name: job.company,
      lat: city.lat,
      lng: city.lng,
      city: { name: city.name, country: city.country, admin: city.admin },
      roles: 1,
      total: Math.max(1, job.employer?.roles ?? 1),
      hiring: job.employer?.hiring ?? true,
    });
  }
  return [...pins.values()];
}

export const COMPANY_JOBS_SHOWN = 50;

// A company's open jobs, newest first, and what Otto knows of it; null when it has none open.
export async function companyJobs(
  db: Db,
  name: string,
  now: number,
): Promise<Omit<CompanyJobsResponse, "ok"> | null> {
  const counts = await readStoredCounts(db);
  if (!counts) return null;
  const facts = (await companyIndex(db, counts.builtAt)).byKey.get(companyKey(name));
  if (!facts) return null;
  const ids: number[] = jobFilesOn() ? await fileCompanyJobs(facts.slots, now) : [];
  for (const slot of jobFilesOn() ? [] : facts.slots) {
    const [low, high] = boardRange(slot.board);
    // The board too, so the packed view reads only its parts.
    const rows = rowsOf<{ id: number | string }>(
      await db.execute(sql`
        select ${packedJobs.id} as id from ${packedJobs}
        where ${packedJobs.board} = ${slot.board}::int and ${packedJobs.id} between ${low} and ${high}
          and ${packedJobs.company} = ${slot.company} and ${shownConditions(now)}
          and (${packedJobs.flags} & ${FLAG.copy}) = 0
        order by least(${packedJobs.posted}, ${packedJobs.seen}) desc
        limit ${COMPANY_JOBS_SHOWN}::int
      `),
    );
    ids.push(...rows.map((row) => Number(row.id)));
  }
  const jobs = (await listingRows(db, ids))
    .sort((a, b) => Math.min(b.postedAt, b.firstSeenAt) - Math.min(a.postedAt, a.firstSeenAt))
    .slice(0, COMPANY_JOBS_SHOWN)
    .map(toFeedJob);
  return { company: snapshotOf(facts, now), jobs };
}

// companyJobs' ids from the job files' scan: each slot's shown openings, newest first.
async function fileCompanyJobs(
  slots: readonly { board: number; company: string }[],
  now: number,
): Promise<number[]> {
  const { scan } = await (await import("@/features/jobs/lib/files/read")).jobFiles();
  const fresh = toMinutes(now - SHOWN_FOR_MS);
  const ids: number[] = [];
  for (const slot of slots) {
    const found: { id: number; posted: number }[] = [];
    for (let i = 0; i < scan.n; i++) {
      if (scan.board[i] !== slot.board || scan.dicts.company[scan.company[i]!] !== slot.company)
        continue;
      const flags = scan.facts[i]!;
      if ((flags & (FLAG.evergreen | FLAG.copy)) !== 0 || scan.posted[i]! < fresh) continue;
      found.push({ id: scan.id[i]!, posted: scan.posted[i]! });
    }
    found.sort((a, b) => b.posted - a.posted);
    ids.push(...found.slice(0, COMPANY_JOBS_SHOWN).map((item) => item.id));
  }
  return ids;
}
