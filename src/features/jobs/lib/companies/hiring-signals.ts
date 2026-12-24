import type { Db } from "@/db/client";
import { DAY_MS } from "@/lib/time";
import { FLAG, toMinutes } from "../store/codes";
import { searchDocs } from "../store/packs";
import { SHOWN_FOR_MS, queryWords } from "../read/records";
import type { BoardSource } from "../types";

export const HIRING_SIGNALS_LIMITS = {
  companies: 15,
  titles: 3,
  days: 30,
  packedMatches: 20_000,
} as const;

// Employers' own boards only: feeds never count, and a Jobvite id names no careers page.
export const HIRING_SIGNAL_SOURCES = [
  "greenhouse",
  "lever",
  "ashby",
  "workable",
  "recruitee",
  "personio",
  "workday",
  "gem",
  "pinpoint",
] as const satisfies readonly BoardSource[];

// Counts and titles only, never a job's text.
export type HiringCompany = {
  company: string;
  roles: number;
  titles: string[];
  source: BoardSource;
};

export type HiringSignals = { companies: HiringCompany[]; totalCompanies: number };

export async function companiesHiring(
  db: Db,
  filters: { q: string; remote?: boolean },
  now: number,
): Promise<HiringSignals> {
  const words = queryWords(filters.q);
  const packed =
    words.length > 0
      ? (
          await searchDocs(db, words, false, {
            limit: HIRING_SIGNALS_LIMITS.packedMatches,
            offset: 0,
          })
        ).ids
      : null;
  if (packed?.length === 0) return { companies: [], totalCompanies: 0 };
  const { fileJobsByIds, jobFiles } = await import("@/features/jobs/lib/files/read");
  const run = await jobFiles();
  const { scan } = run;
  const sources = new Set<string>(HIRING_SIGNAL_SOURCES);
  const since = Math.max(
    toMinutes(now - SHOWN_FOR_MS),
    toMinutes(now - HIRING_SIGNALS_LIMITS.days * DAY_MS),
  );
  const rows = packed ? packed.map((id) => run.indexOf(id)).filter((row) => row >= 0) : null;
  type Group = {
    key: string;
    board: number;
    names: Map<string, number>;
    jobs: { id: number; at: number }[];
  };
  const groups = new Map<string, Group>();
  const visit = (i: number) => {
    const facts = scan.facts[i]!;
    if ((facts & (FLAG.evergreen | FLAG.copy)) !== 0 || scan.posted[i]! < since) return;
    if (filters.remote && (facts & (FLAG.remote | FLAG.openingRemote)) === 0) return;
    const board = run.boards.get(scan.board[i]!);
    if (!board || !sources.has(board.source)) return;
    const name = scan.dicts.company[scan.company[i]!] || board.company;
    if (!name) return;
    const key = name.toLowerCase();
    const id = `${key}\u0000${board.id}`;
    let group = groups.get(id);
    if (!group) groups.set(id, (group = { key, board: board.id, names: new Map(), jobs: [] }));
    group.names.set(name, (group.names.get(name) ?? 0) + 1);
    group.jobs.push({ id: scan.id[i]!, at: scan.posted[i]! });
  };
  if (rows) for (const i of new Set(rows)) visit(i);
  else for (let i = 0; i < scan.n; i++) visit(i);
  const newest = (group: Group) => Math.max(...group.jobs.map((job) => job.at));
  const top = [...groups.values()]
    .sort(
      (a, b) =>
        b.jobs.length - a.jobs.length ||
        newest(b) - newest(a) ||
        (a.key < b.key ? -1 : a.key > b.key ? 1 : 0) ||
        a.board - b.board,
    )
    .slice(0, HIRING_SIGNALS_LIMITS.companies);
  const picked = top.map((group) => ({
    group,
    // As SQL's mode(): the most used way of writing the name, the first in order on a tie.
    company: [...group.names].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]![0],
    ids: [...group.jobs]
      .sort((a, b) => b.at - a.at || a.id - b.id)
      .slice(0, HIRING_SIGNALS_LIMITS.titles * 4)
      .map((job) => job.id),
  }));
  const titleOf = new Map(
    (
      await fileJobsByIds(
        picked.flatMap((item) => item.ids),
        { withLinks: false },
      )
    ).map((job) => [job.id, job.title]),
  );
  const companies = picked.map(({ group, company, ids }) => ({
    company,
    roles: group.jobs.length,
    titles: [...new Set(ids.flatMap((id) => (titleOf.get(id) ? [titleOf.get(id)!] : [])))].slice(
      0,
      HIRING_SIGNALS_LIMITS.titles,
    ),
    source: run.boards.get(group.board)!.source as BoardSource,
  }));
  return { companies, totalCompanies: groups.size };
}
