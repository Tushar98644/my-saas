import { asyncBufferFromUrl, parquetMetadataAsync, parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";
import { z } from "zod";
import { countryName, isCountryCode } from "@/features/eligibility/lib/places";
import { roleFamily } from "@/features/jobs/lib/match/roles";
import { USER_AGENT } from "@/features/jobs/lib/posting/fetch";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { log } from "@/lib/log";
import { DAY_MS } from "@/lib/time";
import type { BoardSeed, BoardSource } from "../types";
import {
  parseAshby,
  parseGem,
  parseGreenhouse,
  parseLever,
  parsePinpoint,
  parseRecruitee,
  parseWorkable,
  type RawJob,
} from "./parsers";
import { joinLocation, REMOTE_WORDS, typeFrom } from "./parsers/shared";

// Whole hiring systems from one file each: Stapply's daily snapshot (data.stapply.ai, CC0 1.0, robots.txt welcomes
// automated reads; docs/job-sources.md, "Bulk boards from Stapply"). Only systems we may read ourselves.
export const STAPPLY_SOURCES = [
  "greenhouse",
  "lever",
  "ashby",
  "workable",
  "teamtailor",
  "recruitee",
  "personio",
  "pinpoint",
  "gem",
  "jazzhr",
] as const;
export type StapplySource = (typeof STAPPLY_SOURCES)[number];

const FILES = "https://storage.stapply.ai/jobs/v1";
const FRESH_MS = 90 * DAY_MS;
const SNAPSHOT_MAX_AGE_MS = 3 * DAY_MS;

export type StapplyRow = {
  url: string;
  company: string;
  title: string;
  ats_id: string;
  country_iso?: string | null;
  posted_at?: string | null;
  fetched_at?: string | null;
  is_stale?: boolean | null;
  location?: string | null;
  is_remote?: boolean | null;
  workplace_type?: string | null;
  employment_type?: string | null;
  commitment?: string | null;
  source_updated_at?: string | null;
  application_deadline?: string | null;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency?: string | null;
  salary_period?: string | null;
  locations?: string | null;
  compensation_components?: string | null;
  raw?: string | null;
  description?: string | null;
};

const COLUMNS = [
  "url",
  "company",
  "title",
  "ats_id",
  "posted_at",
  "fetched_at",
  "is_stale",
  "location",
  "is_remote",
  "workplace_type",
  "employment_type",
  "commitment",
  "source_updated_at",
  "application_deadline",
  "salary_min",
  "salary_max",
  "salary_currency",
  "salary_period",
  "locations",
  "compensation_components",
  "raw",
  "description",
];

type Place = { label?: string; city?: string; region?: string; country_iso?: string };
type Component = {
  kind: string;
  currency?: string;
  period?: string;
  minimum?: number | null;
  maximum?: number | null;
};
// Stapply cuts a long `raw` short, so its JSON may not parse.
function parsed<T>(json: string | null | undefined, none: T): T {
  try {
    return json ? (JSON.parse(json) as T) : none;
  } catch {
    return none;
  }
}
// "2026-11-09T11:11:27" is UTC.
const utc = (time: string | null | undefined) =>
  time && !/(?:Z|[+-]\d\d:\d\d)$/.test(time) ? `${time}Z` : time;
const country = (iso: string | undefined) => (iso && isCountryCode(iso) ? countryName(iso) : iso);

// A row put back in the shape its own system answers in, so our parser makes the job it would make from a live read.
const SHAPED: Record<
  Exclude<StapplySource, "teamtailor" | "personio" | "jazzhr">,
  (row: StapplyRow, company: string, token: string) => RawJob[]
> = {
  greenhouse: (row, company) =>
    parseGreenhouse(
      {
        jobs: [
          {
            id: row.ats_id,
            title: row.title,
            absolute_url: row.url,
            location: { name: row.location },
            first_published: row.posted_at,
            updated_at: row.source_updated_at,
            application_deadline: row.application_deadline,
          },
        ],
      },
      company,
    ),
  lever: (row, company) =>
    parseLever(
      [
        {
          id: row.ats_id,
          text: row.title,
          hostedUrl: row.url,
          categories: { location: row.location, commitment: row.commitment },
          workplaceType: row.workplace_type,
          createdAt: toTime(row.posted_at),
          salaryRange: salary(row),
        },
      ],
      company,
    ),
  ashby: (row, company) => {
    const [first, ...others] = parsed<Place[]>(row.locations, []);
    // Ashby sums a post's pay up over its tiers, with bonuses and on-target earnings left out.
    const pay = parsed<Component[]>(row.compensation_components, []).filter(
      ({ kind }) => kind === "base_salary",
    );
    return parseAshby(
      {
        jobs: [
          {
            id: row.ats_id,
            title: row.title,
            location: first?.label ?? row.location,
            secondaryLocations: others.map(({ label }) => ({ location: label })),
            isRemote: row.is_remote,
            workplaceType: row.workplace_type,
            employmentType: row.employment_type,
            publishedAt: row.posted_at,
            jobUrl: row.url,
            compensation: {
              summaryComponents: pay.slice(0, 1).map(({ currency, period }) => ({
                compensationType: "Salary",
                minValue: Math.min(...pay.map(({ minimum }) => minimum ?? Number.NaN)),
                maxValue: Math.max(...pay.map(({ maximum }) => maximum ?? Number.NaN)),
                currencyCode: currency,
                interval: period,
              })),
            },
          },
        ],
      },
      company,
    );
  },
  workable: (row, company, token) =>
    parseWorkable(
      {
        jobs: [
          {
            shortcode: row.ats_id,
            title: row.title,
            employment_type: row.commitment,
            telecommuting: row.is_remote,
            published_on: row.posted_at?.slice(0, 10),
            locations: parsed<Place[]>(row.locations, []).map((place) => ({
              ...place,
              country: country(place.country_iso),
            })),
            experience: parsed<{ experience?: string }>(row.raw, {}).experience,
          },
        ],
      },
      company,
      token,
    ),
  recruitee: (row, company, token) =>
    parseRecruitee(
      {
        offers: [
          {
            id: row.ats_id,
            slug: /\/o\/([^/?#]+)/.exec(row.url)?.[1],
            title: row.title,
            careers_url: row.url,
            location: row.location,
            remote: row.is_remote,
            hybrid: row.workplace_type === "hybrid",
            employment_type_code: parsed<{ employment_type_code?: string }>(row.raw, {})
              .employment_type_code,
            published_at: utc(row.posted_at),
            close_at: utc(row.application_deadline),
            salary: { ...salary(row), period: row.salary_period },
          },
        ],
      },
      company,
      token,
    ),
  pinpoint: (row, company, token) =>
    parsePinpoint(
      {
        data: [
          {
            id: row.ats_id,
            title: row.title,
            url: row.url,
            employment_type: row.employment_type,
            workplace_type: row.workplace_type,
            deadline_at: row.application_deadline,
            location: { name: row.location },
          },
        ],
      },
      company,
      `${token}.pinpointhq.com`,
    ),
  gem: (row, company) =>
    parseGem(
      [
        {
          id: row.ats_id,
          title: row.title,
          absolute_url: row.url,
          location: { name: row.location?.replace(/\bUSA$/, "United States") },
          location_type: parsed<{ locationType?: string }>(row.raw, {}).locationType,
          employment_type: row.employment_type,
          first_published_at: utc(row.posted_at),
        },
      ],
      company,
    ),
};

function salary(row: StapplyRow) {
  return {
    min: row.salary_min,
    max: row.salary_max,
    currency: row.salary_currency,
    interval: row.salary_period,
  };
}

// Markdown as the plain text our own reader makes of the same post (posting/html.ts htmlToText).
const plainText = (markdown: string) =>
  markdown
    .replace(/!?\[([^\]\n]*)\]\([^)\s]*\)/g, "$1")
    .replace(/<([^<>\s]+)>/g, "$1")
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, "")
    .replace(/(?<!\\)(?:\*\*|__)/g, "")
    .replace(/(?<![\\\w*])([*_])(?=\S)([^*_\n]+)(?<=\S)\1(?![\w*])/g, "$2")
    .replace(/^[ \t]*(?:[*+•·◦▪●■‣⁃-]|\d{1,2}\.)[ \t]+/gm, "- ")
    .replace(/\\([!-/:-@[-`{-~])/g, "$1")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^(- .*)\n\n(?=- )/gm, "$1\n")
    .trim();

export function stapplyJob(
  source: StapplySource,
  row: StapplyRow,
  company: string,
  token: string,
): RawJob | null {
  // Lever's closing section comes apart from its post.
  const closing =
    source === "lever" ? parsed<{ additionalPlain?: string }>(row.raw, {}).additionalPlain : "";
  const text = plainText([row.description, closing].filter(Boolean).join("\n\n"));
  if (source !== "teamtailor" && source !== "personio" && source !== "jazzhr") {
    const [job] = SHAPED[source](row, company, token);
    return job ? { ...job, text } : null;
  }
  // Personio joins its offices with a bare comma.
  const places = (row.location ?? "").split(source === "personio" ? /,(?! )/ : "; ");
  const location = joinLocation(places.slice(0, 3));
  const title = row.title.trim();
  const job = {
    externalId: row.ats_id,
    company,
    title,
    location,
    remote: REMOTE_WORDS.test(location),
    employmentType: null,
    postedAt: toTime(utc(row.posted_at)),
    validThrough: null,
    url: row.url,
    text,
  };
  if (source === "teamtailor") return { ...job, remote: job.remote || row.is_remote === true };
  if (source === "personio")
    return {
      ...job,
      employmentType: typeFrom(row.employment_type),
      url: `https://${token}.jobs.personio.de/job/${row.ats_id}?language=en`,
    };
  // As JazzHR's own list (parsers/jazzhr.ts): no date or post, and the title in the link.
  const slug = title
    .replace(/(?<=^|\s)\p{Ll}/gu, (letter) => letter.toUpperCase())
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
  return {
    ...job,
    postedAt: null,
    url: `https://${token}.applytojob.com/apply/${row.ats_id}/${slug}`,
    text: "",
  };
}

// The board in a posting's link. Workable's links name no employer, and an employer's own careers address doesn't
// either: those go by the company's name (companies.parquet).
const BOARD_LINK: Partial<Record<StapplySource, RegExp>> = {
  greenhouse: /^https:\/\/(?:job-)?boards(?:\.eu)?\.greenhouse\.io\/([^/?#]+)/,
  lever: /^https:\/\/jobs\.lever\.co\/([^/?#]+)/,
  ashby: /^https:\/\/jobs\.ashbyhq\.com\/([^/?#]+)/,
  gem: /^https:\/\/jobs\.gem\.com\/([^/?#]+)/,
  teamtailor: /^https:\/\/([a-z0-9-]+)\.teamtailor\.com\//,
  recruitee: /^https:\/\/([a-z0-9-]+)\.recruitee\.com\//,
  personio: /^https:\/\/([a-z0-9-]+)\.jobs\.personio\.(?:de|com)\//,
  pinpoint: /^https:\/\/([a-z0-9-]+)\.pinpointhq\.com\//,
  jazzhr: /^https:\/\/([a-z0-9-]+)\.applytojob\.com\//,
};

type Named = { ats: string; name: string; slug: string };
export type StapplyFiles = {
  manifest: () => Promise<unknown>;
  // A file's rows by row group, 16,384 at a time, so only one group is held; whole rows only where `wants` says.
  rows: <T>(
    path: string,
    columns: readonly string[],
    wants?: (row: T) => boolean,
  ) => AsyncIterable<T[]>;
};

export async function boardReader(source: StapplySource, files: StapplyFiles) {
  const slugs = new Map<string, string | null>();
  for await (const rows of files.rows<Named>("companies.parquet", ["ats", "name", "slug"]))
    for (const { ats, name, slug } of rows)
      // Our Pinpoint parser takes only jobs on Pinpoint's own host.
      if (ats === source && source !== "pinpoint") slugs.set(name, slugs.has(name) ? null : slug);
  return (row: Pick<StapplyRow, "url" | "company">): string | null => {
    const token = BOARD_LINK[source]?.exec(row.url)?.[1] ?? slugs.get(row.company);
    if (!token || !/^[a-z0-9][\w.-]{0,99}$/i.test(token.replaceAll("%20", "-"))) return null;
    return source === "ashby" ? decodeURIComponent(token) : token.toLowerCase();
  };
}

const remoteFile = async (path: string) =>
  asyncBufferFromUrl({
    url: `${FILES}/${path}`,
    requestInit: { headers: { "User-Agent": USER_AGENT } },
    fetch: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(120_000) }),
  });

export const STAPPLY_FILES: StapplyFiles = {
  manifest: async () => {
    const res = await fetch(`${FILES}/manifest.json`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(30_000),
    });
    return res.ok ? res.json() : null;
  },
  async *rows<T>(path: string, columns: readonly string[], wants?: (row: T) => boolean) {
    const file = await remoteFile(path);
    const metadata = await parquetMetadataAsync(file);
    const read = (names: readonly string[], rowStart: number, rowEnd: number) =>
      parquetReadObjects({
        file,
        metadata,
        compressors,
        columns: [...names],
        rowStart,
        rowEnd,
        useOffsetIndex: true,
      }) as Promise<T[]>;
    let start = 0;
    for (const { num_rows } of metadata.row_groups) {
      const end = start + Number(num_rows);
      const light = columns.filter((column) => column !== "description");
      const rows = await read(light, start, end);
      const kept = wants ? rows.flatMap((row, at) => (wants(row) ? [at] : [])) : [];
      if (!wants) yield rows;
      else if (kept.length > 0) {
        // The posts are nine tenths of a file: only the pages from the first wanted row to the last.
        const posts = await read(["description"], start + kept[0]!, start + kept.at(-1)! + 1);
        yield kept.map((at) => ({ ...rows[at]!, ...posts[at - kept[0]!] }));
      }
      start = end;
    }
  },
};

const Manifest = z.object({
  generated_at: z.string(),
  by_ats: z.record(z.string(), z.object({ rows: z.number() })),
  // A system Stapply couldn't read keeps its last good file: the day of that file.
  stale_sources: z.record(z.string(), z.string()).default({}),
});

// Whether a system's file is there and at most 3 days old.
export function snapshotUsable(manifest: unknown, source: StapplySource, now: number): boolean {
  const { data } = Manifest.safeParse(manifest);
  const at = toTime(data?.stale_sources[source] ?? data?.generated_at);
  return Boolean(data?.by_ats[source]?.rows) && at !== null && now - at <= SNAPSHOT_MAX_AGE_MS;
}

// Every job from the last 90 days of these boards (token to company), by token. A board that isn't in the answer is
// read live, and so is every one when the file is missing, old, or holds under half of the `held` jobs we have from it:
// a bad snapshot never closes a job.
export async function readStapply(
  source: StapplySource,
  boards: ReadonlyMap<string, string>,
  held: number,
  now: number,
  files: StapplyFiles = STAPPLY_FILES,
): Promise<Map<string, RawJob[]>> {
  const jobs = new Map<string, RawJob[]>();
  let count = 0;
  try {
    if (!snapshotUsable(await files.manifest(), source, now)) throw new Error("no fresh file");
    const boardOf = await boardReader(source, files);
    const wants = (row: StapplyRow) =>
      !row.is_stale &&
      now - (toTime(utc(row.posted_at)) ?? now) <= FRESH_MS &&
      now - (toTime(row.fetched_at) ?? 0) <= SNAPSHOT_MAX_AGE_MS &&
      Boolean(row.title) &&
      boards.has(boardOf(row) ?? "");
    for await (const rows of files.rows(`${source}/jobs.parquet`, COLUMNS, wants))
      for (const row of rows) {
        const token = boardOf(row)!;
        const job = stapplyJob(source, row, boards.get(token)!, token);
        if (!job) continue;
        const list = jobs.get(token);
        if (list) list.push(job);
        else jobs.set(token, [job]);
        count += 1;
      }
    if (count * 2 < held) throw new Error(`${count} jobs, ${held} held`);
    return jobs;
  } catch (error) {
    const reason = error instanceof Error ? error.message.slice(0, 200) : "unknown";
    log.warn("jobs.stapply_skipped", { source, reason });
    return new Map();
  }
}

// For a run: the file's jobs of a board on the Stapply list, or null when it's to be read live. A system's file is read
// once, when its first board is due, and a board's jobs are let go of once taken.
export function stapplyReads(
  seeds: readonly BoardSeed[],
  held: (source: StapplySource) => Promise<number>,
  now: number,
  files: StapplyFiles = STAPPLY_FILES,
) {
  const lists = Map.groupBy(seeds, ({ ats }) => ats);
  const reads = new Map<BoardSource, Promise<Map<string, RawJob[]>>>();
  return async (ats: BoardSource, token: string): Promise<RawJob[] | null> => {
    const source = STAPPLY_SOURCES.find((one) => one === ats);
    const list = lists.get(ats);
    if (!source || !list?.some((seed) => seed.token === token)) return null;
    const read =
      reads.get(ats) ??
      held(source).then((jobs) =>
        readStapply(
          source,
          new Map(list.map((seed) => [seed.token, seed.company])),
          jobs,
          now,
          files,
        ),
      );
    reads.set(ats, read);
    const boards = await read;
    const jobs = boards.get(token) ?? null;
    boards.delete(token);
    return jobs;
  };
}

export type StapplyBoard = {
  ats: StapplySource;
  token: string;
  name: string;
  jobs: number;
  fresh: number;
  builders: number;
  places: Record<string, number>;
};

const BUILDERS = new Set<string | null>(["engineering", "data", "design", "product"]);

// What each board of a system holds, as discover-boards.ts counts a live one: its rules then pick the new employers and
// the startups among them. A board that repeats a few adverts (20 jobs or more, under one title in 20) is left out.
export async function stapplyBoards(
  source: StapplySource,
  now: number,
  files: StapplyFiles = STAPPLY_FILES,
): Promise<StapplyBoard[]> {
  const boards = new Map<string, StapplyBoard>();
  const titles = new Map<string, Set<string>>();
  if (!snapshotUsable(await files.manifest(), source, now)) return [];
  const boardOf = await boardReader(source, files);
  const columns = ["url", "company", "title", "country_iso", "posted_at"];
  for await (const rows of files.rows<StapplyRow>(`${source}/jobs.parquet`, columns))
    for (const row of rows) {
      const token = boardOf(row);
      // A few rows have no title.
      if (!token || !row.title) continue;
      const board = boards.get(token) ?? {
        ats: source,
        token,
        // Personio's host stands in for a name it doesn't give.
        name: row.company.replace(/\.jobs\.personio\.(?:com|de)$/, ""),
        jobs: 0,
        fresh: 0,
        builders: 0,
        places: {},
      };
      boards.set(token, board);
      const named = titles.get(token) ?? new Set();
      titles.set(token, named.add(row.title.trim().toLowerCase()));
      board.jobs += 1;
      if (now - (toTime(utc(row.posted_at)) ?? now) <= FRESH_MS) board.fresh += 1;
      if (BUILDERS.has(roleFamily(row.title))) board.builders += 1;
      const place = row.country_iso;
      if (place) board.places[place] = (board.places[place] ?? 0) + 1;
    }
  return [...boards.values()].filter(
    ({ token, jobs }) => jobs < 20 || titles.get(token)!.size * 20 >= jobs,
  );
}
