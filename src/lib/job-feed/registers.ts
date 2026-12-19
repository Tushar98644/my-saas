import { gunzipSync } from "node:zlib";
import { JobReadError } from "@/lib/jobs/errors";
import { USER_AGENT } from "@/lib/jobs/fetch";
import { parseJobtech } from "./parsers/jobtech";
import { MPSV_DUMP_URL, parseMpsv } from "./parsers/mpsv";
import type { RawJob } from "./parsers/shared";
import { robotsAllows } from "./robots";

// The public job registers (REGISTER_SOURCES): each read gives the whole current list, saved as one board's snapshot,
// so an ad the register drops closes as a board's job does (docs/job-sources.md, "Worldwide round").

export type RegisterFetch = {
  json: (url: URL) => Promise<unknown>;
  text: (url: URL) => Promise<string>;
  bytes: (url: URL, maxBytes: number) => Promise<Buffer>;
};

export const REGISTER_LIMITS = {
  // JobSearch answers at most offset 2,000 + 100 a query, so a window holding more is split in two.
  jobtechPage: 100,
  jobtechMaxOffset: 2_000,
  // The oldest ad still open is well inside this.
  jobtechDays: 400,
  jobtechRequests: 1_500,
  mpsvMaxBytes: 64 * 1024 * 1024,
} as const;

const JOBSEARCH = "https://jobsearch.api.jobtechdev.se/search";

export function jobtechUrl(after: number, before: number, offset: number): URL {
  const url = new URL(JOBSEARCH);
  const iso = (at: number) => new Date(at).toISOString().slice(0, 19);
  url.search = new URLSearchParams({
    "published-after": iso(after),
    "published-before": iso(before),
    limit: String(REGISTER_LIMITS.jobtechPage),
    offset: String(offset),
    sort: "pubdate-asc",
  }).toString();
  return url;
}

const totalOf = (data: unknown): number => {
  const total = (data as { total?: { value?: unknown } } | null)?.total?.value;
  return typeof total === "number" ? total : 0;
};

// Every open ad, by publication windows small enough for the API's offset limit. No key; "Ads are licensed under CC0".
export async function readJobtech(
  get: RegisterFetch,
  now: number,
  deadline: number,
): Promise<RawJob[]> {
  const out = new Map<string, RawJob>();
  let requests = 0;
  const ask = async (url: URL) => {
    if (++requests > REGISTER_LIMITS.jobtechRequests || Date.now() >= deadline)
      throw new JobReadError("timeout", { detail: "jobtech_budget" });
    return get.json(url);
  };
  const windows: [number, number][] = [[now - REGISTER_LIMITS.jobtechDays * 86_400_000, now]];
  while (windows.length > 0) {
    const [after, before] = windows.pop()!;
    const first = await ask(jobtechUrl(after, before, 0));
    const total = totalOf(first);
    if (total > REGISTER_LIMITS.jobtechMaxOffset + REGISTER_LIMITS.jobtechPage) {
      const middle = Math.floor((after + before) / 2);
      // A second can't be split further; take what the API gives for it.
      if (before - after > 1_000) {
        windows.push([after, middle], [middle, before]);
        continue;
      }
    }
    for (const raw of parseJobtech(first)) out.set(raw.externalId, raw);
    for (
      let offset = REGISTER_LIMITS.jobtechPage;
      offset < total && offset <= REGISTER_LIMITS.jobtechMaxOffset;
      offset += REGISTER_LIMITS.jobtechPage
    ) {
      for (const raw of parseJobtech(await ask(jobtechUrl(after, before, offset))))
        out.set(raw.externalId, raw);
    }
  }
  return [...out.values()];
}

// The nightly dump, after its host's robots.txt. One request a day, about 18 MB.
export async function readMpsv(get: RegisterFetch): Promise<RawJob[]> {
  const url = new URL(MPSV_DUMP_URL);
  let robots = "";
  try {
    robots = await get.text(new URL("/robots.txt", url));
  } catch (error) {
    if (!(error instanceof JobReadError && error.reason === "not_found")) throw error;
  }
  if (robots && !robotsAllows(robots, USER_AGENT.split("/")[0]!, url.pathname))
    throw new JobReadError("blocked", { detail: "robots" });
  const body = await get.bytes(url, REGISTER_LIMITS.mpsvMaxBytes);
  const json = body[0] === 0x1f && body[1] === 0x8b ? gunzipSync(body) : body;
  return parseMpsv(JSON.parse(json.toString("utf8")) as unknown);
}
