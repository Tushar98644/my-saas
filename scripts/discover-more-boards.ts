// bun scripts/discover-more-boards.ts [--probe] [--write] [--dry] [--hours N] [--storesignal FILE] [--wikidata]
// Finds more company boards on the applicant-tracking systems we read (docs/job-sources.md, "More boards"),
// startups or not, and says why each startup counts as one.
// --probe [--skip a,b]: asks each candidate board's public API once, one queue per service at a gentle pace, and stops a
//   service at its first 429, 403 or challenge page (a tenant host's own 403 skips only that tenant).
//   Candidates: StoreSignal's CC BY 4.0 board list (--storesignal, its boards.csv), the Common Crawl boards that
//   scripts/discover-startup-boards.ts saw, and Lever tokens guessed from Wikidata company names (--wikidata).
// --cc-fetch: reads older Common Crawl URL indexes for every service above (CC_CRAWLS), cached, 1 request a second.
// --names: asks board pages for the company names the APIs don't give.
// --write: writes src/lib/job-feed/seeds-found.ts from the probes. --dry: prints the counts only.
// --add: keeps every board seeds-found.ts has and adds the live ones in the probe cache that no list took yet (with
//   --dry, only says which).
// Probes are cached in node_modules/.cache/more-boards, so a run can stop and carry on.
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import {
  parseAshby,
  parseGem,
  parseHomerun,
  parseGreenhouse,
  parseLever,
  parsePersonio,
  parsePinpoint,
  parseRecruitee,
  parseTeamtailor,
  parseWorkable,
  type RawJob,
} from "../src/lib/job-feed/parsers";
import { robotsAllows } from "../src/lib/job-feed/robots";
import { roleFamily } from "../src/lib/job-feed/roles";
import { BOARD_SEEDS } from "../src/lib/job-feed/seeds";
import { FOUND_BOARDS } from "../src/lib/job-feed/seeds-found";
import type { BoardSeed } from "../src/lib/job-feed/types";
import { decodeEntities } from "../src/lib/jobs/html";
import {
  commonCrawlTokens,
  norm,
  NOT_STARTUP,
  NOT_STARTUP_NAME,
  RULES,
  ycBatch,
  ycStartup,
  type Probe as StartupProbe,
  type YcCompany,
} from "./discover-startup-boards";

const ROOT = process.cwd();
const CACHE = path.join(ROOT, "node_modules/.cache/more-boards");
const STARTUP_CACHE = path.join(ROOT, "node_modules/.cache/startup-boards");
const PROBES = path.join(CACHE, "probes.jsonl");
const OUT = path.join(ROOT, "src/lib/job-feed/seeds-found.ts");
const UA = "OttoResumeBot/1.0";
const DAY_MS = 24 * 60 * 60 * 1_000;
const FRESH_MS = 90 * DAY_MS;
const PROBE_TTL_MS = 7 * DAY_MS;

type Ats =
  | "greenhouse"
  | "lever"
  | "ashby"
  | "workable"
  | "recruitee"
  | "personio"
  | "pinpoint"
  | "teamtailor"
  | "gem"
  | "homerun";
const ATS: readonly Ats[] = [
  "greenhouse",
  "lever",
  "ashby",
  "workable",
  "recruitee",
  "personio",
  "pinpoint",
  "teamtailor",
  "gem",
  "homerun",
];
// One queue per service; tenant-host services (one host per employer) are paced as one service, as the ingest does.
const SPACING: Record<Ats, number> = {
  greenhouse: 600,
  ashby: 700,
  lever: 1_100,
  workable: 5_000,
  recruitee: 1_000,
  personio: 1_000,
  pinpoint: 1_000,
  teamtailor: 1_000,
  gem: 700,
  homerun: 1_000,
};
const TENANT_HOSTS = new Set<Ats>(["recruitee", "personio", "pinpoint", "teamtailor"]);
const HOST_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TOKEN = /^[a-z0-9][a-z0-9._-]{0,99}$/i;

const has = (flag: string) => process.argv.includes(flag);
const argOf = (flag: string) => {
  const at = process.argv.indexOf(flag);
  return at === -1 ? null : (process.argv[at + 1] ?? null);
};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const keyOf = (ats: string, token: string) => `${ats}:${token.toLowerCase()}`;

// A board a candidate list names, and why it's on the list.
type Candidate = {
  ats: Ats;
  token: string;
  // The company as the list names it; null when only the board can say.
  name: string | null;
  source: "storesignal" | "crawl" | "crawl-old" | "wikidata" | "cache";
  // For a guessed Lever token: words its jobs must name (the company, its website).
  words?: string[];
  seen?: number;
};

type Probe = {
  key: string;
  at: number;
  status: "ok" | "none" | "fail";
  jobs: number;
  fresh: number;
  tech: number;
  name: string | null;
  hits: string[];
};

// --- Fetching ---

function listUrl(ats: Ats, token: string): string {
  const t = encodeURIComponent(token);
  switch (ats) {
    // Without content=true and details=true: the list says enough to count, at a tenth of the bytes.
    case "greenhouse":
      return `https://boards-api.greenhouse.io/v1/boards/${t}/jobs`;
    case "lever":
      return `https://api.lever.co/v0/postings/${t}?mode=json`;
    case "ashby":
      return `https://api.ashbyhq.com/posting-api/job-board/${t}`;
    case "workable":
      return `https://apply.workable.com/api/v1/widget/accounts/${t}`;
    case "recruitee":
      return `https://${token}.recruitee.com/api/offers/`;
    case "personio":
      return `https://${token}.jobs.personio.de/xml?language=en`;
    case "pinpoint":
      return `https://${token}.pinpointhq.com/postings.json`;
    case "teamtailor":
      return `https://${token}.teamtailor.com/jobs.rss?per_page=200`;
    case "gem":
      return `https://api.gem.com/job_board/v0/${t}/job_posts/`;
    case "homerun":
      return `https://feed.homerun.co/${t}`;
  }
}

const ROBOTS_SAMPLE: Record<Ats, string> = {
  greenhouse: "https://boards-api.greenhouse.io/robots.txt",
  lever: "https://api.lever.co/robots.txt",
  ashby: "https://api.ashbyhq.com/robots.txt",
  workable: "https://apply.workable.com/robots.txt",
  recruitee: "",
  personio: "",
  pinpoint: "",
  teamtailor: "",
  gem: "https://api.gem.com/robots.txt",
  homerun: "https://feed.homerun.co/robots.txt",
};

class Stop extends Error {}
const stopped = new Map<Ats, string>();

async function get(
  ats: Ats,
  url: string,
  redirect: RequestRedirect = "manual",
): Promise<{ status: number; body: string }> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json, application/xml;q=0.9, */*;q=0.5" },
      redirect,
      signal: AbortSignal.timeout(25_000),
    });
    const body = res.status === 200 ? await res.text() : "";
    // A challenge page names itself in its title or loads the challenge script; a normal page may still mention reCAPTCHA.
    const title = /<title>([^<]*)<\/title>/i.exec(body.slice(0, 5_000))?.[1] ?? "";
    if (
      /just a moment|attention required|captcha|access denied|are you a robot|verify you are human/i.test(
        title,
      ) ||
      /cdn-cgi\/challenge-platform|cf-chl-/i.test(body.slice(0, 20_000))
    )
      throw new Stop(`${ats}: challenge page at ${url}`);
    return { status: res.status, body };
  } catch (error) {
    if (error instanceof Stop) throw error;
    return { status: 0, body: "" };
  }
}

// Robots rules for one path; a missing file (4xx) means no rules (RFC 9309).
async function allowed(ats: Ats, url: string): Promise<boolean> {
  const robots = new URL("/robots.txt", url).toString();
  // RFC 9309: a robots.txt redirect is followed (Teamtailor sends custom-domain sites to their own host).
  const { status, body } = await get(ats, robots, "follow");
  if (status !== 200) return status !== 0 && status < 500;
  return robotsAllows(body, "OttoResumeBot", new URL(url).pathname);
}

// --- Probes ---

const probes = new Map<string, Probe>();
function loadProbes() {
  if (!existsSync(PROBES)) return;
  for (const line of readFileSync(PROBES, "utf8").split("\n"))
    if (line) {
      const probe = JSON.parse(line) as Probe;
      probes.set(probe.key, probe);
    }
}
function saveProbe(probe: Probe) {
  probes.set(probe.key, probe);
  appendFileSync(PROBES, `${JSON.stringify(probe)}\n`);
}

function parse(ats: Ats, token: string, body: string): { jobs: RawJob[]; name: string | null } {
  if (ats === "homerun") {
    const title = /<author>\s*<name>([^<]*)<\/name>/.exec(body)?.[1] ?? null;
    const name = title
      ? decodeEntities(title).replace(
          /^(Werken bij|Careers at|Jobs at|Work at|Arbeiten bei)\s+/i,
          "",
        )
      : null;
    return { jobs: parseHomerun(body, ""), name };
  }
  if (ats === "teamtailor") {
    const title = /<channel>\s*<title>([^<]*)<\/title>/.exec(body)?.[1] ?? null;
    return { jobs: parseTeamtailor(body, ""), name: title ? decodeEntities(title) : null };
  }
  if (ats === "personio")
    return { jobs: parsePersonio(body, "", `${token}.jobs.personio.de`), name: null };
  const data = JSON.parse(body) as unknown;
  switch (ats) {
    case "greenhouse": {
      const first = (data as { jobs?: { company_name?: unknown }[] }).jobs?.[0]?.company_name;
      return { jobs: parseGreenhouse(data, ""), name: typeof first === "string" ? first : null };
    }
    case "lever":
      return { jobs: parseLever(data, ""), name: null };
    case "ashby":
      return { jobs: parseAshby(data, ""), name: null };
    case "workable": {
      const name = (data as { name?: unknown }).name;
      return { jobs: parseWorkable(data, "", token), name: typeof name === "string" ? name : null };
    }
    case "recruitee": {
      const first = (data as { offers?: { company_name?: unknown }[] }).offers?.[0]?.company_name;
      return {
        jobs: parseRecruitee(data, "", token),
        name: typeof first === "string" ? first : null,
      };
    }
    case "pinpoint":
      return { jobs: parsePinpoint(data, "", `${token}.pinpointhq.com`), name: null };
    case "gem":
      return { jobs: parseGem(data, ""), name: null };
  }
}

const TECH = new Set(["engineering", "data", "design", "product"]);

async function probe(candidate: Candidate, now: number): Promise<Probe> {
  const key = keyOf(candidate.ats, candidate.token);
  const cached = probes.get(key);
  if (cached && now - cached.at < PROBE_TTL_MS) return cached;
  const { status, body } = await get(candidate.ats, listUrl(candidate.ats, candidate.token));
  if (status === 429) throw new Stop(`${candidate.ats}: 429 at ${candidate.token}`);
  if (status === 403 && !TENANT_HOSTS.has(candidate.ats))
    throw new Stop(`${candidate.ats}: 403 at ${candidate.token}`);
  const result: Probe = {
    key,
    at: now,
    status: "fail",
    jobs: 0,
    fresh: 0,
    tech: 0,
    name: null,
    hits: [],
  };
  if ([301, 302, 303, 307, 308, 404, 410].includes(status)) result.status = "none";
  else if (status === 200) {
    try {
      const read = parse(candidate.ats, candidate.token, body);
      const text = read.jobs
        .map((job) => `${job.text} ${job.url}`.toLowerCase())
        .join(" ")
        .slice(0, 200_000);
      Object.assign(result, {
        status: read.jobs.length > 0 ? "ok" : "none",
        jobs: read.jobs.length,
        // The ingest keeps a job with no date from its first read, so it counts as fresh here too.
        fresh: read.jobs.filter((job) => job.postedAt === null || now - job.postedAt <= FRESH_MS)
          .length,
        tech: read.jobs.filter((job) => TECH.has(roleFamily(job.title) ?? "")).length,
        name: read.name,
        hits: (candidate.words ?? []).filter((word) => text.includes(word)),
      });
    } catch {
      result.status = "none";
    }
  }
  saveProbe(result);
  return result;
}

const NAMED_BY_PAGE = ["ashby", "lever", "pinpoint", "personio", "gem"] as const;
async function boardName(ats: (typeof NAMED_BY_PAGE)[number], token: string): Promise<void> {
  const host =
    ats === "ashby"
      ? "jobs.ashbyhq.com"
      : ats === "gem"
        ? "jobs.gem.com"
        : ats === "lever"
          ? "jobs.lever.co"
          : ats === "pinpoint"
            ? `${token}.pinpointhq.com`
            : `${token}.jobs.personio.de`;
  const page =
    ats === "ashby" || ats === "lever" || ats === "gem"
      ? `https://${host}/${encodeURIComponent(token)}`
      : `https://${host}/`;
  const { status, body } = await get(ats, page);
  if (status === 429 || status === 403) throw new Stop(`${host}: ${status} at ${token}`);
  const title = /<title>([^<]*)<\/title>/i.exec(body)?.[1]?.trim() ?? "";
  const name =
    status === 200 && title
      ? cleanName(
          title
            .replace(/^(Jobs|Careers)\s+(at|-|\|)\s+/i, "")
            .replace(/\s*[-|–]?\s*(Jobs|Careers|Current Vacancies|Vacancies)$/i, ""),
        ) || null
      : null;
  saveProbe({
    key: `name:${keyOf(ats, token)}`,
    at: Date.now(),
    status: name ? "ok" : "fail",
    jobs: 0,
    fresh: 0,
    tech: 0,
    name,
    hits: [],
  });
}

// --- Candidates ---

// RFC 4180 rows: quoted fields may hold commas and doubled quotes.
function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows;
}

// Without what the page adds to the name: "Jobs @ Acme", "Acme - Karriere", "Acme Early Careers".
const CAREERS =
  "(?:(?:early |all |contract |linkedin |operations |corporate )?(?:careers(?: opportunities| page)?|career (?:opportunities|page)|jobs)|karriere(?:seite)?|open positions|offene stellen|stellenangebote)";
const CAREERS_FIRST = new RegExp(
  `^(?:${CAREERS}|trabajos|join (?:the team|our team))(?:\\s+(?:at|bei|en)\\s+|\\s*[-@:|]\\s*)`,
  "i",
);
const CAREERS_LAST = new RegExp(`(?:\\s*[-|:]\\s*|\\s+)${CAREERS}(?:\\s*\\([A-Z]{2}\\))?$`, "i");
const cleanName = (name: string) =>
  decodeEntities(name)
    .replace(/\s+/g, " ")
    .trim()
    .replace(CAREERS_FIRST, "")
    .replace(CAREERS_LAST, "")
    .slice(0, 80);
// Gem names some boards by their web address: "acme.com" is "Acme" there. Elsewhere impact.com is the brand.
const gemName = (name: string) =>
  name.replace(
    /^([a-z0-9-]+)\.(?:com|org)$/,
    (_, word: string) => word[0]!.toUpperCase() + word.slice(1),
  );

// What another list already reads; with --add, what this one reads too.
const OTHERS = has("--add")
  ? BOARD_SEEDS
  : BOARD_SEEDS.filter((seed) => !FOUND_BOARDS.includes(seed));
const SEEDED = new Set(OTHERS.map((seed) => keyOf(seed.ats, seed.token)));
// Compared without "Careers" and the like: "Acme" must not join a list that already has "Acme Careers".
const SEEDED_NAMES = new Set(
  OTHERS.flatMap((seed) => [norm(seed.company), norm(cleanName(seed.company))]),
);

function tokenOk(ats: Ats, token: string): boolean {
  if (!TOKEN.test(token)) return false;
  return !TENANT_HOSTS.has(ats) || HOST_LABEL.test(token);
}

// StoreSignal's list: ats, slug, company_name, open_jobs, board_url, api_url (verified 2026-12-04).
function storeSignal(file: string): Candidate[] {
  const rows = csvRows(readFileSync(file, "utf8"));
  const head = rows.shift() ?? [];
  const at = (name: string) => head.indexOf(name);
  const out: Candidate[] = [];
  for (const row of rows) {
    const ats = row[at("ats")] as Ats;
    if (!ATS.includes(ats)) continue;
    let token = (row[at("slug")] ?? "").trim();
    if (ats !== "ashby") token = token.toLowerCase();
    if (!tokenOk(ats, token) || SEEDED.has(keyOf(ats, token))) continue;
    // Some rows name only a legal form ("GmbH"); the board's page names the company then.
    const listed = cleanName(row[at("company_name")] ?? "");
    const name = norm(listed) ? listed : null;
    out.push({ ats, token, name, source: "storesignal", seen: Number(row[at("open_jobs")]) || 0 });
  }
  return out;
}

// Common Crawl boards the startup script saw: those it found live are probed again; Workable ones it never asked.
function crawl(): Candidate[] {
  const startupProbes = new Map<string, StartupProbe>();
  const file = path.join(STARTUP_CACHE, "probes.jsonl");
  if (existsSync(file))
    for (const line of readFileSync(file, "utf8").split("\n"))
      if (line) {
        const probe = JSON.parse(line) as StartupProbe;
        startupProbes.set(probe.key, probe);
      }
  const names = new Map<string, string>();
  for (const probe of startupProbes.values())
    if (probe.key.startsWith("name:") && probe.name) names.set(probe.key.slice(5), probe.name);
  const out: Candidate[] = [];
  for (const [key, entry] of commonCrawlTokens()) {
    const ats = entry.ats as Ats;
    if (SEEDED.has(key) || !tokenOk(ats, entry.token)) continue;
    if (ats !== "workable" && startupProbes.get(key)?.status !== "ok") continue;
    out.push({
      ats,
      token: entry.token,
      name: names.get(key) ?? null,
      source: "crawl",
      seen: entry.seen,
    });
  }
  return out;
}

// --- Older Common Crawl crawls, every service we read (--cc-fetch, then candidates "crawl-old") ---

// Crawls back to late 2025; the startup script's cache already has 2026-25 to -47 for the path-based hosts.
const CC_CRAWLS = [
  "CC-MAIN-2026-47",
  "CC-MAIN-2026-43",
  "CC-MAIN-2026-39",
  "CC-MAIN-2026-34",
  "CC-MAIN-2026-30",
  "CC-MAIN-2026-25",
  "CC-MAIN-2026-21",
  "CC-MAIN-2026-17",
  "CC-MAIN-2026-12",
  "CC-MAIN-2026-08",
  "CC-MAIN-2026-04",
  "CC-MAIN-2025-51",
  "CC-MAIN-2025-47",
];
// SURT key prefixes: board paths on shared hosts, and every tenant subdomain of the tenant-host services.
const CC_PREFIXES = [
  "co,lever,jobs)",
  "com,ashbyhq,jobs)",
  "io,greenhouse,boards)",
  "io,greenhouse,job-boards)",
  "com,workable,apply)",
  "com,teamtailor,",
  "com,recruitee,",
  "de,personio,jobs,",
  "com,pinpointhq,",
  "com,gem,jobs)",
  "co,homerun,",
];
const CC_DATA = "https://data.commoncrawl.org/cc-index/collections";
const PATH_HOSTS: Record<string, Ats> = {
  "jobs.lever.co": "lever",
  "jobs.ashbyhq.com": "ashby",
  "boards.greenhouse.io": "greenhouse",
  "job-boards.greenhouse.io": "greenhouse",
  "apply.workable.com": "workable",
  "jobs.gem.com": "gem",
};
const SUB_HOSTS: [string, Ats][] = [
  [".teamtailor.com", "teamtailor"],
  [".recruitee.com", "recruitee"],
  [".jobs.personio.de", "personio"],
  [".pinpointhq.com", "pinpoint"],
  [".homerun.co", "homerun"],
];
const NOT_TOKENS = new Set(
  "embed api v1 jobs job careers static assets favicon.ico robots.txt sitemap.xml b meeting _next www app en de fr es nl sv help support status cdn img images login signin career feed 404".split(
    " ",
  ),
);

// Common Crawl's data host asks crawlers to stay off but welcomes downloads over https; one request at a time.
async function fetchCrawls() {
  const dir = path.join(CACHE, "cc");
  mkdirSync(dir, { recursive: true });
  for (const crawl of CC_CRAWLS) {
    const idx = path.join(dir, `${crawl}.idx`);
    if (!existsSync(idx)) {
      const res = await fetch(`${CC_DATA}/${crawl}/indexes/cluster.idx`, {
        headers: { "User-Agent": UA },
      });
      if (!res.ok || !res.body) {
        console.log(`${crawl}: cluster.idx answered ${res.status}`);
        continue;
      }
      const keep: string[] = [];
      let prev = "";
      let rest = "";
      const decoder = new TextDecoder();
      for await (const chunk of res.body) {
        const lines = (rest + decoder.decode(chunk, { stream: true })).split("\n");
        rest = lines.pop() ?? "";
        for (const line of lines) {
          if (CC_PREFIXES.some((prefix) => line.startsWith(prefix))) {
            if (prev && !keep.includes(prev)) keep.push(prev);
            keep.push(line);
          }
          prev = line;
        }
      }
      writeFileSync(idx, `${keep.join("\n")}\n`);
    }
    const lines = readFileSync(idx, "utf8").split("\n").filter(Boolean);
    let read = 0;
    for (const line of lines) {
      const [, shard, offset, length, block] = line.split("\t");
      const file = path.join(dir, `${crawl}.${block}.txt`);
      if (!shard || existsSync(file)) continue;
      const start = Number(offset);
      const res = await fetch(`${CC_DATA}/${crawl}/indexes/${shard}`, {
        headers: { "User-Agent": UA, Range: `bytes=${start}-${start + Number(length) - 1}` },
      });
      if (res.status === 403 || res.status === 429 || res.status === 503) {
        console.log(`STOPPED common crawl: ${res.status} on ${crawl}`);
        return;
      }
      if (res.status !== 206) continue;
      const text = new TextDecoder().decode(gunzipSync(Buffer.from(await res.arrayBuffer())));
      const urls = text
        .split("\n")
        .filter((row) => CC_PREFIXES.some((prefix) => row.startsWith(prefix)))
        .map((row) => /"url": "([^"]+)"/.exec(row)?.[1] ?? "")
        .filter(Boolean);
      writeFileSync(file, urls.join("\n"));
      read += 1;
      await sleep(1_000);
    }
    console.log(`common crawl ${crawl}: ${lines.length} blocks, ${read} read now`);
  }
}

function crawlTokens(): Map<string, { ats: Ats; token: string; seen: number }> {
  const dir = path.join(CACHE, "cc");
  const out = new Map<string, { ats: Ats; token: string; seen: number }>();
  if (!existsSync(dir)) return out;
  for (const file of readdirSync(dir)) {
    if (!file.endsWith(".txt")) continue;
    for (const line of readFileSync(path.join(dir, file), "utf8").split("\n")) {
      let url: URL;
      try {
        url = new URL(line.trim());
      } catch {
        continue;
      }
      const host = url.hostname.toLowerCase();
      let ats: Ats | undefined = PATH_HOSTS[host];
      let token = "";
      if (ats) {
        token = url.pathname.split("/").filter(Boolean)[0] ?? "";
        if (ats === "greenhouse" && token === "embed") token = url.searchParams.get("for") ?? "";
        try {
          token = decodeURIComponent(token);
        } catch {
          continue;
        }
      } else {
        const match = SUB_HOSTS.find(([suffix]) => host.endsWith(suffix));
        if (!match) continue;
        ats = match[1];
        token = host.slice(0, -match[0].length).split(".").pop() ?? "";
      }
      if (!token || NOT_TOKENS.has(token.toLowerCase())) continue;
      if (ats !== "ashby") token = token.toLowerCase();
      if (!tokenOk(ats, token)) continue;
      const key = keyOf(ats, token);
      const entry = out.get(key) ?? { ats, token, seen: 0 };
      entry.seen += 1;
      out.set(key, entry);
    }
  }
  return out;
}

// Boards only the older crawls (or the tenant-host prefixes) found; boards known from other lists come first.
function crawlOld(): Candidate[] {
  return [...crawlTokens().entries()]
    .filter(([key]) => !SEEDED.has(key))
    .sort((a, b) => b[1].seen - a[1].seen)
    .map(([, entry]) => ({
      ats: entry.ats,
      token: entry.token,
      name: null,
      source: "crawl-old" as const,
      seen: entry.seen,
    }));
}

// --- Wikidata (CC0): young private companies, as startup evidence and Lever guesses ---

type WikiCompany = {
  name: string;
  site: string | null;
  founded: number;
  staff: number | null;
  links: number;
};

// Wikidata's own query service disallows /sparql in its robots.txt, so this reads QLever's public Wikidata endpoint
// (University of Freiburg; no robots.txt). Private (no stock exchange, no parent), not dissolved, founded 2010 or later.
const WIKIDATA_ENDPOINT = "https://qlever.dev/api/wikidata";
const WIKIDATA_QUERY = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
SELECT ?item ?itemLabel ?inception ?website ?staff ?links WHERE {
  VALUES ?type { wd:Q4830453 wd:Q6881511 wd:Q783794 wd:Q1589009 wd:Q18388277 wd:Q130802 }
  ?item wdt:P31 ?type ; wdt:P571 ?inception ; wdt:P856 ?website ; rdfs:label ?itemLabel .
  FILTER(LANG(?itemLabel) = "en")
  FILTER(YEAR(?inception) >= 2010)
  FILTER NOT EXISTS { ?item wdt:P414 ?exchange }
  FILTER NOT EXISTS { ?item wdt:P576 ?ended }
  FILTER NOT EXISTS { ?item wdt:P749 ?parent }
  OPTIONAL { ?item wdt:P1128 ?staff }
  OPTIONAL { ?item wikibase:sitelinks ?links }
}`;

async function wikidata(): Promise<WikiCompany[]> {
  const file = path.join(CACHE, "wikidata.json");
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as WikiCompany[];
  const res = await fetch(WIKIDATA_ENDPOINT, {
    method: "POST",
    body: new URLSearchParams({ query: WIKIDATA_QUERY }),
    headers: { "User-Agent": UA, Accept: "application/sparql-results+json" },
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`wikidata answered ${res.status}`);
  type Cell = { value: string } | undefined;
  const rows = ((await res.json()) as { results: { bindings: Record<string, Cell>[] } }).results
    .bindings;
  const byItem = new Map<string, WikiCompany>();
  for (const row of rows) {
    const name = row.itemLabel?.value ?? "";
    if (!name || /^Q\d+$/.test(name)) continue;
    const founded = Number((row.inception?.value ?? "").slice(0, 4));
    const prior = byItem.get(row.item!.value);
    const staff = row.staff ? Number(row.staff.value) : null;
    byItem.set(row.item!.value, {
      name,
      site: prior?.site ?? row.website?.value ?? null,
      founded: Math.min(founded, prior?.founded ?? founded),
      staff: Math.max(staff ?? 0, prior?.staff ?? 0) || null,
      links: Number(row.links?.value ?? 0),
    });
  }
  const list = [...byItem.values()];
  writeFileSync(file, JSON.stringify(list));
  return list;
}

const siteStem = (site: string | null) => {
  if (!site) return null;
  try {
    const host = new URL(site).hostname.replace(/^www\./, "").toLowerCase();
    return { host, stem: host.split(".")[0] ?? "" };
  } catch {
    return null;
  }
};

// Lever can't be found through Common Crawl (its robots.txt keeps the crawler out), so tokens are guessed.
function leverGuesses(companies: WikiCompany[]): Candidate[] {
  const out: Candidate[] = [];
  const seen = new Set<string>();
  for (const company of [...companies].sort((a, b) => b.links - a.links)) {
    if ((company.staff ?? 0) > RULES.maxPeople || SEEDED_NAMES.has(norm(company.name))) continue;
    const site = siteStem(company.site);
    const named = company.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    for (const token of new Set([site?.stem ?? "", named])) {
      if (
        token.length < 3 ||
        !TOKEN.test(token) ||
        SEEDED.has(keyOf("lever", token)) ||
        seen.has(token)
      )
        continue;
      seen.add(token);
      const words = [company.name.toLowerCase(), site?.host ?? ""].filter(
        (word) => word.length >= 4,
      );
      out.push({ ats: "lever", token, name: company.name, source: "wikidata", words });
    }
  }
  return out;
}

// --- Running ---

async function runProbe() {
  mkdirSync(CACHE, { recursive: true });
  loadProbes();
  const now = Date.now();
  const stopAt = now + Number(argOf("--hours") ?? 3) * 60 * 60 * 1_000;
  const file = argOf("--storesignal");
  const lists: Candidate[] = [...(file ? storeSignal(file) : []), ...crawl(), ...crawlOld()];
  if (has("--wikidata")) lists.push(...leverGuesses(await wikidata()));
  const queues = new Map<Ats, Candidate[]>(ATS.map((ats) => [ats, []]));
  const queued = new Set<string>();
  for (const candidate of lists) {
    const key = keyOf(candidate.ats, candidate.token);
    if (queued.has(key)) continue;
    queued.add(key);
    queues.get(candidate.ats)!.push(candidate);
  }
  // --skip workable,lever: leaves a service out, such as one that refused this day.
  const skip = new Set((argOf("--skip") ?? "").split(","));
  for (const ats of ATS) if (skip.has(ats)) queues.set(ats, []);
  for (const ats of ATS) console.log(`${ats}: ${queues.get(ats)!.length} candidates`);
  await Promise.all(
    ATS.map(async (ats) => {
      try {
        if (ROBOTS_SAMPLE[ats] && !(await allowed(ats, listUrl(ats, "x"))))
          throw new Stop(`${ats}: robots.txt disallows the list`);
        let refused = 0;
        let done = 0;
        for (const candidate of queues.get(ats)!) {
          if (Date.now() > stopAt) break;
          const fresh = probes.get(keyOf(ats, candidate.token));
          if (fresh && now - fresh.at < PROBE_TTL_MS) continue;
          // Each tenant host has its own robots.txt (some employers set Disallow: /): read it for every tenant and
          // skip only that tenant when it says no.
          if (TENANT_HOSTS.has(ats)) {
            const ok = await allowed(ats, listUrl(ats, candidate.token));
            await sleep(SPACING[ats]);
            if (!ok) {
              saveProbe({
                key: keyOf(ats, candidate.token),
                at: now,
                status: "none",
                jobs: 0,
                fresh: 0,
                tech: 0,
                name: null,
                hits: ["robots"],
              });
              continue;
            }
          }
          const result = await probe(candidate, now);
          refused = result.status === "fail" ? refused + 1 : 0;
          if (refused >= 5) throw new Stop(`${ats}: 5 failures in a row at ${candidate.token}`);
          if (++done % 200 === 0) console.log(`${ats}: ${done} probed`);
          await sleep(SPACING[ats]);
        }
        console.log(`${ats}: done (${done} probed)`);
      } catch (error) {
        if (!(error instanceof Stop)) throw error;
        stopped.set(ats, error.message);
        console.log(`STOPPED ${error.message}`);
      }
    }),
  );
}

// Boards whose list gives no company name (Ashby, Lever, Pinpoint, and StoreSignal rows without one): its page title.
async function runNames() {
  loadProbes();
  const file = argOf("--storesignal");
  const named = new Map<string, string | null>();
  for (const candidate of [...(file ? storeSignal(file) : []), ...crawl(), ...crawlOld()])
    named.set(keyOf(candidate.ats, candidate.token), candidate.name);
  const want = [...probes.values()].filter((probe) => {
    if (
      probe.status !== "ok" ||
      probe.fresh < RULES.minFresh ||
      probe.name ||
      probes.has(`name:${probe.key}`)
    )
      return false;
    if (has("--add")) return !SEEDED.has(probe.key);
    return named.has(probe.key) && !named.get(probe.key);
  });
  await Promise.all(
    NAMED_BY_PAGE.map(async (ats) => {
      try {
        for (const probe of want) {
          if (!probe.key.startsWith(`${ats}:`)) continue;
          await boardName(ats, probe.key.slice(ats.length + 1));
          await sleep(SPACING[ats]);
        }
      } catch (error) {
        if (!(error instanceof Stop)) throw error;
        console.log(`STOPPED ${error.message}`);
      }
    }),
  );
  console.log(`names: ${want.length} asked`);
}

// --- Choosing and writing ---

// Second boards, job boards, staffing and participant pools: not one employer's own openings.
const NOT_EMPLOYER =
  /staffing|recruit|talent (partners|community|network|pool|solutions|acquisition)|\btalent\b|personnel|headhunt|job ?board|jobs? (portal|network|abroad)|employment|workforce|manpower|outsourc|\bagency\b|consultancy|consulting group|\bhire\b|hiring|\bgig (work|jobs|economy|platform|marketplace)\b|freelance|\bclients?\b|referral|general application|\binternal\b|\btest\b|\bsandbox\b|\bdemo\b|prolific academic|participant/i;
// Job aggregators, staffing and gig marketplaces found by reading the biggest kept boards (2026-12-18); the main seed
// list leaves the same kind out (docs/job-sources.md).
const NOT_EMPLOYER_TOKENS = new Set([
  "lever:jobgether",
  "lever:aogarciaagency",
  "lever:bluelightconsulting",
  "workable:kreyco",
  "workable:next-job-abroad",
  "workable:mercier-consultancy-group",
  "workable:pavago",
  "workable:clients-blackbox-inc",
  "workable:toloka-ai",
  "workable:huzzle",
  "workable:nogigiddy",
  "workable:hire-resolve-the-top-recruitment-agency",
  "workable:tehora",
  "workable:cxg",
  "workable:weekday-1",
  "greenhouse:prolificacademicltd",
  "greenhouse:oosmanagementcorp",
  "greenhouse:liquidpersonnel",
  "ashby:bjakcareer",
  "pinpoint:trilongroup",
  "workable:fuku",
  "workable:apt-resources",
  "workable:raydar",
  "workable:wealthbridge-financial-group",
  "greenhouse:hrtechx",
  "greenhouse:privateequityinsights",
  "workable:mediix-recruitment",
  // Read by name on 2026-12-20: test boards, recruiters, and a page that never names its company.
  "gem:testbox-buffer4",
  "gem:testbox-buffer5",
  "gem:blazetalent",
  "gem:ketchtalent",
  "gem:ssg",
  "personio:suhm-ventures",
]);

// Boards the "small board" rule took for a startup's, read by name on 2026-12-20: public and long-standing companies,
// consultancies, agencies, trading firms, investors, foundations and big groups' own units.
const NOT_STARTUP_TOKENS = new Set(
  `ashby: acd crossjoin-solutions teragenenergy
   gem: a16z-speedrun accellor baxter-aerospace bohler- caelumresearch cip cox-exponential daxko
     denali-advanced-integration expedition-technology fulton-river-partners gbh hachette-book-group
     index-exchange kaizen-equity-partners kempersolutions-com lower-llc lutra massman-construction-co-
     midwestern-interactive s32 shorr-careers soeffects tecolote the-swift-group value-creed
   lever: iqm
   personio: 9elements acm-aerospace adac-pincamp adbaker-gmbh adi-solutions-gmbh aeyde
     albert-schweitzer-stiftung areus-gmbh aroundhome asseco-solutions azeti bbc-studios-germany-gmbh
     bitgrip-gmbh boerse-group bridgemaker-gmbh buergelin-gmbh-1 codecampn comma-soft dgi dlubal docmedico
     duh-group-gmbh efr-gmbh elgin-energy eurofun-touristik everbrent fit-reisen ftm fuchs-eule
     fujikin-deutschland-gmbh garant-holding-gmbh gicom-ag hd-unternehmensberatung-gmbh
     hochfrequenz-unternehmensberatung-gmbh hubject-gmbh humanoo iakw id1 iges-institut-gmbh
     intrafind-software-ag ioki-gmbh it-p jacob-elektronik jam-software-gmbh kramer-crew-gmbh-co-kg lcm
     leki-lenhart-gmbh lnds maharishi-foundation manos-holding-ag marcapo marpinion-gmbh menlo-systems-gmbh
     midea-europe-gmbh munich-security-conference-1 nahketing netzlink now-gmbh olmatic-gmbh opensynergy
     otto-group-solution-provider-spain-sl-1 pcs-systemtechnik-gmbh peter-communication-systems-gmbh pixum
     propain qaware qbees-gmbh qcg restlos rindus sbit-ag scalefree scopeland-technology-gmbh smight-gmbh
     somengo-gmbh spherea-gmbh st-engineering staburo stegmannsystems studiokurbos syseleven team-gmbh
     the-marmalade theespartner thermoteknix turbine-kreuzberg virtual-solution-ag vmt-gmbh vocali vstep
     wksimonsfeld woran-wir-glauben-gmbh zim-aircraft-seating-gmbh
   pinpoint: ardentprinciples arkatechture cfra cgt dea gig made-tech naimaudio oxfordmetrics peninsula360 sabio
     scorpiogroup securiancanada spiralyze whiteswandata woodrodgers
   workable: bce commify ikh informed-solutions`
    .split(/\n\s*(?=\w+:)/)
    .flatMap((group) => {
      const [ats, ...tokens] = group.trim().split(/:?\s+/);
      return tokens.map((token) => `${ats}:${token}`);
    }),
);

// Names a board's page gives wrongly or not at all, by board.
const NAMES: Record<string, string> = {
  "gem:bloomylearning-com": "Bloomy Learning",
  "gem:butcher-power-products": "Butcher Power Products",
  "gem:curiouscardinals-com": "Curious Cardinals",
  "gem:hallow": "Hallow",
  "gem:hopaero-com": "Hop Aero",
  "gem:inspiresemi-com": "InspireSemi",
  "gem:meettie-com": "Tie",
  "gem:questdb-com": "QuestDB",
  "gem:stratarobot-com": "Strata Robotics",
  "gem:supio": "Supio",
  "gem:syntheticfi-com": "SyntheticFi",
  "gem:think-company": "Think Company",
  "gem:tofu": "Tofu",
  "gem:wyzecam-com": "Wyze",
  "greenhouse:mcclureoilcorporation": "McClure Oil Corporation",
  "personio:aoniclife": "Aonic",
  "personio:antares-consulting-1": "Evidenze",
  "personio:antenne-deutschland": "Antenne Deutschland",
  "personio:boerse-group": "boerse-group",
  "personio:cto-balzuweit-gmbh": "CTO Balzuweit",
  "personio:deeploi": "deeploi",
  "personio:deutsche-giganetz": "Deutsche GigaNetz",
  "personio:europa-center-ag": "EUROPA-CENTER",
  "personio:haefft": "Häfft-Verlag",
  "personio:leipfinger-bader-gmbh": "Leipfinger-Bader",
  "personio:maisenbacher-hort-partner-1": "MHP Maisenbacher, Hort & Partner",
  "personio:swagelok-duesseldorf": "Swagelok Düsseldorf",
  "personio:smartekarriere": "VR Smart Finanz",
  "personio:zettl-group": "Zettl Group",
  "workable:simpleciti": "Simpleciti",
};

// A page title such as "V.Group | V.Group" or "Acme | Careers": its first part.
const pageName = (title: string) =>
  (title.split(/\s+[|–—]\s+/)[0] ?? "").replace(/^(Jobs|Careers|Karriere)\s+(at|bei)(\s+|$)/i, "");
type Evidence = { yc: YcCompany | null; backer: string | null; wiki: WikiCompany | null };
type Found = BoardSeed & { jobs: number; fresh: number; source: string; strict: boolean };

const BACKERS: Record<string, string> = {
  "500-global": "500 Global",
  a16z: "a16z",
  accel: "Accel",
  airtree: "AirTree",
  antler: "Antler",
  atomico: "Atomico",
  balderton: "Balderton",
  blackbird: "Blackbird",
  blume: "Blume",
  elevation: "Elevation",
  "entrepreneur-first": "Entrepreneur First",
  "founders-fund": "Founders Fund",
  "general-catalyst": "General Catalyst",
  greylock: "Greylock",
  index: "Index Ventures",
  kaszek: "Kaszek",
  kleiner: "Kleiner Perkins",
  lightspeed: "Lightspeed",
  localglobe: "LocalGlobe",
  "peak-xv": "Peak XV",
  "point-nine": "Point Nine",
  sequoia: "Sequoia",
  "square-peg": "Square Peg",
  techstars: "Techstars",
};

function evidenceIndex(wiki: WikiCompany[]) {
  const yc = new Map<string, YcCompany>();
  const backer = new Map<string, string>();
  const read = (file: string) =>
    existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as YcCompany[]) : [];
  for (const company of [
    ...read(path.join(STARTUP_CACHE, "yc-all.json")),
    ...read(path.join(STARTUP_CACHE, "yc-hiring.json")),
  ])
    if (ycBatch(company.batch)) yc.set(norm(company.name), company);
  const listsDir = path.join(STARTUP_CACHE, "lists");
  if (existsSync(listsDir))
    for (const file of readdirSync(listsDir)) {
      const id = file.replace(/\.json$/, "");
      for (const company of read(path.join(listsDir, file)))
        if (!backer.has(norm(company.name))) backer.set(norm(company.name), BACKERS[id] ?? id);
    }
  const byName = new Map<string, WikiCompany>();
  for (const company of wiki)
    if (norm(company.name).length >= 3) byName.set(norm(company.name), company);
  return (name: string): Evidence => {
    const key = norm(name);
    return {
      yc: yc.get(key) ?? null,
      backer: backer.get(key) ?? null,
      wiki: byName.get(key) ?? null,
    };
  };
}

// Why a board counts as a startup's, strongest reason first; null when it doesn't.
function startupWhy(
  probe: Probe,
  name: string,
  evidence: Evidence,
): { why: string; strict: boolean } | null {
  if (NOT_STARTUP.has(norm(name)) || NOT_STARTUP_NAME.test(name)) return null;
  const { yc, backer, wiki } = evidence;
  if (yc) return ycStartup(yc) ? { why: `Y Combinator ${ycBatch(yc.batch)}`, strict: true } : null;
  if (probe.jobs > RULES.maxJobs || probe.tech < 1) return null;
  if (backer) return { why: `Backed by ${backer}`, strict: true };
  if (wiki && (wiki.staff ?? 0) <= RULES.maxPeople)
    return { why: `Founded ${wiki.founded}, private (Wikidata)`, strict: true };
  if (probe.tech / probe.jobs >= RULES.minTechShare)
    return { why: "Likely startup: small board, a quarter or more builder roles", strict: false };
  return null;
}

// Every board a probe found live that no list reads yet, whichever list named it first.
function probed(): Candidate[] {
  return [...probes.values()].flatMap(({ key, status }): Candidate[] => {
    const [ats, ...token] = key.split(":");
    return status === "ok" && !SEEDED.has(key) && (ATS as readonly string[]).includes(ats!)
      ? [{ ats: ats as Ats, token: token.join(":"), name: null, source: "cache" }]
      : [];
  });
}

async function pick(): Promise<Found[]> {
  loadProbes();
  const file = argOf("--storesignal");
  const wiki = existsSync(path.join(CACHE, "wikidata.json")) ? await wikidata() : [];
  const candidates = has("--add")
    ? probed()
    : [...(file ? storeSignal(file) : []), ...crawl(), ...crawlOld(), ...leverGuesses(wiki)];
  const evidenceOf = evidenceIndex(wiki);
  const byKey = new Map<string, Found>();
  for (const candidate of candidates) {
    const key = keyOf(candidate.ats, candidate.token);
    const probe = probes.get(key);
    if (!probe || probe.status !== "ok" || probe.fresh < RULES.minFresh || byKey.has(key)) continue;
    // A guessed token is the company's only when its jobs name the company or its website.
    if (candidate.source === "wikidata" && probe.hits.length === 0) continue;
    const page = cleanName(
      candidate.name ?? probe.name ?? pageName(probes.get(`name:${key}`)?.name ?? ""),
    );
    const name = NAMES[key] ?? (candidate.ats === "gem" ? gemName(page) : page);
    if (
      !name ||
      NOT_EMPLOYER.test(name) ||
      NOT_EMPLOYER_TOKENS.has(key) ||
      /recruit|staffing/i.test(candidate.token)
    )
      continue;
    const evidence = evidenceOf(name);
    const startup = NOT_STARTUP_TOKENS.has(key) ? null : startupWhy(probe, name, evidence);
    const yc = startup && evidence.yc ? ycBatch(evidence.yc.batch) : null;
    byKey.set(key, {
      ats: candidate.ats,
      token: candidate.token,
      company: name,
      ...(startup ? { startup: true, why: startup.why } : {}),
      ...(yc ? { yc } : {}),
      jobs: probe.jobs,
      fresh: probe.fresh,
      source: candidate.source,
      strict: startup?.strict ?? false,
    });
  }
  // One board per company, never one already seeded: the one with the most recent jobs.
  const byName = new Map<string, Found>();
  for (const found of byKey.values()) {
    const name = norm(found.company) || found.token;
    if (SEEDED_NAMES.has(name)) continue;
    const other = byName.get(name);
    if (!other || found.fresh > other.fresh) byName.set(name, found);
  }
  return [...byName.values()].sort(
    (a, b) =>
      ATS.indexOf(a.ats as Ats) - ATS.indexOf(b.ats as Ats) || a.token.localeCompare(b.token),
  );
}

// What seeds-found.ts already says, as rows of its own file.
const known = (): Found[] =>
  FOUND_BOARDS.map((seed) => ({
    ...seed,
    company: cleanName(seed.company) || seed.company,
    jobs: 0,
    fresh: 0,
    source: "seeds",
    strict: false,
  }));

// The store keeps a startup board's newest 1,000 jobs and another board's newest 200 (STORE_LIMITS in store.ts).
const kept = (row: Found) => Math.min(row.fresh, row.startup ? 1_000 : 200);

function report(list: Found[]) {
  const sum = (rows: Found[], of: (row: Found) => number) =>
    rows.reduce((total, row) => total + of(row), 0);
  const line = (label: string, rows: Found[]) => {
    const startups = rows.filter((row) => row.startup);
    const strict = rows.filter((row) => row.strict);
    console.log(
      [
        label,
        rows.length,
        sum(rows, (row) => row.jobs),
        sum(rows, (row) => row.fresh),
        sum(rows, kept),
        startups.length,
        sum(startups, (row) => row.fresh),
        strict.length,
        sum(strict, (row) => row.fresh),
      ].join("\t"),
    );
  };
  console.log(
    "group\tboards\topen\tfresh90\tkept(caps)\tstartup boards\tstartup fresh\tstrict boards\tstrict fresh",
  );
  for (const ats of ATS)
    line(
      ats,
      list.filter((row) => row.ats === ats),
    );
  for (const source of ["storesignal", "crawl", "crawl-old", "wikidata"])
    line(
      source,
      list.filter((row) => row.source === source),
    );
  const why = new Map<string, number>();
  for (const row of list)
    if (row.why) {
      const reason = row.why.split(" ")[0]!;
      why.set(reason, (why.get(reason) ?? 0) + row.fresh);
    }
  console.log(`startup fresh jobs by reason: ${JSON.stringify(Object.fromEntries(why))}`);
  line("all", list);
  for (const [ats, reason] of stopped) console.log(`stopped ${ats}: ${reason}`);
}

const PART_SIZE = 900;
function writeSeeds(list: Found[]) {
  const lines = list.map((row) => {
    const fields = [
      `ats: ${JSON.stringify(row.ats)}`,
      `token: ${JSON.stringify(row.token)}`,
      `company: ${JSON.stringify(row.company)}`,
      ...(row.startup ? ["startup: true"] : []),
      ...(row.yc ? [`yc: ${JSON.stringify(row.yc)}`] : []),
      ...(row.why ? [`why: ${JSON.stringify(row.why)}`] : []),
    ];
    return `  { ${fields.join(", ")} },`;
  });
  const parts: string[] = [];
  for (let i = 0; i < lines.length; i += PART_SIZE)
    parts.push(
      `const PART_${parts.length + 1}: readonly BoardSeed[] = [\n${lines.slice(i, i + PART_SIZE).join("\n")}\n];\n`,
    );
  const names = parts.map((_, i) => `...PART_${i + 1}`).join(", ");
  writeFileSync(
    OUT,
    `import type { BoardSeed } from "./types";

// Written by scripts/discover-more-boards.ts --write (docs/job-sources.md, "More boards"): employers' boards from
// StoreSignal's ATS job boards directory (CC BY 4.0), Common Crawl and Lever guesses, each answering with recent jobs.
// "why" says why a startup counts as one; split in parts for the type checker.
${parts.join("\n")}
export const FOUND_BOARDS: readonly BoardSeed[] = [${names}];
`,
  );
  console.log(`wrote ${list.length} boards to ${path.relative(ROOT, OUT)}`);
}

if (import.meta.main) {
  if (has("--cc-fetch")) await fetchCrawls();
  if (has("--probe")) await runProbe();
  if (has("--names")) await runNames();
  if (has("--write") || has("--dry")) {
    const list = await pick();
    report(list);
    if (has("--dump"))
      writeFileSync(
        path.join(CACHE, "found.tsv"),
        list
          .map((row) =>
            [row.source, row.ats, row.token, row.company, row.jobs, row.fresh, row.why ?? ""].join(
              "\t",
            ),
          )
          .join("\n"),
      );
    if (has("--write"))
      writeSeeds(
        has("--add")
          ? [...known(), ...list].sort(
              (a, b) =>
                ATS.indexOf(a.ats as Ats) - ATS.indexOf(b.ats as Ats) ||
                a.token.localeCompare(b.token),
            )
          : list,
      );
  }
}
