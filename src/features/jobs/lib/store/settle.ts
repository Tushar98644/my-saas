import { inArray, isNotNull } from "drizzle-orm";
import type { Db, Tx } from "@/db/client";
import { jobBoards, skills, titles } from "@/db/schema";
import {
  boardOfId,
  familyCode,
  FLAG,
  packOccupation,
  REBUILD_FLAGS,
  toMinutes,
  unpackOccupation,
} from "./codes";
import { jobCity } from "../facts/job-city";
import { remoteNow } from "../facts/workplace";
import { searchText } from "../read/normalize";
import { occupationOf, readJob, readTitle } from "../job-titles";
import { guessKind, type KindModel } from "../job-titles/kind-model";
import type { RegisterSource } from "../types";
import { SHOWN_FOR_MS, type PackJob } from "./packs";
import { familyFits } from "../match/roles";
import { kindOf } from "@/features/board/lib/kind-of";

export const OCCUPATION_FROM_VECTOR = 0.7;

export function nearestOccupation(occ: number | null, sim: number | null): string | null {
  const code = occ ? unpackOccupation(occ) : null;
  return code && sim !== null && sim / 10_000 >= OCCUPATION_FROM_VECTOR && occupationOf(code)
    ? code
    : null;
}

// Set only by the script that builds the day's list: the model's file never reaches a server.
let model: KindModel | null = null;
export const setKindModel = (next: KindModel | null) => void (model = next);

const STATES_KIND: ReadonlySet<string> = new Set<RegisterSource>([
  "jobtech",
  "mpsv",
  "taiwanjobs",
  "trudvsem",
]);

export type SettleContext = {
  boardCompany: ReadonlyMap<number, string>;
  statesKind: ReadonlySet<number>;
  skillName: ReadonlyMap<number, string>;
  // A title that titles no longer keeps leaves its jobs' kind as it was.
  titleKinds: ReadonlyMap<
    number,
    { occ: number | null; sim: number | null; code: Uint8Array | null }
  >;
};

export async function settleContext(db: Db | Tx, jobs: readonly PackJob[]): Promise<SettleContext> {
  const boards = [...new Set(jobs.map((job) => boardOfId(job.id)))];
  const sids = [...new Set(jobs.flatMap((job) => job.skills))];
  const tids = [...new Set(jobs.map((job) => job.tid))];
  const known =
    boards.length === 0
      ? []
      : await db
          .select({ id: jobBoards.id, company: jobBoards.company, source: jobBoards.source })
          .from(jobBoards)
          .where(inArray(jobBoards.id, boards));
  const boardCompany = new Map(known.map((board) => [board.id, board.company]));
  const statesKind = new Set(
    known.filter((board) => STATES_KIND.has(board.source)).map((board) => board.id),
  );
  const skillName = new Map<number, string>();
  for (let i = 0; i < sids.length; i += 1_000) {
    const rows = await db
      .select({ sid: skills.sid, skill: skills.skill })
      .from(skills)
      .where(inArray(skills.sid, sids.slice(i, i + 1_000)));
    for (const row of rows) if (row.sid !== null) skillName.set(row.sid, row.skill);
  }
  const titleKinds = new Map<
    number,
    { occ: number | null; sim: number | null; code: Uint8Array | null }
  >();
  for (let i = 0; i < tids.length; i += 1_000) {
    const rows = await db
      .select({ id: titles.id, occ: titles.occ, sim: titles.sim, code: titles.code })
      .from(titles)
      .where(inArray(titles.id, tids.slice(i, i + 1_000)));
    for (const row of rows) titleKinds.set(row.id, { occ: row.occ, sim: row.sim, code: row.code });
  }
  return { boardCompany, statesKind, skillName, titleKinds };
}

export async function allSkillNames(db: Db): Promise<Map<number, string>> {
  return new Map(
    (
      await db
        .select({ sid: skills.sid, skill: skills.skill })
        .from(skills)
        .where(isNotNull(skills.sid))
    ).map((row) => [row.sid!, row.skill]),
  );
}

export function isShown(job: Pick<PackJob, "flags" | "posted" | "seen">, now: number): boolean {
  return (
    (job.flags & FLAG.evergreen) === 0 &&
    Math.min(job.posted, job.seen) >= toMinutes(now - SHOWN_FOR_MS)
  );
}

function guessKinds(jobs: readonly PackJob[], model: KindModel): void {
  const unread = jobs.filter((job) => !job.occ && !job.family);
  if (unread.length === 0) return;
  const employers = new Map(unread.map((job) => [job.company, new Uint32Array(32)]));
  for (const job of jobs) {
    const counts = employers.get(job.company);
    const kind = kindOf(job.occ, job.family);
    if (counts && kind) counts[kind]!++;
  }
  const guesses = new Map<string, number>();
  for (const job of unread) {
    const key = `${job.company}|${job.title}`;
    let kind = guesses.get(key);
    if (kind === undefined)
      guesses.set(key, (kind = guessKind(model, job.title, employers.get(job.company)!)));
    job.family = kind;
  }
}

export function settleBoard(jobs: PackJob[], ctx: SettleContext, now: number): number {
  // Search words are hot only (a read part has none), so they can't tell a change.
  const before = jobs.map(
    (job) => `${job.flags}|${job.occ}|${job.family}|${job.oplaces}|${job.city}`,
  );
  const kinds = new Map<string, { occ: number; family: number; sure: boolean }>();
  const groups = new Map<number, PackJob[]>();
  for (const job of jobs) if (!job.code) job.code = ctx.titleKinds.get(job.tid)?.code ?? null;
  const shown = jobs.filter((job) => isShown(job, now));
  for (const job of shown)
    job.flags = remoteNow(job, (job.flags & FLAG.remote) !== 0)
      ? job.flags | FLAG.remote
      : job.flags & ~FLAG.remote;
  for (const job of shown) {
    job.city = jobCity(job.location, job.places);
    const list = groups.get(job.grp);
    if (list) list.push(job);
    else groups.set(job.grp, [job]);
    if (job.family && !job.occ && ctx.statesKind.has(boardOfId(job.id))) continue;
    const key = readTitle(job.title).unsaid ? `${job.title}|${job.skills}` : job.title;
    let kind = kinds.get(key);
    if (kind === undefined) {
      const read = readJob(
        job.title,
        job.skills.flatMap((sid) => ctx.skillName.get(sid) ?? []),
      );
      const stored = ctx.titleKinds.get(job.tid);
      const occ = read.occupation ?? nearestOccupation(stored?.occ ?? null, stored?.sim ?? null);
      const family = read.family && familyFits(read.family, occ) ? read.family : null;
      const sure = read.occupation !== null || stored !== undefined;
      kinds.set(key, (kind = { occ: packOccupation(occ), family: familyCode(family), sure }));
    }
    if (kind.sure || !job.occ) {
      job.occ = kind.occ;
      job.family = kind.family;
    }
  }
  if (model) guessKinds(shown, model);

  const next = new Map<number, { flags: number; oplaces: string; copyPlaces: string[] }>();
  for (const list of groups.values()) {
    list.sort((a, b) => b.posted - a.posted || b.id - a.id);
    const [lead] = list;
    if (!lead) continue;
    const union = [...new Set(list.flatMap((job) => job.places.split(" ").filter(Boolean)))]
      .sort()
      .join(" ");
    const remote = list.some((job) => (job.flags & FLAG.remote) !== 0);
    next.set(lead.id, {
      flags: FLAG.lead | (remote ? FLAG.openingRemote : 0) | (list.length > 1 ? FLAG.hasCopies : 0),
      oplaces: union === lead.places ? "" : union,
      copyPlaces: list.slice(1).map((job) => job.location),
    });
    for (const copy of list.slice(1))
      next.set(copy.id, { flags: FLAG.copy, oplaces: "", copyPlaces: [] });
  }

  const unset = REBUILD_FLAGS | FLAG.dirty;
  for (const job of jobs) {
    const target = next.get(job.id);
    if (!target) {
      job.flags &= ~unset;
      job.oplaces = "";
      job.search = "";
      continue;
    }
    job.flags = (job.flags & ~unset) | target.flags;
    job.oplaces = target.oplaces;
    // Copies and general applications are never searched, so they keep no words.
    job.search =
      (job.flags & (FLAG.copy | FLAG.evergreen)) !== 0
        ? ""
        : searchText([
            job.title,
            job.company || (ctx.boardCompany.get(boardOfId(job.id)) ?? ""),
            job.location,
            ...job.skills.flatMap((sid) => ctx.skillName.get(sid) ?? []),
            ...target.copyPlaces,
          ]);
  }
  return jobs.filter(
    (job, i) => before[i] !== `${job.flags}|${job.occ}|${job.family}|${job.oplaces}|${job.city}`,
  ).length;
}
