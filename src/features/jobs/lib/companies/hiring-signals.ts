import { and, inArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { jobBoards, packedJobs } from "@/db/schema";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { DAY_MS } from "@/lib/time";
import { careersUrl } from "../read/careers";
import { FLAG, toMinutes } from "../store/codes";
import { boardOfId, jobsByIds, searchDocs } from "../store/packs";
import { OPENINGS, PUBLIC_SEARCH_LIMITS, remoteOnly } from "./public-search";
import { FRESH_FOR_MS, queryWords, rowsOf, shownConditions } from "../read/records";
import type { BoardSource } from "../types";

export const HIRING_SIGNALS_LIMITS = {
  companies: 15,
  titles: 3,
  days: 30,
  timeout: PUBLIC_SEARCH_LIMITS.timeout,
  // The newest openings matching the words that are read (the search postings run newest first).
  packedMatches: 20_000,
} as const;

// Employers' own boards only: feeds (Himalayas, Remote OK, Jobicy, USAJOBS) never count, and a Jobvite id names no careers page to link.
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
  careersUrl: string;
  source: BoardSource;
};

export type HiringSignals = { companies: HiringCompany[]; totalCompanies: number };

type Row = {
  company: string;
  roles: number;
  total: number;
  source: BoardSource;
  token: string;
  ids: number[] | string;
};

// A driver may hand json back as text.
function idList(value: number[] | string): number[] {
  const list: unknown = typeof value === "string" ? JSON.parse(value) : value;
  return Array.isArray(list) ? list.map(Number).filter(Number.isFinite) : [];
}

// Employers with the most matching openings first posted in the last 30 days, one row per company board so every count, title, link and credit comes from one board.
export async function companiesHiring(
  db: Db,
  filters: { q: string; remote?: boolean },
  now: number,
): Promise<HiringSignals> {
  const words = queryWords(filters.q);
  // The search postings name the openings that match, and only their boards' parts are read.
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
  if (jobFilesOn()) return fileCompaniesHiring(packed, filters, now);
  const name = sql`coalesce(nullif(${packedJobs.company}, ''), ${jobBoards.company})`;
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`set local statement_timeout = ${sql.raw(`'${HIRING_SIGNALS_LIMITS.timeout}'`)}`,
    );
    const conditions = [
      shownConditions(now),
      sql`${packedJobs.posted} >= ${toMinutes(now - HIRING_SIGNALS_LIMITS.days * DAY_MS)}`,
      OPENINGS,
      inArray(jobBoards.source, [...HIRING_SIGNAL_SOURCES]),
      sql`${name} <> ''`,
      ...(packed
        ? [
            sql`${packedJobs.board} = any(${`{${[...new Set(packed.map(boardOfId))].join(",")}}`}::int[])`,
            sql`${packedJobs.id} = any(${`{${packed.join(",")}}`}::bigint[])`,
          ]
        : []),
    ];
    if (filters.remote) conditions.push(remoteOnly());
    const rows = rowsOf<Row>(
      await tx.execute(sql`
        with matched as materialized (
          select ${packedJobs.board} as board, ${name} as company, lower(${name}) as key,
            ${packedJobs.id} as id, ${packedJobs.posted} as at
          from ${packedJobs}
          join ${jobBoards} on ${jobBoards.id} = ${packedJobs.board}
          where ${and(...conditions)}
        ), top as (
          select key, board, mode() within group (order by company) as company,
            count(*)::int as roles, max(at) as newest, (count(*) over ())::int as total
          from matched
          group by key, board
          order by roles desc, newest desc, key, board
          limit ${HIRING_SIGNALS_LIMITS.companies}::int
        )
        select top.company, top.roles, top.total, b.source, b.token,
          -- Titles are in cold: the newest few jobs' ids, read below, so repeats of one title still leave enough.
          (select coalesce(json_agg(x.id order by x.at desc, x.id), '[]'::json) from (
            select m.id, m.at from matched m where m.key = top.key and m.board = top.board
            order by m.at desc, m.id
            limit ${HIRING_SIGNALS_LIMITS.titles * 4}::int
          ) x) as ids
        from top
        join ${jobBoards} b on b.id = top.board
        order by top.roles desc, top.newest desc, top.key, top.board
      `),
    );
    const titleOf = new Map(
      (
        await jobsByIds(
          tx,
          rows.flatMap((row) => idList(row.ids)),
        )
      ).map((job) => [job.id, job.title]),
    );
    const companies = rows.flatMap((row) => {
      const url = careersUrl(row.source, row.token);
      if (!url) return [];
      return [
        {
          company: row.company,
          roles: Number(row.roles),
          titles: [
            ...new Set(
              idList(row.ids).flatMap((id) => (titleOf.get(id) ? [titleOf.get(id)!] : [])),
            ),
          ].slice(0, HIRING_SIGNALS_LIMITS.titles),
          careersUrl: url,
          source: row.source,
        },
      ];
    });
    return { companies, totalCompanies: Number(rows[0]?.total ?? 0) };
  });
}

// companiesHiring's SQL over the job files' scan (src/features/jobs/lib/files): the same groups, counts and order.
async function fileCompaniesHiring(
  packed: number[] | null,
  filters: { remote?: boolean },
  now: number,
): Promise<HiringSignals> {
  const { fileJobsByIds, jobFiles } = await import("@/features/jobs/lib/files/read");
  const run = await jobFiles();
  const { scan } = run;
  const sources = new Set<string>(HIRING_SIGNAL_SOURCES);
  const since = Math.max(
    toMinutes(now - FRESH_FOR_MS),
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
    // mode(): the most used way of writing the name, the first in order on a tie.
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
  const companies = picked.flatMap(({ group, company, ids }) => {
    const board = run.boards.get(group.board)!;
    const url = careersUrl(board.source as BoardSource, board.token);
    if (!url) return [];
    return [
      {
        company,
        roles: group.jobs.length,
        titles: [
          ...new Set(ids.flatMap((id) => (titleOf.get(id) ? [titleOf.get(id)!] : []))),
        ].slice(0, HIRING_SIGNALS_LIMITS.titles),
        careersUrl: url,
        source: board.source as BoardSource,
      },
    ];
  });
  return { companies, totalCompanies: groups.size };
}
