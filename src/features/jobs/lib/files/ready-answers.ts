import type { Db } from "@/db/client";
import { boardPage } from "@/features/board/lib/board";
import {
  boardCompanies,
  boardCompany,
  companyIndexFor,
  type CompanyDetail,
} from "@/features/board/lib/companies";
import { boardData } from "@/features/board/lib/data";
import { boardPlaces } from "@/features/board/lib/places";
import {
  COMPANY_SIZES,
  parseBoardQuery,
  parseCompaniesQuery,
  parsePlacesQuery,
  parseSalariesQuery,
} from "@/features/board/lib/query";
import {
  COMPANY_JOB_FILES,
  COMPANY_SHARDS,
  companyJobs,
  companyFile,
  companyShard,
  maybeReady,
  NEWEST_ANSWERS,
  ofRun,
  READY_PAGES,
  readyFile,
  readyKey,
  SUGGEST_FILE,
  type ReadyAnswers,
  type ReadyCompanies,
  type ReadyName,
} from "@/features/board/lib/ready";
import { salariesPage } from "@/features/board/lib/salaries";
import { preparedFor } from "@/features/board/lib/search";
import { suggestFile } from "@/features/board/lib/suggest";
import type { SuggestFile } from "@/features/board/lib/suggest-match";
import { POINTER_CACHE } from "./layout";
import { jobRun, keepEveryCard } from "./read";
import type { FileSink } from "./sink";

// Writes the ready answers (src/features/board/lib/ready.ts, docs/job-files.md "Ready answers") for the newest job files: the
// board, companies, map and salaries with no choice and with each single one, the pairs people pick most, the most
// searched names and places, every company's own page, and the names the search boxes offer. Each is what the API
// answers to the same question. Read from the job files only (JOBS_FROM_FILES=1), never from a database.

// A run's answers never change, but a second writing of the same run may follow a fix to them.
const CACHE = "public, max-age=3600, s-maxage=86400";
const ROLES = 250;
const PLACES = 200;
const TOP_COUNTRIES = 12;
// Questions answered at once: most of an answer is waiting for its jobs' files.
const AT_ONCE = 16;

export type ReadyStats = { answers: number; companies: number; bytes: number };

// In files mode nothing here reads a database; a read that tries fails loudly instead of answering from nowhere.
const noDb = new Proxy({} as Db, {
  get() {
    throw new Error("ready answers read the job files only");
  },
});

const ANSWER: Record<ReadyName, (params: URLSearchParams, now: number) => Promise<unknown>> = {
  board: (params, now) => ask(parseBoardQuery(params), (query) => boardPage(noDb, query, now)),
  companies: (params, now) =>
    ask(parseCompaniesQuery(params), (query) => boardCompanies(noDb, query, now)),
  places: (params, now) => ask(parsePlacesQuery(params), (query) => boardPlaces(noDb, query, now)),
  salaries: (params, now) =>
    ask(parseSalariesQuery(params), (query) => salariesPage(noDb, query, now)),
};

function ask<Q>(
  parsed: { ok: true; query: Q } | { ok: false; message: string },
  answer: (query: Q) => Promise<unknown>,
): Promise<unknown> {
  if (!parsed.ok) throw new Error(`ready answers: ${parsed.message}`);
  return answer(parsed.query);
}

const params = (...parts: string[]) => {
  const out = new URLSearchParams(parts.filter(Boolean).join("&"));
  out.sort();
  return out.toString();
};
const times = <A, B>(first: readonly A[], second: readonly B[], join: (a: A, b: B) => string) =>
  first.flatMap((a) => second.map((b) => join(a, b)));

// The questions, from what the board itself offers: its filters with jobs behind them, and the search boxes' names.
export function commonQuestions(
  facets: Awaited<ReturnType<typeof boardPage>>["facets"],
  names: SuggestFile,
): Record<ReadyName, string[]> {
  const on = (of: string, counts: Record<string, number | undefined>) =>
    Object.keys(counts)
      .filter((value) => (counts[value] ?? 0) > 0)
      .map((value) => `${of}=${value}`);
  const role = on("role", facets.role);
  const level = on("level", facets.level);
  const workplace = on("workplace", facets.workplace);
  const type = on("type", facets.type);
  const region = on("region", facets.region);
  const posted = ["posted=24h", "posted=7d", "posted=30d"];
  const country = facets.country.filter(({ n }) => n > 0).map(({ code }) => `country=${code}`);
  const flags = ["pay=1", "visa=1", "startup=1"];
  const single = [
    ...posted,
    ...role,
    ...level,
    ...workplace,
    ...type,
    ...region,
    ...country,
    ...flags,
  ];
  const most = (packed: SuggestFile["what"], keep: (kind: string) => boolean, count: number) =>
    packed
      .filter(([kind]) => keep(kind))
      .sort((a, b) => b[4] - a[4])
      .slice(0, count)
      .map(([, label]) => label.toLowerCase());
  const roles = most(names.what, (kind) => kind === "role", ROLES);
  const places = most(names.where, () => true, PLACES);
  const q = roles.map((name) => new URLSearchParams({ q: name }).toString());
  const where = places.map((name) => new URLSearchParams({ where: name }).toString());
  const rest = [...posted, ...level, ...workplace, ...type, ...flags];
  const pages = Array.from({ length: READY_PAGES - 1 }, (_, at) => `page=${at + 2}`);
  const join = (a: string, b: string) => params(a, b);
  const lists: Record<ReadyName, string[]> = {
    board: [
      "",
      ...pages,
      "sort=pay",
      ...single,
      ...times([...single, ...q.slice(0, 40), ...where.slice(0, 40)], pages, join),
      ...times([...single, ...q, ...where], ["sort=pay"], join),
      ...q,
      ...where,
      ...times(role, [...rest, ...country.slice(0, TOP_COUNTRIES)], join),
      ...times(country.slice(0, TOP_COUNTRIES), [...posted, ...level, ...workplace], join),
      // A city's panel on the map.
      ...times(where, ["companies=1"], join),
    ],
    companies: [
      "",
      ...pages,
      "sort=name",
      "sort=new",
      "sort=pay",
      ...["posted=7d", ...role, ...level, ...workplace, ...type, ...country, ...flags],
      ...COMPANY_SIZES.map((size) => `size=${size}`),
    ],
    places: ["", ...single],
    salaries: ["", ...q, ...where.slice(0, 60), ...level],
  };
  // Only what the browser would look for, each once, in the API's own spelling.
  for (const name of Object.keys(lists) as ReadyName[])
    lists[name] = [...new Set(lists[name].map((asked) => params(asked)))].filter((asked) =>
      maybeReady(name, asked),
    );
  return lists;
}

export async function exportReadyAnswers(
  sink: FileSink,
  {
    now = Date.now(),
    held,
    log = () => {},
  }: { now?: number; held?: number; log?: (line: string) => void } = {},
): Promise<ReadyStats> {
  keepEveryCard();
  const { version } = await jobRun();
  const data = await boardData(noDb);
  const prep = preparedFor(data, now);
  const base = await boardPage(noDb, { ...plainBoard(), page: 1 }, now);
  if (base.total === 0) throw new Error("ready answers: the job files hold no jobs.");
  let since = performance.now();
  const done = (what: string) => {
    log(`${what} in ${((performance.now() - since) / 1000).toFixed(1)}s`);
    since = performance.now();
  };
  const names = await suggestFile(data, prep, now, held);
  done("names");
  const questions = commonQuestions(base.facets, names);

  const stats: ReadyStats = { answers: 0, companies: 0, bytes: 0 };
  let waiting: Promise<void>[] = [];
  const put = async (file: string, value: unknown) => {
    const bytes = Buffer.from(JSON.stringify(value));
    stats.bytes += bytes.length;
    waiting.push(
      sink.put("public", ofRun(version, file), bytes, { type: "application/json", cache: CACHE }),
    );
    // The sink uploads 16 at once; a longer queue would only hold their bytes in memory.
    if (waiting.length >= 64) {
      const batch = waiting;
      waiting = [];
      await Promise.all(batch);
    }
  };

  // About 25 KB an answer, before any is made.
  const planned = Object.values(questions).reduce((sum, list) => sum + list.length, 0);
  const asking = Object.keys(questions) as ReadyName[];
  const files = new Set(asking.flatMap((name) => questions[name].map((of) => readyFile(name, of))));
  await sink.begin(planned * 25_000, files.size + COMPANY_SHARDS + COMPANY_JOB_FILES + 2);
  await put(SUGGEST_FILE, names);
  for (const name of asking) {
    const shared = new Map<string, string[]>();
    for (const asked of questions[name]) {
      const file = readyFile(name, asked);
      (shared.get(file) ?? shared.set(file, []).get(file)!).push(asked);
    }
    await eachAtOnce([...shared], async ([file, list]) => {
      const answers: ReadyAnswers<unknown> = { at: data.updatedAt, answers: {} };
      for (const asked of list)
        answers.answers[readyKey(name, asked)] = await ANSWER[name](
          new URLSearchParams(asked),
          now,
        );
      await put(file, answers);
      stats.answers += list.length;
    });
    done(`${questions[name].length} ${name} answers`);
  }

  const shards = Array.from({ length: COMPANY_SHARDS }, (): string[] => []);
  const index = companyIndexFor(prep, now);
  for (const [at, slug] of prep.slugs.entries())
    if (index.jobs[at]! > 0) shards[companyShard(slug)]!.push(slug);
  for (const [shard, slugs] of shards.entries()) {
    const details = await Promise.all(slugs.map((slug) => boardCompany(noDb, slug, now)));
    const file: ReadyCompanies<CompanyDetail> = { at: data.updatedAt, companies: {} };
    for (const detail of details) if (detail) file.companies[detail.slug] = detail;
    stats.companies += Object.keys(file.companies).length;
    await put(companyFile(shard), file);
  }
  done(`${stats.companies} companies`);

  const jobFiles = new Map<string, string[]>();
  for (const [at, slug] of prep.slugs.entries()) {
    if (!(index.jobs[at]! > 0)) continue;
    const file = readyFile("board", companyJobs(slug));
    (jobFiles.get(file) ?? jobFiles.set(file, []).get(file)!).push(companyJobs(slug));
  }
  await eachAtOnce([...jobFiles], async ([file, list]) => {
    const answers: ReadyAnswers<unknown> = { at: data.updatedAt, answers: {} };
    for (const asked of list)
      answers.answers[readyKey("board", asked)] = await ANSWER.board(
        new URLSearchParams(asked),
        now,
      );
    await put(file, answers);
  });
  await Promise.all(waiting);
  done(`${jobFiles.size} files of companies' jobs`);

  // Last, so the browser never looks for an answer that isn't there yet.
  await sink.put("public", NEWEST_ANSWERS, Buffer.from(JSON.stringify({ version, at: now })), {
    type: "application/json",
    cache: POINTER_CACHE,
  });
  return stats;
}

async function eachAtOnce<T>(items: readonly T[], run: (item: T) => Promise<void>): Promise<void> {
  const left = items.values();
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (const item of left) await run(item);
    }),
  );
}

function plainBoard() {
  const parsed = parseBoardQuery(new URLSearchParams());
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.query;
}
