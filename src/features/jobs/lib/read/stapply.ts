import { asyncBufferFromUrl, parquetMetadataAsync, parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";
import { z } from "zod";
import { countryName, isCountryCode } from "@/features/eligibility/lib/places";
import { roleFamily } from "@/features/jobs/lib/match/roles";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { USER_AGENT } from "@/features/jobs/lib/posting/fetch";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { payFromFields } from "@/features/jobs/lib/facts/pay";
import { log } from "@/lib/log";
import { DAY_MS } from "@/lib/time";
import type { BoardSeed, BoardSource } from "../types";
import { parseAshby, parseGreenhouse, parseLever, parseWorkable, type RawJob } from "./parsers";
import { joinLocation, REMOTE_WORDS, typeFrom, withPlace } from "./parsers/shared";

// CC0 1.0, and robots.txt welcomes automated reads. Only systems we may read ourselves.
const FILE_SOURCES = [
  "greenhouse",
  "lever",
  "ashby",
  "workable",
  "teamtailor",
  "personio",
  "jazzhr",
  "softgarden",
  "jobvite",
] as const;
type FileSource = (typeof FILE_SOURCES)[number];
// Asking each site takes an hour or more, and Workable refuses us after about 500 reads.
export const WHOLE_FILES: ReadonlySet<BoardSource> = new Set(["workable", "teamtailor", "jazzhr"]);
// The added ones are read live: their rows lose places and pay, or a board takes a few requests.
export const STAPPLY_SOURCES = [
  ...FILE_SOURCES,
  "pinpoint",
  "gem",
  "talentsoft",
  "pageup",
  "hrmos",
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
  "country_iso",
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

const SHAPED: Record<
  "greenhouse" | "lever" | "ashby" | "workable",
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
            metadata: parsed<{ metadata?: unknown }>(row.raw, {}).metadata,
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
};

function salary(row: StapplyRow) {
  return {
    min: row.salary_min,
    max: row.salary_max,
    currency: row.salary_currency,
    interval: row.salary_period,
  };
}

function statedPay(row: StapplyRow): Pick<RawJob, "pay"> {
  const pay = payFromFields(salary(row));
  return pay ? { pay } : {};
}

function personioType(row: StapplyRow): RawJob["employmentType"] {
  const raw = parsed<{ employment_type?: string; schedule?: string }>(row.raw, {});
  const kind = raw.employment_type ?? "";
  if (/^(?:Werkstud|Working)/.test(kind)) return "part_time";
  if (/prak|pr[aá]cticas|intern|becario|stagiai/i.test(kind)) return "internship";
  if (/^Freelanc/.test(kind)) return "contract";
  if (/^(?:Tempor|Befristet$|Fixed-term)|bepaalde tijd$|determinada$/.test(kind))
    return "temporary";
  return typeFrom(raw.schedule);
}

function townOf(place: string): string {
  const [, town = place, code] =
    /^(?:.*?, (?=\d{4,5} ))?(?:\d{4,5} )?(.*?)(?:(?:^|, )([A-Z]{2}))?$/.exec(place) ?? [];
  return [town, country(code)].filter(Boolean).join(", ");
}

export const plainText = (markdown: string) =>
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
  source: FileSource,
  row: StapplyRow,
  company: string,
  token: string,
): RawJob | null {
  const closing =
    source === "lever" ? parsed<{ additionalPlain?: string }>(row.raw, {}).additionalPlain : "";
  const text = plainText([row.description, closing].filter(Boolean).join("\n\n"));
  if (
    source === "greenhouse" ||
    source === "lever" ||
    source === "ashby" ||
    source === "workable"
  ) {
    const [job] = SHAPED[source](row, company, token);
    return job ? { ...job, text } : null;
  }
  const places = (row.location ?? "")
    .replace(/\s+/g, " ")
    .split(source === "personio" ? /,(?! )/ : "; ")
    .map((place) => (source === "softgarden" ? townOf(place) : place));
  const location = joinLocation(places.slice(0, 3));
  const title = row.title.replace(/\s+/g, " ").trim();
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
  if (source === "softgarden") return { ...job, employmentType: typeFrom(row.commitment) };
  if (source === "jobvite") {
    const [, kind = "", place = ""] =
      /^((?:Hybrid )?Remote)?\s*,?\s*(.*)$/i.exec(location.replace(/\d+ Locations$/, "")) ?? [];
    const hybrid = /^hybrid/i.test(kind);
    return {
      ...job,
      title:
        /\n/.test(row.title) && title.endsWith(location)
          ? title.slice(0, -location.length).trim()
          : title,
      location: joinLocation([hybrid ? "Hybrid" : kind, place]),
      remote: !hybrid && (job.remote || row.is_remote === true),
      employmentType: typeFrom(row.employment_type),
      ...statedPay(row),
    };
  }
  if (source === "teamtailor") return { ...job, remote: job.remote || row.is_remote === true };
  if (source === "personio") {
    const employmentType = personioType(row);
    return {
      ...job,
      employmentType,
      seniority: employmentType === "internship" ? "intern" : null,
      url: `https://${token}.jobs.personio.de/job/${row.ats_id}?language=en`,
    };
  }
  const slug = title
    .replace(/(?<=^|\s)\p{Ll}/gu, (letter) => letter.toUpperCase())
    .replace(/[^\p{L}\p{N}\s]+/gu, "")
    .trim()
    .replace(/\s+/g, "-");
  return {
    ...job,
    company: row.company || company,
    employmentType: typeFrom(row.employment_type),
    ...statedPay(row),
    postedAt: null,
    url: `https://${token}.applytojob.com/apply/${row.ats_id}/${slug}`,
  };
}

// Workable's links name no employer, nor does an employer's own address: those go by name.
const BOARD_LINK: Partial<Record<StapplySource, RegExp>> = {
  greenhouse: /^https:\/\/(?:job-)?boards(?:\.eu)?\.greenhouse\.io\/([^/?#]+)/,
  lever: /^https:\/\/jobs\.lever\.co\/([^/?#]+)/,
  ashby: /^https:\/\/jobs\.ashbyhq\.com\/([^/?#]+)/,
  gem: /^https:\/\/jobs\.gem\.com\/([^/?#]+)/,
  teamtailor: /^https:\/\/([a-z0-9-]+)\.teamtailor\.com\//,
  personio: /^https:\/\/([a-z0-9-]+)\.jobs\.personio\.(?:de|com)\//,
  pinpoint: /^https:\/\/([a-z0-9-]+)\.pinpointhq\.com\//,
  jazzhr: /^https:\/\/([a-z0-9-]+)\.applytojob\.com\//,
  softgarden: /^https:\/\/([a-z0-9-]+)\.(?:career\.)?softgarden\.(?:de|io)\//,
  jobvite: /^https:\/\/jobs\.jobvite\.com\/([^/?#]+)\/job\//,
  talentsoft: /^https:\/\/([a-z0-9-]+)\.talent-soft\.com\//,
  pageup: /^https:\/\/careers\.pageuppeople\.com\/(\d+)\/cw\//,
  hrmos: /^https:\/\/hrmos\.co\/pages\/([^/?#]+)\//,
};

type Named = { ats: string; name: string; slug: string };
export type StapplyFiles = {
  manifest: () => Promise<unknown>;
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
      // Pinpoint's parser takes only its own host, and a PageUp slug isn't its client number.
      if (ats === source && source !== "pinpoint" && source !== "pageup")
        slugs.set(name, slugs.has(name) ? null : slug);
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
        // The posts are nine tenths of a file: only the pages with wanted rows are read.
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
  stale_sources: z.record(z.string(), z.string()).default({}),
});

export function snapshotUsable(
  manifest: unknown,
  source: StapplySource | "workday",
  now: number,
): boolean {
  const { data } = Manifest.safeParse(manifest);
  const at = toTime(data?.stale_sources[source] ?? data?.generated_at);
  return Boolean(data?.by_ats[source]?.rows) && at !== null && now - at <= SNAPSHOT_MAX_AGE_MS;
}

// Null when it holds under half of the jobs we have from it: a bad snapshot never closes a job.
export async function readStapply(
  source: FileSource,
  boards: ReadonlyMap<string, string>,
  held: number,
  now: number,
  files: StapplyFiles = STAPPLY_FILES,
): Promise<Map<string, RawJob[]> | null> {
  const jobs = new Map<string, RawJob[]>();
  let count = 0;
  try {
    if (!snapshotUsable(await files.manifest(), source, now)) throw new Error("no fresh file");
    const boardOf = await boardReader(source, files);
    const wants = (row: StapplyRow) =>
      !row.is_stale &&
      now - (toTime(row.fetched_at) ?? 0) <= SNAPSHOT_MAX_AGE_MS &&
      Boolean(row.title) &&
      boards.has(boardOf(row) ?? "");
    for await (const rows of files.rows(`${source}/jobs.parquet`, COLUMNS, wants))
      for (const row of rows) {
        const token = boardOf(row)!;
        const job = stapplyJob(source, row, boards.get(token)!, token);
        if (!job) continue;
        const placed = withPlace([job], country(row.country_iso ?? undefined));
        const list = jobs.get(token);
        if (list) list.push(...placed);
        else jobs.set(token, placed);
        count += 1;
      }
    if (count * 2 < held) throw new Error(`${count} jobs, ${held} held`);
    return jobs;
  } catch (error) {
    const reason = error instanceof Error ? error.message.slice(0, 200) : "unknown";
    log.warn("jobs.stapply_skipped", { source, reason });
    return null;
  }
}

export function stapplyReads(
  seeds: readonly BoardSeed[],
  held: (source: FileSource) => Promise<number>,
  now: number,
  files: StapplyFiles = STAPPLY_FILES,
) {
  const lists = Map.groupBy(seeds, ({ ats }) => ats);
  const reads = new Map<BoardSource, ReturnType<typeof readStapply>>();
  return async (ats: BoardSource, token: string, open = 0): Promise<RawJob[] | null> => {
    const source = FILE_SOURCES.find((one) => one === ats);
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
    // With no file these wait for the next one: a live read's "not found" would close their jobs.
    const named = source === "jobvite" || source === "softgarden";
    if (named ? !boards?.has(token) : !boards && source === "personio")
      throw new JobReadError("unreachable", { detail: "stapply_file" });
    const jobs = boards?.get(token) ?? null;
    boards?.delete(token);
    // The file lacks some jobs of a few boards: one that seems to lose over a tenth is asked itself.
    return WHOLE_FILES.has(source) && jobs && jobs.length < open * 0.9 ? null : jobs;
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

// A board that repeats a few adverts (20 jobs or more, under one title in 20) is left out.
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
      if (!token || !row.title) continue;
      const board = boards.get(token) ?? {
        ats: source,
        token,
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
