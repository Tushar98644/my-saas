import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { jobBoards, packedJobs } from "@/db/schema";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { FLAG, familyCode, LEVEL_UNSTATED, levelCode, toMinutes } from "../store/codes";
import { readTitle } from "../job-titles";
import { DAY_MS } from "@/lib/time";
import {
  POST_CHECK_LIMITS,
  type PostCheck,
  type PostReading,
  type SkillShare,
  type YearsComparison,
} from "./post-check-types";
import { HIDDEN_SOURCE } from "../companies/public-search";
import { FACTS_SHIFT } from "../store/packs";
import { rowsOf, shownConditions, skillNames } from "../read/records";
import { minYearsOf, seniorityOf, skillsFamily } from "../match/roles";
import { findSkills } from "../match/skills";
import {
  LEVEL_SENIORITIES,
  LEVELS,
  ROLE_FAMILIES,
  type Level,
  type RoleFamily,
  type Seniority,
} from "../types";

export const PostCheckRequestSchema = z.object({
  title: z.string().trim().min(2).max(POST_CHECK_LIMITS.titleChars),
  post: z.string().max(POST_CHECK_LIMITS.postChars).default(""),
  family: z.enum(ROLE_FAMILIES).optional(),
  level: z.enum(LEVELS).optional(),
});

// What ingest reads from every post (normalize.ts), read the same way from the founder's own.
export type ReadPost = {
  family: RoleFamily | null;
  level: Level;
  minYears: number | null;
  skills: string[];
};

const MAX_YEARS = 20;

export function levelOf(seniority: Seniority): Level {
  return LEVELS.find((level) => LEVEL_SENIORITIES[level].includes(seniority)) ?? "mid";
}

export function readPost(title: string, post: string): ReadPost {
  const skills = findSkills(`${title}\n${post}`);
  return {
    family: readTitle(title).family ?? skillsFamily(skills),
    level: levelOf(seniorityOf(title)),
    minYears: minYearsOf(post),
    skills,
  };
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

// Open postings of one role family and level: how many, the years each asks (index 0 is none named), its most common skills.
export type SimilarPool = { total: number; years: number[]; skills: [string, number][] };

// "mid" takes the jobs with no stated level too, as levelOf reads a title that says none.
const levelCodes = (level: Level) => [
  ...LEVEL_SENIORITIES[level].map(levelCode),
  ...(level === "mid" ? [LEVEL_UNSTATED] : []),
];

// Read once a day per role family and level (the route's cachedForDay), so a slow first read is worth waiting for:
// at 3 s, a pool over 600K jobs could time out, and a failed read is never cached, so every check read it again.
const POOL_TIMEOUT = "10s";
const POOL_SKILLS = 40;

export async function similarPool(
  db: Db,
  family: RoleFamily,
  level: Level,
  now: number,
): Promise<SimilarPool> {
  if (jobFilesOn()) return fileSimilarPool(family, level, now);
  // Each job once, open and fresh, never a source whose terms bar passing its jobs on (public-search.ts).
  const where = and(
    shownConditions(now, POST_CHECK_LIMITS.days * DAY_MS),
    sql`(${packedJobs.flags} & ${sql.raw(String(FLAG.copy))}) = 0`,
    sql`${jobBoards.source} <> ${HIDDEN_SOURCE}`,
    eq(packedJobs.family, familyCode(family)),
    inArray(packedJobs.level, levelCodes(level)),
  );
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local statement_timeout = ${sql.raw(`'${POOL_TIMEOUT}'`)}`);
    const asked = rowsOf<{ years: number; n: number }>(
      await tx.execute(sql`
        select ${packedJobs.minYears} as years, count(*)::int as n
        from ${packedJobs}
        join ${jobBoards} on ${jobBoards.id} = ${packedJobs.board}
        where ${where}
        group by 1
      `),
    );
    const common = rowsOf<{ sid: number; n: number }>(
      await tx.execute(sql`
        select k.sid as sid, count(*)::int as n
        from ${packedJobs}
        join ${jobBoards} on ${jobBoards.id} = ${packedJobs.board}
        cross join lateral unnest(${packedJobs.skills}) as k(sid)
        where ${where}
        group by k.sid
        order by n desc, k.sid
        limit ${POOL_SKILLS}::int
      `),
    );
    const names = await skillNames(
      tx,
      common.map((row) => Number(row.sid)),
    );
    const years = Array.from({ length: MAX_YEARS + 1 }, () => 0);
    for (const row of asked)
      years[Math.min(Math.max(Number(row.years), 0), MAX_YEARS)]! += Number(row.n);
    const total = sum(years);
    const skills = common.flatMap((row): [string, number][] => {
      const name = names.get(Number(row.sid));
      return name ? [[name, Number(row.n)]] : [];
    });
    return { total, years, skills };
  });
}

// similarPool over the job files' scan (src/features/jobs/lib/files): the same counts.
async function fileSimilarPool(
  family: RoleFamily,
  level: Level,
  now: number,
): Promise<SimilarPool> {
  const run = await (await import("@/features/jobs/lib/files/read")).jobFiles();
  const { scan } = run;
  const fresh = toMinutes(now - POST_CHECK_LIMITS.days * DAY_MS);
  const familyWanted = familyCode(family);
  const levels = new Set(levelCodes(level));
  const years = Array.from({ length: MAX_YEARS + 1 }, () => 0);
  const counts = new Map<number, number>();
  for (let i = 0; i < scan.n; i++) {
    const facts = scan.facts[i]!;
    if ((facts & (FLAG.evergreen | FLAG.copy)) !== 0 || scan.posted[i]! < fresh) continue;
    if (((facts >> FACTS_SHIFT.family) & 31) !== familyWanted) continue;
    if (!levels.has((facts >> FACTS_SHIFT.level) & 7)) continue;
    if (run.boards.get(scan.board[i]!)?.source === HIDDEN_SOURCE) continue;
    years[Math.min((facts >> FACTS_SHIFT.minYears) & 31, MAX_YEARS)]! += 1;
    for (let k = scan.skillAt[i]!; k < scan.skillAt[i + 1]!; k++)
      counts.set(scan.skills[k]!, (counts.get(scan.skills[k]!) ?? 0) + 1);
  }
  const skills = [...counts]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, POOL_SKILLS)
    .flatMap(([sid, n]): [string, number][] => {
      const name = run.skillNames.get(sid);
      return name ? [[name, n]] : [];
    });
  return { total: sum(years), years, skills };
}

// The lower middle of the asks from 1 year up, as Postgres's percentile_disc(0.5) picks it.
function medianYears(years: readonly number[], naming: number): number {
  let seen = 0;
  for (let at = 1; at < years.length; at++) {
    seen += years[at]!;
    if (seen * 2 >= naming) return at;
  }
  return years.length - 1;
}

export function compareYears(
  years: readonly number[],
  asked: number | null,
  min: number = POST_CHECK_LIMITS.minSimilar,
): YearsComparison | null {
  const counted = sum(years);
  if (counted < min) return null;
  const share = (n: number) => Math.round((100 * n) / counted);
  const from = (low: number, high = years.length - 1) => sum(years.slice(low, high + 1));
  const naming = counted - (years[0] ?? 0);
  return {
    naming: share(naming),
    median: naming >= min ? medianYears(years, naming) : null,
    buckets: {
      upToOne: share(from(0, 1)),
      two: share(from(2, 2)),
      threeToFour: share(from(3, 4)),
      fivePlus: share(from(5)),
    },
    atLeastAsked: asked === null ? null : share(from(Math.min(asked, MAX_YEARS))),
  };
}

export function compareSkills(
  pool: Pick<SimilarPool, "total" | "skills">,
  named: readonly string[],
): SkillShare[] {
  const own = new Set(named.map((name) => name.toLowerCase()));
  return pool.skills
    .map(([name, n]) => ({
      name,
      share: Math.round((100 * n) / pool.total),
      named: own.has(name.toLowerCase()),
    }))
    .filter((skill) => skill.share >= POST_CHECK_LIMITS.minSkillShare)
    .slice(0, POST_CHECK_LIMITS.commonSkills);
}

export function comparePost(
  read: ReadPost,
  family: RoleFamily,
  level: Level,
  pool: SimilarPool,
  min: number = POST_CHECK_LIMITS.minSimilar,
): PostCheck {
  if (pool.total < min) return { family, level, similar: null, years: null, skills: [] };
  return {
    family,
    level,
    similar: pool.total,
    years: compareYears(pool.years, read.minYears, min),
    skills: compareSkills(pool, read.skills),
  };
}

export function readingOf(read: ReadPost): PostReading {
  return {
    family: read.family,
    level: read.level,
    asked: read.minYears,
    skills: read.skills.length,
  };
}
