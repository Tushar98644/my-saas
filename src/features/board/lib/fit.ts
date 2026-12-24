import { hasProTools, type PlanId } from "@/config/plans";
import type { Db } from "@/db/client";
import { together, type RowsOf } from "@/db/together";
import type { Locale } from "@/i18n/config";
import type { MeResponse } from "@/lib/api/types";
import { loadMessages } from "@/i18n/messages";
import { knownTimeZone } from "@/lib/day-start";
import { settingsPart } from "@/features/account/lib/settings";
import type { AccountId } from "@/features/auth/lib/session";
import { workProfileOf } from "@/features/eligibility/lib/records";
import {
  familyOf,
  listingIdOf,
  matchLevel,
  publicJobId,
  unpackOccupation,
} from "@/features/jobs/lib/store/codes";
import { freeMatchesLeft } from "@/features/jobs/lib/match/free-matches";
import { jobLangsFor } from "@/features/jobs/lib/match/job-langs";
import { lookingForOf, titleFits } from "@/features/jobs/lib/match/looking-for";
import {
  KIND,
  kindOf,
  matchJob,
  personFrom,
  unmatched,
  type MatchableJob,
  type MatchPerson,
} from "@/features/jobs/lib/match/match";
import { OCCUPATIONS, occupationOf, readJob } from "@/features/jobs/lib/job-titles";
import {
  levelFactor,
  levelGap,
  ORDER_LIMITS,
  SCORE_LIMITS,
  SCORE_WEIGHTS,
  skillPart,
  zoneFactor,
} from "@/features/jobs/lib/match/order";
import { FACTS_SHIFT } from "@/features/jobs/lib/store/packs";
import { matchProfileOf } from "@/features/jobs/lib/match/profile";
import { rankJobs, withOccupation } from "@/features/jobs/lib/match/rank";
import { DEFAULT_SKILL_WEIGHT, readSkills } from "@/features/jobs/lib/read/records";
import {
  DEFAULT_FILTERS,
  SENIORITIES,
  type LookingFor,
  type MatchLabel,
} from "@/features/jobs/lib/types";
import { rankingReads } from "@/features/jobs/lib/match/known";
import { defaultResumeOf, defaultResumePart } from "@/features/notifications/lib/weekly-jobs";
import { DAY_MS } from "@/lib/time";
import { boardJobById, jobsOfRows, type BoardJob } from "./board";
import { qRowsFor } from "./postings";
import type { ScanData } from "@/features/jobs/lib/files/format";
import type { BoardPart } from "./board-file";
import { boardData } from "./data";
import { displayTitle } from "./display";
import { BOARD_PAGE_SIZE, canonicalQuery, type BoardQuery } from "./query";
import { understand } from "./understand";
import { preparedFor, roleRankOf, searchBoard, whereTest, type Prepared } from "./search";

// Recency and place are left out: they rank a list, they don't say how well a job fits.

export const FIT_MAX_IDS = 20;
const MISSING_SHOWN = 2;

export type BoardFit = {
  id: string;
  score: number;
  label: MatchLabel | null;
  reason: string;
  found: string[];
  missing: string[];
  notes: string[];
};

export type BoardFitResponse = {
  hasResume: boolean;
  // Free: fits holds only today's best matches; every other job's score stays on the server.
  locked: boolean;
  fits: BoardFit[];
  saved?: string[];
};
export type BoardFitAndMe = { fit: BoardFitResponse | null; me: Omit<MeResponse, "ok"> };

export type BoardBestResponse = BoardFitResponse & {
  jobs: BoardJob[];
  page: number;
  pages: number;
  more: number;
  search?: { total: number; ranked: number };
};

const FIT_WEIGHT = SCORE_WEIGHTS.role + SCORE_WEIGHTS.skills + SCORE_WEIGHTS.level;

export function fitReason(found: readonly string[], keywords: readonly string[], fallback: string) {
  if (keywords.length === 0) return fallback;
  const missing = keywords.filter((skill) => !found.includes(skill));
  const head = `Matches ${found.length} of ${keywords.length} ${keywords.length === 1 ? "skill" : "skills"}`;
  if (missing.length === 0) return head;
  const more = missing.length > MISSING_SHOWN ? ` and ${missing.length - MISSING_SHOWN} more` : "";
  return `${head}; missing ${missing.slice(0, MISSING_SHOWN).join(", ")}${more}`;
}

export function jobFit(
  person: MatchPerson,
  lookingFor: Pick<LookingFor, "title">,
  job: { id: string; title: string; keywords: string[]; level: number; minYears: number },
  weight: (skill: string) => number,
): BoardFit {
  const read = readJob(job.title, job.keywords);
  const occupation = occupationOf(read.occupation);
  const facts: MatchableJob = {
    title: job.title,
    keywords: job.keywords,
    seniority: SENIORITIES[job.level] ?? null,
    minYears: job.minYears > 0 ? job.minYears : null,
    family: read.family,
    occupation: occupation?.code ?? null,
    occupationName: occupation?.name ?? null,
    zone: occupation?.zone ?? null,
  };
  const match = matchJob(person, facts) ?? unmatched(facts);
  const kind = kindOf(person, facts).weight;
  const role = Math.min(
    1,
    kind * (lookingFor.title && titleFits(job.title, lookingFor.title) ? ORDER_LIMITS.titleFit : 1),
  );
  const skills = skillPart(match, job.keywords, weight);
  const level =
    levelFactor(levelGap(person.seniority, facts.seniority)) * zoneFactor(person, facts);
  const raw =
    (SCORE_WEIGHTS.role * role + SCORE_WEIGHTS.skills * skills + SCORE_WEIGHTS.level * level) /
    FIT_WEIGHT;
  return {
    id: job.id,
    score: Math.max(0, Math.min(100, Math.round(raw * 100))),
    label: match.label,
    reason: fitReason(match.found, job.keywords, match.reason),
    found: match.found,
    missing: match.missing,
    notes: match.notes,
  };
}

function jobOfRow(prep: Prepared, row: number, id: string, title: string) {
  const { scan, skillNames } = prep.data;
  const keywords: string[] = [];
  for (let k = scan.skillAt[row]!; k < scan.skillAt[row + 1]!; k++) {
    const name = skillNames.get(scan.skills[k]!);
    if (name && !keywords.includes(name)) keywords.push(name);
  }
  return {
    id,
    title,
    keywords,
    level: prep.level[row]!,
    minYears: (scan.facts[row]! >> FACTS_SHIFT.minYears) & 31,
  };
}

export const FIT_RANKED = 400;
const SKILL_IDS = 1 << 16;

// From the scan's own codes, so only the small lift for a title that says the role is missing.
function quickFit(prep: Prepared, person: MatchPerson, weight: (skill: string) => number) {
  const { scan, skillNames } = prep.data;
  // A skill's id fits the scan's 16 bits, so what is known of a skill lies at its id.
  const read = new Uint8Array(SKILL_IDS);
  const has = new Uint8Array(SKILL_IDS);
  const weights = new Float64Array(SKILL_IDS);
  const readSkill = (id: number) => {
    const name = skillNames.get(id);
    weights[id] = name ? weight(name) : 0;
    has[id] = name && person.skills.has(name) ? 1 : 0;
    read[id] = 1;
  };
  type Role = { kind: number; zone: number };
  const roles = new Map<number, (Role | undefined)[]>();
  const roleOf = (occ: number, family: number) => {
    let families = roles.get(occ);
    if (!families) roles.set(occ, (families = []));
    let known = families[family];
    if (!known) {
      const occupation = occupationOf(unpackOccupation(occ));
      const facts = { title: "", family: familyOf(family), occupation: occupation?.code ?? null };
      known = {
        kind: kindOf(person, facts).weight,
        zone: zoneFactor(person, { ...facts, zone: occupation?.zone ?? null }),
      };
      families[family] = known;
    }
    return known;
  };
  const levels = SENIORITIES.map((level) => levelFactor(levelGap(person.seniority, level)));
  // Looked up at the first row: a board from its own files opens each column when it is asked for.
  let columns: Pick<ScanData, "occ" | "facts" | "skillAt"> | null = null;
  let ids: Uint16Array | null = null;
  let levelOf: Uint8Array | null = null;
  return (row: number): number => {
    columns ??= { occ: scan.occ, facts: scan.facts, skillAt: scan.skillAt };
    const role = roleOf(columns.occ[row]!, (columns.facts[row]! >> FACTS_SHIFT.family) & 31);
    const { skillAt } = columns;
    let asked = 0;
    let found = 0;
    let count = 0;
    for (let k = skillAt[row]!; k < skillAt[row + 1]!; k++) {
      const id = (ids ??= scan.skills)[k]!;
      if (read[id] === 0) readSkill(id);
      asked += weights[id]!;
      if (has[id] === 0) continue;
      found += weights[id]!;
      count++;
    }
    if (role.kind < KIND.same && count < 2) found = 0;
    const coverage = asked === 0 ? 0 : found / asked;
    const skillScore = 0.5 * coverage + 0.5 * Math.min(1, found / SCORE_LIMITS.skillsFull);
    levelOf ??= prep.level;
    return (
      SCORE_WEIGHTS.role * Math.min(1, role.kind) +
      SCORE_WEIGHTS.skills * skillScore +
      SCORE_WEIGHTS.level * (levels[matchLevel(levelOf[row]!)] ?? 1) * role.zone
    );
  };
}

// The order of a whole sort, but only rows that can be among the first k are sorted.
export function closestRows(rows: readonly number[], score: (row: number) => number, k: number) {
  const n = rows.length;
  const scores = new Float64Array(n);
  let unsure = k < 1;
  for (let i = 0; i < n; i++) {
    scores[i] = score(rows[i]!);
    if (Number.isNaN(scores[i])) unsure = true;
  }
  let near: number[] = [];
  if (unsure || n <= k) near = Array.from(rows, (_, i) => i);
  else {
    const least = scores.slice().sort()[n - k]!;
    const ties: number[] = [];
    for (let i = 0; i < n; i++) {
      if (scores[i]! > least) near.push(i);
      else if (scores[i] === least && ties.length < k) ties.push(i);
    }
    near = near.concat(ties);
  }
  return near
    .sort((a, b) => scores[b]! - scores[a]! || a - b)
    .slice(0, k)
    .map((i) => rows[i]!);
}

export const narrows = (query: BoardQuery): boolean =>
  canonicalQuery({ ...query, page: 1, sort: "new", companies: false, job: "" }) !== "";

type Reader = { id: string; plan: PlanId };
type Ask = {
  timeZone?: string | null;
  locale?: Locale;
  now?: number;
  defer?: (write: () => Promise<void>) => void;
  rows?: FitRows;
};

export const fitReads = (id: AccountId) => ({
  resume: defaultResumePart(id),
  settings: settingsPart(id),
  ...rankingReads(id),
});
type FitRows = RowsOf<ReturnType<typeof fitReads>>;

async function personOf(db: Db, userId: string, ask: Ask, now: number) {
  const rows = ask.rows ?? (await together(db, fitReads(userId)));
  const resume = defaultResumeOf(rows.resume);
  const work = workProfileOf(rows.settings[0] ?? null);
  if (!resume) return null;
  const profile = matchProfileOf(resume, Math.floor(now / DAY_MS) * DAY_MS);
  const lookingFor = lookingForOf(profile, work.profile, work.lookingFor);
  return { rows, profile, work, lookingFor };
}
type Known = NonNullable<Awaited<ReturnType<typeof personOf>>>;

async function readerOf(db: Db, known: Known, now: number, parts?: readonly BoardPart[]) {
  const [data, skills] = await Promise.all([
    boardData(db, parts),
    readSkills(db).catch(() => null),
  ]);
  const lookingFor = withOccupation(known.lookingFor, known.profile.skills);
  const person = personFrom(known.profile, lookingFor, OCCUPATIONS);
  const weight = (skill: string) => skills?.weights.get(skill) ?? DEFAULT_SKILL_WEIGHT;
  return { data, lookingFor, person, weight, prep: preparedFor(data, now) };
}

const FIT_PARTS: BoardPart[] = ["id", "byId", "blocks", "level", "facts", "skillAt", "skills"];

async function fitsOf(db: Db, known: Known, publicIds: readonly string[], now: number) {
  if (publicIds.length === 0) return [];
  const { data, lookingFor, person, weight, prep } = await readerOf(db, known, now, FIT_PARTS);
  const wanted = publicIds.flatMap((publicId) => {
    const id = listingIdOf(publicId);
    if (id === null) return [];
    const row = data.rowOf(id);
    return row >= 0 && prep.shown[row] === 1 ? [{ id, row }] : [];
  });
  const cards = wanted.length > 0 ? await data.cards(wanted.map(({ row }) => row)) : new Map();
  return wanted.flatMap(({ id, row }) => {
    const card = cards.get(row);
    if (!card) return [];
    const job = jobOfRow(prep, row, publicJobId(id), displayTitle(card.title));
    return [jobFit(person, lookingFor, job, weight)];
  });
}

async function matchesOf(db: Db, user: Reader, known: Known, page: number, ask: Ask, now: number) {
  const free = !hasProTools(user.plan);
  const locale = ask.locale ?? "en";
  const ranked = await rankJobs(db, {
    userId: user.id,
    view: "matches",
    profile: known.profile,
    filters: { ...DEFAULT_FILTERS, remote: known.lookingFor.remote },
    page: free ? 1 : page,
    workProfile: free ? null : known.work.profile,
    lookingFor: known.lookingFor,
    deviceTimeZone: knownTimeZone(ask.timeZone),
    now,
    free,
    cache: true,
    known: known.rows,
    defer: ask.defer,
    langs: jobLangsFor(known.lookingFor.langs, locale),
    copy: { words: await loadMessages(locale, "matchReasons"), locale },
  });
  if (!free) return { ranked, jobs: ranked.jobs };
  const { left } = freeMatchesLeft(known.rows.passes, ask.timeZone, now);
  return { ranked, jobs: ranked.jobs.slice(0, left) };
}

// hasResume false: no resume yet. Free gets only the ones among today's matches.
export async function boardFit(
  db: Db,
  user: Reader,
  publicIds: readonly string[],
  ask: Ask = {},
): Promise<BoardFitResponse> {
  const now = ask.now ?? Date.now();
  const locked = !hasProTools(user.plan);
  const known = await personOf(db, user.id, ask, now);
  if (!known) return { hasResume: false, locked, fits: [] };
  let ids = publicIds.slice(0, FIT_MAX_IDS);
  if (locked) {
    const open = new Set((await matchesOf(db, user, known, 1, ask, now)).jobs.map((job) => job.id));
    ids = ids.filter((id) => open.has(id));
  }
  return { hasResume: true, locked, fits: await fitsOf(db, known, ids, now) };
}

async function searchBest(
  db: Db,
  known: Known,
  query: BoardQuery,
  now: number,
): Promise<Omit<BoardBestResponse, "hasResume" | "locked">> {
  const { data, lookingFor, person, weight, prep } = await readerOf(db, known, now);
  const understood = understand(prep, query);
  const q = understood?.what ?? query.q;
  const found = searchBoard(prep, {
    query: { ...query, page: 1, sort: "new" },
    qRows: await qRowsFor(data, q),
    where: whereTest(prep, understood?.where ?? query.where),
    rank: roleRankOf(q),
    now,
    every: true,
  });
  const near = closestRows(found.every ?? [], quickFit(prep, person, weight), FIT_RANKED);
  const cards = await data.cards(near);
  const fits = new Map<number, BoardFit>();
  for (const row of near) {
    const id = data.scan.id[row]!;
    const card = cards.get(row);
    if (!card) continue;
    const job = jobOfRow(prep, row, publicJobId(id), displayTitle(card.title));
    fits.set(row, jobFit(person, lookingFor, job, weight));
  }
  const ranked = closestRows([...fits.keys()], (row) => fits.get(row)!.score, FIT_RANKED);
  const pages = Math.max(1, Math.ceil(ranked.length / BOARD_PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const rows = ranked.slice((page - 1) * BOARD_PAGE_SIZE, page * BOARD_PAGE_SIZE);
  return {
    jobs: await jobsOfRows(db, prep, rows, found.folded, now),
    fits: rows.map((row) => fits.get(row)!),
    page,
    pages,
    more: 0,
    search: { total: found.total, ranked: ranked.length },
  };
}

export async function boardBest(
  db: Db,
  user: Reader,
  page: number,
  ask: Ask = {},
  query: BoardQuery | null = null,
): Promise<BoardBestResponse> {
  const now = ask.now ?? Date.now();
  const locked = !hasProTools(user.plan);
  const none = { locked, fits: [], jobs: [], page: 1, pages: 1, more: 0 };
  const known = await personOf(db, user.id, ask, now);
  if (!known) return { ...none, hasResume: false };
  if (!locked && query && narrows(query))
    return { hasResume: true, locked, ...(await searchBest(db, known, { ...query, page }, now)) };
  const { ranked, jobs } = await matchesOf(db, user, known, page, ask, now);
  const rows = await Promise.all(jobs.map((job) => boardJobById(db, job.id, now)));
  const shown = rows.filter((row): row is BoardJob => row !== null);
  const fits = await fitsOf(
    db,
    known,
    shown.map((job) => job.id),
    now,
  );
  const scoreOf = new Map(fits.map((fit) => [fit.id, fit.score]));
  return {
    hasResume: true,
    locked,
    jobs: shown.sort((a, b) => (scoreOf.get(b.id) ?? -1) - (scoreOf.get(a.id) ?? -1)),
    fits,
    page: ranked.page,
    pages: locked ? 1 : Math.max(1, Math.ceil(ranked.total / ranked.pageSize)),
    more: locked ? Math.max(0, ranked.matching - jobs.length) : 0,
  };
}
