// bun scripts/discover-startup-boards.ts [--probe] [--write] [--mark] [--hours N]
// Finds startups' public Ashby, Greenhouse, Lever and Workable boards (docs/job-sources.md, "Startup boards").
// --probe: reads Y Combinator's company lists and Common Crawl's URL index, then asks each board API, 1 request a second per host.
// --write: writes src/lib/job-feed/seeds-startups.ts from what the probes found. --mark: marks startups in seeds.ts.
// Probes are cached in node_modules/.cache/startup-boards, so a run can stop and carry on.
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
import { robotsAllows } from "../src/lib/job-feed/robots";
import { decodeEntities } from "../src/lib/jobs/html";
import { roleFamily } from "../src/lib/job-feed/roles";
import { BOARD_SEEDS } from "../src/lib/job-feed/seeds";
import { STARTUP_BOARDS } from "../src/lib/job-feed/seeds-startups";
import type { BoardSeed } from "../src/lib/job-feed/types";

const ROOT = process.cwd();
const CACHE = path.join(ROOT, "node_modules/.cache/startup-boards");
const PROBES = path.join(CACHE, "probes.jsonl");
const OUT = path.join(ROOT, "src/lib/job-feed/seeds-startups.ts");
const SEEDS_FILE = path.join(ROOT, "src/lib/job-feed/seeds.ts");
const UA = "OttoResumeBot/1.0";
const DAY_MS = 24 * 60 * 60 * 1_000;
const FRESH_MS = 90 * DAY_MS;
const PROBE_TTL_MS = 5 * DAY_MS;

export const RULES = {
  // A board this size or smaller can be a startup's; bigger ones are left to the main seed list.
  maxJobs: 150,
  maxPeople: 1_000,
  minTechShare: 0.25,
  // A board with no job from the last 90 days shows nothing (records.ts) and only costs a read a day.
  minFresh: 1,
  // Only Ashby, Greenhouse and Lever: each new board is one read a day at the ingest's pace per host
  // (HOST_SPACING_MS), and a 20-minute daily run has room for about this many more on each.
  budget: { ashby: 1_800, greenhouse: 2_800, lever: 900, workable: 60 } as Record<Ats, number>,
} as const;

type Ats = "ashby" | "greenhouse" | "lever" | "workable";
const ATS: readonly Ats[] = ["ashby", "greenhouse", "lever", "workable"];

const SPACING: Record<string, number> = {
  "api.ashbyhq.com": 1_000,
  "boards-api.greenhouse.io": 1_000,
  "api.lever.co": 1_100,
  "apply.workable.com": 3_000,
  "jobs.ashbyhq.com": 1_000,
  "jobs.lever.co": 1_100,
};

export type Probe = {
  key: string;
  at: number;
  status: "ok" | "none" | "fail";
  jobs: number;
  fresh: number;
  tech: number;
  name: string | null;
  // Lowercase words a YC company is known by: those looked for in its jobs' text, and those found.
  checked?: string[];
  hits: string[];
};

export type YcCompany = {
  name: string;
  slug: string;
  website: string | null;
  batch: string;
  status: string;
  team_size: number | null;
  isHiring?: boolean;
  // Which list named it: "yc" when unset, else an accelerator's or investor's id from LISTS.
  source?: string;
};

type Candidate = {
  ats: Ats;
  token: string;
  yc: YcCompany | null;
  // Distinct job pages Common Crawl saw for the board; 0 for a guess.
  seen: number;
};

const has = (flag: string) => process.argv.includes(flag);
function arg(flag: string, fallback: number): number {
  const at = process.argv.indexOf(flag);
  return at === -1 ? fallback : Number(process.argv[at + 1] ?? fallback);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const keyOf = (ats: string, token: string) => `${ats}:${token.toLowerCase()}`;
export const norm = (name: string) =>
  name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(
      /\b(inc|llc|ltd|limited|corp|corporation|co|gmbh|ai|hq|labs?|technologies|technology|the)\b/g,
      " ",
    )
    .replace(/[^a-z0-9]/g, "");

// "Winter 2024" → "W24"; Spring and Fall are YC's X and F batches.
export function ycBatch(batch: string): string | null {
  const match = /^(Winter|Summer|Spring|Fall)\s+(\d{4})$/.exec(batch.trim());
  if (!match) return null;
  const season = { Winter: "W", Summer: "S", Spring: "X", Fall: "F" }[match[1] as "Winter"];
  return `${season}${match[2]!.slice(2)}`;
}

// --- Fetching, one queue per host ---

const lastAt = new Map<string, number>();
const hostChain = new Map<string, Promise<unknown>>();

async function paced<T>(url: string, run: () => Promise<T>): Promise<T> {
  const host = new URL(url).host;
  const prev = hostChain.get(host) ?? Promise.resolve();
  const next = prev.then(async () => {
    const wait = (lastAt.get(host) ?? 0) + (SPACING[host] ?? 1_000) - Date.now();
    if (wait > 0) await sleep(wait);
    lastAt.set(host, Date.now());
    return run();
  });
  hostChain.set(
    host,
    next.catch(() => undefined),
  );
  return next;
}

async function get(url: string, retries = 2): Promise<{ status: number; body: string }> {
  return paced(url, async () => {
    for (let attempt = 0; ; attempt += 1) {
      try {
        const res = await fetch(url, {
          headers: { "User-Agent": UA, Accept: "application/json, text/html;q=0.8" },
          redirect: "follow",
          signal: AbortSignal.timeout(30_000),
        });
        if ((res.status === 429 || res.status >= 500) && attempt < retries) {
          await sleep(5_000 * (attempt + 1));
          continue;
        }
        return { status: res.status, body: res.status === 200 ? await res.text() : "" };
      } catch {
        if (attempt >= retries) return { status: 0, body: "" };
        await sleep(3_000);
      }
    }
  });
}

// --- Probes ---

const probes = new Map<string, Probe>();
function loadProbes() {
  if (!existsSync(PROBES)) return;
  for (const line of readFileSync(PROBES, "utf8").split("\n")) {
    if (!line) continue;
    const probe = JSON.parse(line) as Probe;
    probes.set(probe.key, probe);
  }
}
function saveProbe(probe: Probe) {
  probes.set(probe.key, probe);
  appendFileSync(PROBES, `${JSON.stringify(probe)}\n`);
}

const TECH = new Set(["engineering", "data", "design", "product"]);
type Job = { title: string; posted: number | null; text: string };

const time = (value: unknown) => {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || !value) return null;
  const at = Date.parse(value);
  return Number.isNaN(at) ? null : at;
};

function jobsOf(ats: Ats, data: unknown): { jobs: Job[]; name: string | null } | null {
  if (ats === "ashby") {
    const list = (data as { jobs?: unknown[] })?.jobs;
    if (!Array.isArray(list)) return null;
    const jobs = list
      .map((job) => job as Record<string, unknown>)
      .filter((job) => job.isListed !== false)
      .map((job) => ({
        title: String(job.title ?? ""),
        posted: time(job.publishedAt),
        text: String(job.descriptionPlain ?? "").slice(0, 4_000),
      }));
    return { jobs, name: null };
  }
  if (ats === "greenhouse") {
    const list = (data as { jobs?: unknown[] })?.jobs;
    if (!Array.isArray(list)) return null;
    const jobs = list.map((raw) => {
      const job = raw as Record<string, unknown>;
      return {
        title: String(job.title ?? ""),
        posted: time(job.first_published) ?? time(job.updated_at),
        text: `${String(job.company_name ?? "")} ${String(job.absolute_url ?? "")}`,
      };
    });
    const first = list[0] as Record<string, unknown> | undefined;
    return { jobs, name: typeof first?.company_name === "string" ? first.company_name : null };
  }
  if (ats === "lever") {
    if (!Array.isArray(data)) return null;
    const jobs = data.map((raw) => {
      const job = raw as Record<string, unknown>;
      return {
        title: String(job.text ?? ""),
        posted: time(job.createdAt),
        text: `${String(job.descriptionPlain ?? "")} ${String(job.additionalPlain ?? "")}`.slice(
          0,
          4_000,
        ),
      };
    });
    return { jobs, name: null };
  }
  const account = data as { name?: unknown; jobs?: unknown[] };
  if (!Array.isArray(account?.jobs)) return null;
  const jobs = account.jobs.map((raw) => {
    const job = raw as Record<string, unknown>;
    return {
      title: String(job.title ?? ""),
      posted: time(job.published_on) ?? time(job.created_at),
      text: String(job.description ?? "").slice(0, 4_000),
    };
  });
  return { jobs, name: typeof account.name === "string" ? account.name : null };
}

function apiUrl(ats: Ats, token: string): string {
  const t = encodeURIComponent(token);
  if (ats === "ashby") return `https://api.ashbyhq.com/posting-api/job-board/${t}`;
  if (ats === "greenhouse") return `https://boards-api.greenhouse.io/v1/boards/${t}/jobs`;
  if (ats === "lever") return `https://api.lever.co/v0/postings/${t}?mode=json`;
  return `https://apply.workable.com/api/v1/widget/accounts/${t}`;
}

// What a YC company is called, to tell its board from another company's with the same token.
function ycWords(company: YcCompany): string[] {
  const words = new Set<string>();
  const name = company.name.toLowerCase().trim();
  if (name.length >= 4) words.add(name);
  const domain = hostOf(company.website);
  if (domain) words.add(domain);
  return [...words];
}

function hostOf(website: string | null): string | null {
  if (!website) return null;
  try {
    return new URL(website.startsWith("http") ? website : `https://${website}`).hostname
      .replace(/^www\./, "")
      .toLowerCase();
  } catch {
    return null;
  }
}

async function probe(candidate: Candidate, now: number): Promise<Probe> {
  const key = keyOf(candidate.ats, candidate.token);
  const cached = probes.get(key);
  const asked = candidate.yc ? ycWords(candidate.yc) : [];
  const reusable =
    cached &&
    now - cached.at < PROBE_TTL_MS &&
    (cached.status !== "ok" || asked.every((word) => cached.checked?.includes(word)));
  if (reusable) return cached;
  // Words asked for by other companies with the same token are looked for again.
  const words = [...new Set([...(cached?.checked ?? []), ...asked])];
  const { status, body } = await get(apiUrl(candidate.ats, candidate.token));
  let result: Probe = {
    key,
    at: now,
    status: "fail",
    jobs: 0,
    fresh: 0,
    tech: 0,
    name: null,
    hits: [],
  };
  if (status === 404 || status === 410 || (status === 200 && !body.trim())) result.status = "none";
  else if (status === 200) {
    let data: unknown = null;
    try {
      data = JSON.parse(body);
    } catch {
      data = null;
    }
    const read = data === null ? null : jobsOf(candidate.ats, data);
    if (read) {
      const text = read.jobs.map((job) => job.text.toLowerCase()).join(" ");
      result = {
        key,
        at: now,
        status: read.jobs.length > 0 ? "ok" : "none",
        jobs: read.jobs.length,
        fresh: read.jobs.filter((job) => job.posted !== null && now - job.posted <= FRESH_MS)
          .length,
        tech: read.jobs.filter((job) => TECH.has(roleFamily(job.title) ?? "")).length,
        name: read.name,
        checked: words,
        hits: words.filter((word) => text.includes(word)),
      };
    }
  }
  saveProbe(result);
  return result;
}

// Ashby and Lever answer with jobs but no company name; their board page's title has it.
async function boardName(ats: Ats, token: string): Promise<string | null> {
  const key = `name:${keyOf(ats, token)}`;
  const cached = probes.get(key);
  if (cached) return cached.name;
  const url =
    ats === "ashby"
      ? `https://jobs.ashbyhq.com/${encodeURIComponent(token)}`
      : `https://jobs.lever.co/${encodeURIComponent(token)}`;
  const { status, body } = await get(url, 1);
  const title = /<title>([^<]*)<\/title>/i.exec(body)?.[1]?.trim() ?? "";
  const name =
    status === 200 && title
      ? decodeEntities(title.replace(/\s+(Jobs|Careers)$/i, "").trim()) || null
      : null;
  saveProbe({
    key,
    at: Date.now(),
    status: name ? "ok" : "fail",
    jobs: 0,
    fresh: 0,
    tech: 0,
    name,
    hits: [],
  });
  return name;
}

// --- Sources ---

async function cachedJson<T>(file: string, url: string): Promise<T> {
  const at = path.join(CACHE, file);
  if (!existsSync(at)) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    writeFileSync(at, await res.text());
  }
  return JSON.parse(readFileSync(at, "utf8")) as T;
}

async function ycCompanies(): Promise<{ hiring: YcCompany[]; rest: YcCompany[] }> {
  const hiring = await cachedJson<YcCompany[]>(
    "yc-hiring.json",
    "https://yc-oss.github.io/api/companies/hiring.json",
  );
  const all = await cachedJson<YcCompany[]>(
    "yc-all.json",
    "https://yc-oss.github.io/api/companies/all.json",
  );
  const hiringSlugs = new Set(hiring.map((company) => company.slug));
  const active = (company: YcCompany) =>
    company.status === "Active" && ycBatch(company.batch) !== null;
  return {
    hiring: hiring.filter(active),
    rest: all.filter((company) => active(company) && !hiringSlugs.has(company.slug)),
  };
}

const CC_CRAWLS = [
  "CC-MAIN-2026-47",
  "CC-MAIN-2026-43",
  "CC-MAIN-2026-39",
  "CC-MAIN-2026-34",
  "CC-MAIN-2026-30",
  "CC-MAIN-2026-25",
];
const CC_HOSTS: Record<string, Ats> = {
  "jobs.ashbyhq.com": "ashby",
  "boards.greenhouse.io": "greenhouse",
  "job-boards.greenhouse.io": "greenhouse",
  "jobs.lever.co": "lever",
  "apply.workable.com": "workable",
};
const CC_PREFIX =
  /^(com,ashbyhq,jobs|io,greenhouse,boards|io,greenhouse,job-boards|co,lever,jobs|com,workable,apply)\)\//;
const CC_DATA = "https://data.commoncrawl.org/cc-index/collections";

// Common Crawl's URL index, read from its files: cluster.idx says which compressed blocks hold the board hosts,
// and only those blocks are fetched (the index server, index.commoncrawl.org, often times out).
async function fetchCommonCrawl() {
  const dir = path.join(CACHE, "cc");
  mkdirSync(dir, { recursive: true });
  for (const crawl of CC_CRAWLS) {
    const idx = path.join(dir, `${crawl}.idx`);
    if (!existsSync(idx)) writeFileSync(idx, await clusterLines(crawl));
    const lines = readFileSync(idx, "utf8").split("\n").filter(Boolean);
    for (const line of lines) {
      const [, shard, offset, length, block] = line.split("\t");
      const file = path.join(dir, `${crawl}.${block}.txt`);
      if (!shard || existsSync(file)) continue;
      const start = Number(offset);
      const res = await paced(`${CC_DATA}/${crawl}/indexes/${shard}`, () =>
        fetch(`${CC_DATA}/${crawl}/indexes/${shard}`, {
          headers: { "User-Agent": UA, Range: `bytes=${start}-${start + Number(length) - 1}` },
        }),
      );
      if (res.status !== 206) continue;
      const text = new TextDecoder().decode(gunzipSync(Buffer.from(await res.arrayBuffer())));
      const urls = text
        .split("\n")
        .filter((row) => CC_PREFIX.test(row))
        .map((row) => /"url": "([^"]+)"/.exec(row)?.[1] ?? "")
        .filter(Boolean);
      writeFileSync(file, urls.join("\n"));
    }
    console.log(`common crawl ${crawl}: ${lines.length} blocks`);
  }
}

// The index lines for the board hosts, with the line before the first (its block starts before them).
async function clusterLines(crawl: string): Promise<string> {
  const res = await fetch(`${CC_DATA}/${crawl}/indexes/cluster.idx`, {
    headers: { "User-Agent": UA },
  });
  if (!res.ok || !res.body) throw new Error(`cluster.idx answered ${res.status}`);
  const keep: string[] = [];
  let prev = "";
  let rest = "";
  const decoder = new TextDecoder();
  for await (const chunk of res.body) {
    const lines = (rest + decoder.decode(chunk, { stream: true })).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) {
      if (CC_PREFIX.test(line)) {
        if (prev && !keep.includes(prev)) keep.push(prev);
        keep.push(line);
      }
      prev = line;
    }
  }
  return `${keep.join("\n")}\n`;
}

// As normalize.test.ts asks of every seed's token.
const TOKEN = /^[a-z0-9][a-z0-9._-]{0,99}$/i;
const NOT_TOKENS = new Set([
  "embed",
  "api",
  "v1",
  "jobs",
  "job",
  "careers",
  "static",
  "assets",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "b",
  "meeting",
  "_next",
]);

// Board token → how many distinct job pages Common Crawl saw for it.
export function commonCrawlTokens(): Map<string, { ats: Ats; token: string; seen: number }> {
  const dir = path.join(CACHE, "cc");
  const out = new Map<string, { ats: Ats; token: string; seen: Set<string> }>();
  if (!existsSync(dir)) return new Map();
  for (const file of readdirSync(dir)) {
    if (!file.endsWith(".txt")) continue;
    for (const line of readFileSync(path.join(dir, file), "utf8").split("\n")) {
      let url: URL;
      try {
        url = new URL(line.trim());
      } catch {
        continue;
      }
      const ats = CC_HOSTS[url.hostname];
      if (!ats) continue;
      const parts = url.pathname
        .split("/")
        .filter(Boolean)
        .map((part) => safeDecode(part));
      let token = parts[0] ?? "";
      if (ats === "greenhouse" && token === "embed") token = url.searchParams.get("for") ?? "";
      if (!token || NOT_TOKENS.has(token.toLowerCase())) continue;
      if (!TOKEN.test(token)) continue;
      if (ats !== "ashby") token = token.toLowerCase();
      const key = keyOf(ats, token);
      const entry = out.get(key) ?? { ats, token, seen: new Set<string>() };
      const job = parts[1] === "jobs" || parts[1] === "j" ? parts[2] : parts[1];
      if (job && job !== "application") entry.seen.add(job);
      out.set(key, entry);
    }
  }
  return new Map([...out].map(([key, entry]) => [key, { ...entry, seen: entry.seen.size }]));
}

const safeDecode = (part: string) => {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
};

function guesses(company: YcCompany): string[] {
  const out = new Set<string>();
  const slug = company.slug.toLowerCase();
  out.add(slug);
  out.add(slug.replace(/-/g, ""));
  const domain = hostOf(company.website);
  const stem = domain?.split(".")[0];
  if (stem && stem.length >= 3) out.add(stem);
  const name = company.name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (company.source && name.length >= 3) out.add(name);
  return [...out].filter((token) => token.length >= 2 && TOKEN.test(token));
}

// Public portfolio pages of accelerators and investors, by market; only company names and websites are kept.
const LISTS: Record<string, readonly string[]> = {
  techstars: ["https://www.techstars.com/portfolio"],
  antler: ["https://www.antler.co/portfolio"],
  "entrepreneur-first": ["https://www.joinef.com/company-sitemap.xml"],
  "500-global": ["https://500.co/companies"],
  a16z: ["https://a16z.com/portfolio/"],
  sequoia: ["https://www.sequoiacap.com/our-companies/"],
  accel: ["https://www.accel.com/relationships"],
  index: ["https://www.indexventures.com/companies/"],
  // Markdown with each company's status; public and acquired ones are skipped.
  lightspeed: ["https://www.lsvp.com/companies.md"],
  "general-catalyst": ["https://www.generalcatalyst.com/portfolio"],
  "founders-fund": ["https://foundersfund.com/portfolio/"],
  greylock: ["https://greylock.com/portfolio/"],
  kleiner: ["https://www.kleinerperkins.com/partnerships/"],
  balderton: ["https://www.balderton.com/companies/"],
  atomico: ["https://atomico.com/portfolio"],
  "point-nine": ["https://www.pointnine.com/companies"],
  localglobe: ["https://localglobe.vc/"],
  kaszek: ["https://www.kaszek.com/companies"],
  "peak-xv": ["https://www.peakxv.com/sitemap.xml"],
  blume: ["https://blume.vc/companies"],
  elevation: ["https://elevationcapital.com/portfolio"],
  blackbird: ["https://www.blackbird.vc/portfolio"],
  "square-peg": ["https://www.squarepeg.vc/portfolio"],
  airtree: ["https://www.airtree.vc/portfolio"],
};

// Links on a portfolio page that aren't a portfolio company's own site.
const NOT_COMPANY_HOST =
  /(^|\.)(twitter|x|linkedin|facebook|instagram|youtube|youtu|medium|github|google|googleapis|gstatic|googletagmanager|google-analytics|doubleclick|cloudfront|amazonaws|w3|schema|apple|wordpress|wp|gravatar|vimeo|jsdelivr|unpkg|typekit|hubspot|hsforms|hs-scripts|webflow|squarespace|squarespace-cdn|onetrust|cookielaw|cookiebot|crunchbase|techcrunch|bloomberg|forbes|nytimes|wsj|reuters|ft|substack|spotify|tiktok|ycombinator|cloudflare|cdnjs|fontawesome|fonts|vercel|netlify|sentry|segment|mailchimp|calendly|zoom|notion\.site|airtable|typeform|vimeocdn|wixstatic|wix|shopify|bit|lnkd|t|goo|mapbox|imgix|sanity|contentful|ctfassets|prismic|datocms|storyblok|builder|framer|framerusercontent|figma|loom|soundcloud|podcasts|anchor|simplecast|buzzsprout|greenhouse|lever|ashbyhq|workable|getro|consider|polyfill|jquery|bootstrapcdn|recaptcha|hotjar|intercom|drift|zendesk|gitbook|apply|privacy|example|localhost)\.[a-z.]+$/i;

function stemOf(host: string): string {
  const parts = host.split(".");
  // "acme.co.uk" → "acme"; "app.acme.io" → "acme".
  const tail = parts.length > 2 && /^(co|com|org|net|ac)$/.test(parts[parts.length - 2]!) ? 3 : 2;
  return parts[parts.length - tail] ?? parts[0]!;
}

// Investors whose company pages sit at the site's root (blume.vc/{company}).
const ROOT_SLUGS: Record<string, RegExp> = {
  blume: /^https:\/\/blume\.vc\/([a-z0-9][a-z0-9-]{1,60})$/,
};
const NOT_SLUG =
  /^(page|all|category|sector|stage|filter|tag|about|team|people|contact|news|blog|events?|jobs|careers|privacy|terms|legal|companies|portfolio|founders|insights|perspectives|funds|search|login)$/;

// Company sites linked from a page, or, on a page that links only to its own company pages, their slugs.
function companiesOn(raw: string, page: URL, source: string): YcCompany[] {
  const html = raw
    .split("\n")
    .filter((line) => !/\]\(.*\).*\b(Public|Acquired)\b/.test(line))
    .join("\n");
  const own = stemOf(page.hostname.replace(/^www\./, ""));
  const out = new Map<string, YcCompany>();
  const add = (slug: string, name: string, website: string | null) => {
    const key = slug.toLowerCase();
    if (key.length < 2 || out.has(key)) return;
    out.set(key, {
      name,
      slug: key,
      website,
      batch: "",
      status: "Active",
      team_size: null,
      source,
    });
  };
  for (const match of html.matchAll(/https?:\\?\/\\?\/([a-z0-9.-]+\.[a-z]{2,})/gi)) {
    const host = match[1]!.toLowerCase().replace(/^www\./, "");
    if (NOT_COMPANY_HOST.test(host) || host.includes(own)) continue;
    const stem = stemOf(host);
    if (stem.length < 2 || stem === own) continue;
    add(stem, stem, `https://${host}`);
  }
  const pattern =
    /(?:href="|<loc>|\]\()(?:https?:\/\/[^"/<)]+)?\/(?:companies|company|portfolio|relationships|partnerships)\/([a-z0-9][a-z0-9-]{1,60})(?:\.md)?\/?(?:"|<\/loc>|\))/gi;
  const named = (match: RegExpMatchArray) => {
    const slug = match[1]!.toLowerCase();
    if (!NOT_SLUG.test(slug)) add(slug, slug.replace(/-/g, " "), null);
  };
  for (const match of html.matchAll(pattern)) named(match);
  const root = ROOT_SLUGS[source];
  if (root)
    for (const match of html.matchAll(/href="([^"]+)"/g)) {
      const slug = root.exec(match[1]!)?.[1];
      if (slug && !NOT_SLUG.test(slug)) add(slug, slug.replace(/-/g, " "), null);
    }
  return [...out.values()];
}

async function portfolioCompanies(): Promise<YcCompany[]> {
  const dir = path.join(CACHE, "lists");
  mkdirSync(dir, { recursive: true });
  const out: YcCompany[] = [];
  for (const [source, urls] of Object.entries(LISTS)) {
    const file = path.join(dir, `${source}.json`);
    if (!existsSync(file)) {
      const found: YcCompany[] = [];
      for (const url of urls) {
        const page = new URL(url);
        const robots = await get(`${page.origin}/robots.txt`, 0);
        if (robots.status === 200 && !robotsAllows(robots.body, "OttoResumeBot", page.pathname)) {
          console.log(`${source}: robots.txt disallows ${page.pathname}`);
          continue;
        }
        const { status, body } = await get(url, 1);
        if (status === 200) found.push(...companiesOn(body, page, source));
      }
      writeFileSync(file, JSON.stringify(found));
    }
    const list = JSON.parse(readFileSync(file, "utf8")) as YcCompany[];
    console.log(`${source}: ${list.length} companies`);
    out.push(...list);
  }
  return out;
}

// --- Picking ---

const SEEDED = new Set(
  BOARD_SEEDS.filter((seed) => !STARTUP_BOARDS.includes(seed)).map((seed) =>
    keyOf(seed.ats, seed.token),
  ),
);
const SEEDED_NAMES = new Set(
  BOARD_SEEDS.filter((seed) => !STARTUP_BOARDS.includes(seed)).map((seed) => norm(seed.company)),
);

// Employers that aren't venture-backed startups whatever their board's size.
// Employers that aren't venture-backed startups whatever their board's size, and a company's second boards.
export const NOT_STARTUP_NAME =
  /universit|college|school|academy|hospital|health system|medical center|clinic\b|county|city of|state of|government|ministry|church|staffing|recruit|talent partners|talent community|agency|consult|law firm|llp\b|\bllc\b|l\.l\.c|\bl\.p\.|\blp\b|bank\b|credit union|insurance agency|realty|restaurant|hotel|casino|charter|district|foundation\b|society\b|association\b|council\b|museum|institute|nonprofit|cooperative|capital management|asset management|investment|family office|private equity|trading\b|advisors|holdings|\bbet\b|memecoin|airdrop|intern(ship)?s?\b|graduates?\b|early careers|job board|referral|linkedin|website|external|internal|careers page|marketplace|ogilvy|accenture|samsung|\bsony\b|doordash|\bnfl\b|\bmlb\b/i;

// Public, large or not venture-backed companies with small boards, found by reading the kept names (2026-12-10).
export const NOT_STARTUP = new Set<string>(
  [
    "The Trade Desk",
    "DRW",
    "BakerHicks",
    "Valtech",
    "Gotion, Inc.",
    "CannonDesign",
    "VML/WPP Enterprise Solutions",
    "N-iX",
    "Fanatics Betting & Gaming",
    "Lincoln Property Company",
    "Allen Integrated Solutions",
    "OneTrust",
    "Trace3",
    "SMX",
    "CaptiveAire",
    "Freedom Technology Solutions Group",
    "Woolpert",
    "Barbaricum",
    "LotusWorks",
    "Ensono",
    "PayPay",
    "Hasbro",
    "Toshiba Global Commerce Solutions - External",
    "Verra Mobility",
    "GuidePoint Security",
    "Gen Digital Inc.",
    "Alarm.com",
    "Two Six Technologies",
    "Kaseya Careers",
    "Hudson River Trading",
    "InterSystems",
    "Artefact",
    "Inter Carreiras",
    "AKS Engineering & Forestry, LLC",
    "McAdams",
    "Global Dimensions, LLC",
    "Secretariat",
    "Zone 5 Technologies",
    "Archer",
    "iFood",
    "Delinea",
    "Samsung Semiconductor",
    "Seneca Holdings",
    "Truelogic",
    "Betsson Group",
    "BRPH",
    "Poland and Central-Eastern Europe",
    "KRAFTON",
    "New Era Technology",
    "takealot.com",
    "Quest Defense Systems & Solutions, Inc.",
    "DV Trading",
    "StepStone Group",
    "Pragmatike",
    "NeuraFlash, Part of Accenture",
    "Landor",
    "Burgess & Niple",
    "Schonfeld",
    "Connor, Clark & Lunn Financial Group Ltd.",
    "Schuberg Philis",
    "AGE Solutions",
    "The Voleon Group",
    "KnowBe4",
    "Morrison-Maierle",
    "Levio",
    "Replimune",
    "ConnectWise",
    "AEVEX",
    "Heartflow",
    "Greenpoint Technologies",
    "Bespoke Technologies",
    "LG Energy Solution Arizona",
    "Galaxy",
    "StubHub",
    "impact.com",
    "HubSpot",
    "Kepler Group",
    "ICON",
    "M9 Solutions",
    "Recorded Future",
    "Aspenview Technology Partners",
    "IONOS EN",
    "Energy Exemplar",
    "Accordion",
    "Beacon Holdings",
    "G-P",
    "Analytic Services Inc",
    "ApexIT",
    "Tenable, Inc.",
    "MKS2 Technologies",
    "Decima International",
    "Verista, Inc.",
    "LeoVegas Mobile Gaming Group",
    "Similarweb",
    "ePlus Technology, inc.",
    "Code and Theory",
    "Exiger",
    "SK hynix America",
    "NETGEAR",
    "Geotab",
    "Coveo",
    "ELEVI Associates",
    "Syner-G",
    "Myriad360",
    "Temus",
    "DDN",
    "DoiT",
    "AppsFlyer",
    "BEES",
    "AB InBev ",
    " Growth Group",
    "Flow Traders",
    "Teads",
    "R.E. Mason",
    "TELUS Digital",
    "Redwood Software",
    "Riskified",
    "Conga",
    "Red Ventures",
    "ABACUS",
    "i360technologies, Inc.",
    "DigiCert",
    "Backbase",
    "AKQA",
    "Virtu Financial",
    "SES",
    "Hostinger",
    "The Brattle Group",
    "BeyondTrust",
    "DoorDash Canada",
    "Ambiq Micro, Inc.",
    "Trading212",
    "SonicWall",
    "3Cloud",
    "ACT1 Federal",
    "EQT Corporation",
    "Pathward, N.A.",
    "Wing",
    "Arcesium LLC",
    "MacKay",
    "KAYAK",
    "itD Tech",
    "Appnovation Technologies",
    "EnSafe Inc.",
    "Mitsogo Inc",
    "Clarity Innovations",
    "ENSCO, Inc.",
    "The Weather Company",
    "Schr\u00f6dinger",
    "C3EL",
    "Sand Tech Holdings Limited",
    "SkyePoint Decisions",
    "Zynga",
    "LAPORTE L.E.C.",
    "Bottomline",
    "AutoScout24",
    "Dark Wolf Solutions",
    "MORSE Corp",
    "MeridianLink",
    "OnHires",
    "Versaterm",
    "Data Systems Analysts, Inc.",
    "Verve",
    "Spaulding Ridge",
    "SimplifyNext",
    "Semperis",
    "Red Cell Partners",
    "Life360",
    "Nozomi Networks",
    "LG AI Research",
    "GR8_TECH",
    "PALO IT",
    "eMAG",
    "GHX",
    "Reltio",
    "NewRocket",
    "Keyfactor, Inc.",
    "Sporty Group",
    "SixGen, Inc.",
    "AutoTrader.ca",
    "Jamf",
    "Goken",
    "Takealot Group",
    "BlackSky",
    "IronMountain Solutions",
    "Roboyo",
    "Backblaze External Website",
    "Verifone",
    "onX",
    "In The Pocket",
    "TextNow, Inc.",
    "Silvus Technologies",
    "NetSage",
    "LAPORTE L.E.I.",
    "Parametrix",
    "DKB Code Factory",
    "Axi",
    "Horizon Industries",
    "ABBYY",
    "Enova International",
    "DeepIntent",
    "Vectra",
    "RELEX Solutions",
    "D2 Technical Services",
    "Stevens Capital Management LP",
    "Minitab",
    "DLH",
    "RVO Health",
    "National Information Solutions Cooperative (NISC)",
    "Clear Street",
    "Celero Communications, Inc.",
    "eClinical Solutions",
    "AlphaSense India",
    "HP IQ",
    "Baidu USA",
    "Remarcable, Inc.",
    "Sprout Social",
    "Newsweek",
    "Electrosoft",
    "Mintel",
    "Marqeta",
    "HoYoverse",
    "JRC Careers",
    "Nortal",
    "BambooHR",
    "Zinnia",
    "TraceLink, Inc",
    "Gallup",
    "PitchBook Data",
    "MariaDB plc",
    "Kapitus",
    "84.51\u00b0",
    "Wargaming",
    "AvidXchange, Inc.",
    "LendingTree",
    "Proconex",
    "Tech Holding",
    "Precisely International Jobs",
    "SK hynix memory solutions America Inc.",
    "Samsung Research America",
    "Designed Conveyor Systems",
    "Financial Technology Partners",
    "Eqvilent",
    "iFIT",
    "Mitratech",
    "Arco Educa\u00e7\u00e3o",
    "CodeRoad",
    "Codal",
    "FormativGroup",
    "Nearform",
    "Blue State",
    "Statista",
    "Solvd",
    "GoDaddy",
    "XPENG",
    "Design Bridge and Partners",
    "Five Rings LLC - Careers",
    "Inspire11",
    "LAPORTE USA",
    "Centerfield",
    "Playson",
    "Easygo",
    "Sparksoft Corporation",
    "Terran Orbital Corporation",
    "Kargo",
    "DistantJob",
    "McMaster-Carr",
    "Particle41",
    "Kunin Technologies",
    "LatamCent",
    "Datatonic",
    "Oddball",
    "Modus Create",
    "Flexential Corp.",
    "TripleLift",
    "Veramed",
    "Atari",
    "The Allen Institute for Artificial Intelligence",
    "Tubi",
    "WIN Home Inspection",
    "CompTech Computer Technologies",
    "Brandtech+",
    "Topstep",
    "66degrees",
    "Critical Mass",
    "DoorDash Brazil",
    "NT Concepts",
    "tastytrade",
    "tastylive",
    "nCino, Inc.",
    "Couchbase, Inc.",
    "Loft Federal",
    "AXS",
    "Lumos & Associates",
    "Aksia",
    "loveholidays",
    "ASSYST, Inc.",
    "Catapult Sports",
    "Equal Experts",
    "Eclipse Trading",
    "TransMarket Group",
    "Metabit Technology LLC",
    "AXQ Capital",
    "Allwyn Corp",
    "Appfire",
    "PUBG Studios",
    "Biohub",
    "LawZero",
    "Rockstar Games",
    "Skillz Inc",
    "PDT Partners",
    "Ahrefs",
    "Interbrand",
    "Scribd, Inc.",
    "Hotmart",
    "Ivanti",
    "DoorDash India",
    "SoundCloud",
    "Prosus",
    "Coursera Sourcing",
    "Checkr - Chile",
    "Walleye Capital Full Time",
    "New York ISO",
    "Capital Technology Group",
    "Cook Systems",
    "AlphaGrep Securities",
    "Iron Bow Technologies",
    "Astera Institute",
    "Arc Institute",
    "FAR.AI",
    "Redwood Research",
    "Basis Research Institute",
    "Constant Contact",
    "NTT DATA, Europe & LATAM, Branch in USA, Inc.",
    "LOTTE BIOLOGICS USA, LLC",
    "General Atlantic",
    "Graham Capital Management, L.P.",
    "Diligent Corporation",
    "VGW Australia",
    "Ogilvy Australia",
    "LiveScore Group",
    "Dalio Family Office",
    "Geneva Trading",
    "Roivant Sciences",
    "Zynga Early Careers",
    "Renaissance Learning North America",
    "Renaissance Learning EMEA APAC",
    "THE ICONIC",
    "Credible",
    "LastPass",
    "IEX Group",
    "Veracode",
    "Janes",
    "Aylo Carri\u00e8res",
    "PayPay India",
    "NPR",
    "Ultragenyx Pharmaceutical",
    "Capstone Investment Advisors",
    "Soros Fund Management",
    "HERE",
    "IDEO",
    "Engineers Gate",
    "TPG Careers Page",
    "Bertram Capital Management",
    "Winton",
    "Mojang Studios",
    "Socialpoint",
    "Careem",
    "XTX Markets",
    "Headlands Technologies LLC",
    "Marshall Wace Internship Programmes",
    "MediaAlpha",
    "The Honest Company",
    "Weedmaps",
    "Visual Concepts",
    "Accenture Federal Services Careers Marketplace",
    "GW&K Investment Management, LLC",
    "Radix Trading Experienced Job Board",
    "Pharo Management",
    "Constellation Software, Inc.",
    "Connor, Clark & Lunn Investment Management",
    "Garda Capital Partners",
    "The Motley Fool",
    "Vivid Seats",
    "MEMX",
    "DigitalBridge",
    "Simplex Trading",
    "GLC Advisors & Co., LLC",
    "KRAFTON Montr\u00e9al Studio",
    "1-800 Contacts",
    "Juul Labs",
    "NaturalMotion",
    "Roark Capital",
    "DRW Montreal",
    "Tudor Group",
    "MLB Network",
    "Amwell",
    "Pinterest Job Advertisements",
    "Noom US",
    "Grayscale Investments",
    "ExodusPoint",
    "Consumer Reports",
    "Global X ETFs",
    "2U",
    "Techstars",
    "Denver Broncos and Stadium Management Company",
    "Markforged",
    "Turtle Rock Studios",
    "Weiss Asset Management",
    "OppFi",
    "MLB (Job Board Only)",
    "DHI Group, Inc.",
    "Chan Zuckerberg Initiative",
    "Audax Group",
    "RA Capital Management, LLC",
    "Quantum-Si",
    "Audax Private Equity",
    "Acquia",
    "Rothesay Graduates",
    "International House at UC Berkeley",
    "ZERO TO THREE",
    "Pratham International",
    "Vera Institute of Justice",
    "Thorn",
    "Every Cure",
    "DataKind",
    "Understood",
    "Eames Institute",
    "Powerhouse Arts",
    "AI Security Institute",
    "Singapore AI Safety Hub",
    "American Institutes for Research",
    "Center for AI Safety (CAIS)",
    "Planning Center",
    "Vestmark, Inc.",
    "Hear.com IN",
    "Patriot Software",
    "accesso",
    "New Era Technology PH",
    "Coretelligent",
    "IntelliDyne Jobs for Veterans",
    "Galvanize",
    "Wild Card Creative Group",
    "Goodway Group",
    "ESW",
    "Imagine Worldwide",
    "GoodParty.org",
    "The Movement Cooperative",
    "Learning Commons",
    "Cambium",
    "Faculty Fellowship",
    "Businessolver - Invitation Only Job Board",
    "BuiltIn Integration Sandbox",
    "Join Our Talent Community",
    "Open Roles",
    "North America",
    "NATIONAL",
    "Seneca",
    "SESCO",
    "Inizio",
    "Unispace",
    "Sunrise Group",
    "Excella",
    "Kalles Group",
    "Strata Information Group",
    "Datacor",
    "Doxim",
    "Insurity",
    "Auvik Networks",
    "TTC Global",
    "Adswerve, Inc",
    "wongdoody",
    "VSA Partners",
    "Sociallyin",
    "LandDesign",
    "RAPP",
    "Barbarian",
    "Mindgrub",
    "Teague",
    "Hudson Rouge",
    "CG Life",
    "Article Group",
    "8th Light",
    "Velir",
    "Fueled",
    "Atomic Object",
    "JBS Dev",
    "Go Nimbly",
    "Arionkoder",
    "Santex",
    "Launchpad Technologies",
    "Source Meridian",
    "Xtillion",
    "Praxent",
    "Loka, Inc",
    "G2i Inc.",
    "Newxel",
    "Mobiik",
    "Factored",
    "UDig",
    "Reaktor",
    "Fluxon",
    "Kalepa",
    // Staffing and talent networks, found in the quality pass of 2026-12-18.
    "Designworks Talent",
    "Attain Talent",
    "Dev Talent Network",
    "Sustainable Talent",
  ].map(norm),
);

type Pick = BoardSeed & { fresh: number; jobs: number; source: string };

function isStartupBoard(probe: Probe, name: string, yc: YcCompany | null): boolean {
  if (probe.status !== "ok" || probe.fresh < RULES.minFresh) return false;
  if (NOT_STARTUP.has(norm(name))) return false;
  if (yc && !yc.source) return ycStartup(yc);
  if (probe.jobs > RULES.maxJobs) return false;
  if (NOT_STARTUP_NAME.test(name)) return false;
  // Startups hire builders: a board found only by crawl needs a quarter of its roles in engineering, data, design or product.
  return probe.tech >= 1 && (yc !== null || probe.tech / probe.jobs >= RULES.minTechShare);
}

// A YC company still private and under about 1,000 people; a public or acquired one isn't Active.
export const ycStartup = (company: YcCompany) =>
  company.status === "Active" && (company.team_size ?? 0) <= RULES.maxPeople;

const cleanName = (name: string) => decodeEntities(name).replace(/\s+/g, " ").trim().slice(0, 80);

async function runProbe() {
  mkdirSync(CACHE, { recursive: true });
  loadProbes();
  const now = Date.now();
  const stopAt = now + arg("--hours", 6) * 60 * 60 * 1_000;
  const cc = has("--no-cc") ? Promise.resolve() : fetchCommonCrawl();
  const { hiring, rest } = await ycCompanies();
  console.log(`yc: ${hiring.length} hiring, ${rest.length} other active`);
  const listed = portfolioCompanies();

  const queued = new Set<string>();
  const fresh = (candidate: Candidate) => {
    const key = `${keyOf(candidate.ats, candidate.token)}|${candidate.yc?.slug ?? ""}`;
    if (SEEDED.has(keyOf(candidate.ats, candidate.token)) || queued.has(key)) return false;
    queued.add(key);
    return true;
  };
  const run = async (list: Candidate[]) => {
    for (const candidate of list) {
      if (Date.now() > stopAt) return;
      if (fresh(candidate)) await probe(candidate, now);
    }
  };
  const hosts = ["ashby", "greenhouse", "lever"] as const;
  const ycDone: Promise<void>[] = [];
  // Each host: YC companies hiring now, then the boards Common Crawl saw, then other active YC companies.
  const workers = hosts.map(async (ats) => {
    const ycRun = run(
      hiring.flatMap((company) =>
        guesses(company).map((token) => ({ ats, token, yc: company, seen: 0 })),
      ),
    );
    ycDone.push(ycRun);
    await ycRun;
    const lists = await listed;
    await run(
      lists.flatMap((company) =>
        guesses(company).map((token) => ({ ats, token, yc: company, seen: 0 })),
      ),
    );
    console.log(`${ats}: portfolio lists done`);
    await cc;
    const tokens = [...commonCrawlTokens().values()]
      .filter((entry) => entry.ats === ats)
      .sort((a, b) => b.seen - a.seen);
    console.log(`${ats}: yc hiring done, ${tokens.length} common crawl boards`);
    await run(tokens.map((entry) => ({ ats, token: entry.token, yc: null, seen: entry.seen })));
    if (ats !== "lever")
      await run(
        rest.map((company) => ({
          ats,
          token: company.slug.replace(/-/g, ""),
          yc: company,
          seen: 0,
        })),
      );
    console.log(`${ats}: done`);
  });
  // Workable only for hiring YC companies without a board elsewhere: its pace is 3 s a request.
  const workable = (async () => {
    await Promise.all(ycDone);
    for (const company of hiring) {
      if (Date.now() > stopAt) return;
      const elsewhere = guesses(company).some((token) =>
        hosts.some((ats) => probes.get(keyOf(ats, token))?.status === "ok"),
      );
      if (!elsewhere)
        await probe(
          { ats: "workable", token: company.slug.replace(/-/g, ""), yc: company, seen: 0 },
          now,
        );
    }
  })();
  await Promise.all([...workers, workable]);
  await names();
  console.log(`probes: ${probes.size}`);
}

// The picked boards with their names, newest probes only.
function pick(): Pick[] {
  const byKey = new Map<string, Pick>();
  const known: YcCompany[] = [
    ...(JSON.parse(readFileSync(path.join(CACHE, "yc-hiring.json"), "utf8")) as YcCompany[]),
    ...(JSON.parse(readFileSync(path.join(CACHE, "yc-all.json"), "utf8")) as YcCompany[]),
  ].filter((company) => company.status === "Active" && ycBatch(company.batch) !== null);
  const listsDir = path.join(CACHE, "lists");
  if (existsSync(listsDir))
    for (const file of readdirSync(listsDir))
      known.push(...(JSON.parse(readFileSync(path.join(listsDir, file), "utf8")) as YcCompany[]));
  // A guessed token is the company's only when its jobs name it; YC wins over a portfolio list.
  const ycByToken = new Map<string, YcCompany>();
  for (const company of known) {
    for (const token of guesses(company))
      for (const ats of ATS) {
        const key = keyOf(ats, token);
        const probe = probes.get(key);
        if (!probe || probe.status !== "ok") continue;
        const own = probe.name ?? namesByKey.get(key) ?? null;
        const words = ycWords(company);
        const named =
          words.some((word) => probe.hits.includes(word)) ||
          (own !== null && norm(own) !== "" && norm(own) === norm(company.name));
        const prior = ycByToken.get(key);
        if (named && (!prior || (prior.source && !company.source))) ycByToken.set(key, company);
      }
  }
  for (const probe of probes.values()) {
    if (probe.key.startsWith("name:")) continue;
    const [ats, token] = splitKey(probe.key);
    if (SEEDED.has(probe.key)) continue;
    const company = ycByToken.get(probe.key) ?? null;
    // A portfolio list knows a company by its site; the board's own name reads better.
    const name =
      (company && !company.source ? company.name : null) ??
      probe.name ??
      namesByKey.get(probe.key) ??
      (company?.website ? null : (company?.name ?? null));
    // A Common Crawl board needs its name; a guess that names another company isn't that company's.
    if (!name) continue;
    if (!company && !ccKeys.has(probe.key)) continue;
    if (!isStartupBoard(probe, name, company)) continue;
    const seed: Pick = {
      ats,
      token: tokenCase(ats, token, probe.key),
      company: cleanName(name),
      startup: true,
      ...(company && !company.source ? { yc: ycBatch(company.batch)! } : {}),
      source: company ? (company.source ?? "yc") : "crawl",
      fresh: probe.fresh,
      jobs: probe.jobs,
    };
    byKey.set(probe.key, seed);
  }
  // One board per company: the one with the most recent jobs.
  const byName = new Map<string, Pick>();
  for (const seed of byKey.values()) {
    const name = norm(seed.company) || seed.token;
    if (SEEDED_NAMES.has(name)) continue;
    const other = byName.get(name);
    if (!other || seed.fresh > other.fresh) byName.set(name, seed);
  }
  // Within each host's daily room, the boards with the most recent jobs.
  const out: Pick[] = [];
  for (const ats of ATS) {
    const all = [...byName.values()]
      .filter((seed) => seed.ats === ats)
      .sort((a, b) => b.fresh - a.fresh);
    out.push(...all.slice(0, RULES.budget[ats]));
  }
  return out;
}

const splitKey = (key: string): [Ats, string] => {
  const at = key.indexOf(":");
  return [key.slice(0, at) as Ats, key.slice(at + 1)];
};

// Ashby tokens keep the case Common Crawl saw; the others are lowercase.
const ccCase = new Map<string, string>();
const ccKeys = new Set<string>();
const namesByKey = new Map<string, string>();
function tokenCase(ats: Ats, token: string, key: string): string {
  return ats === "ashby" ? (ccCase.get(key) ?? token) : token;
}

function loadIndexes() {
  for (const [key, entry] of commonCrawlTokens()) {
    ccKeys.add(key);
    ccCase.set(key, entry.token);
  }
  for (const probe of probes.values())
    if (probe.key.startsWith("name:") && probe.name) namesByKey.set(probe.key.slice(5), probe.name);
}

// Names for the boards that would be kept and whose API gives none.
async function names() {
  loadIndexes();
  const wanted = [...probes.values()].filter((probe) => {
    if (probe.key.startsWith("name:") || probe.status !== "ok" || probe.fresh < RULES.minFresh)
      return false;
    const [ats] = splitKey(probe.key);
    return (
      (ats === "ashby" || ats === "lever") &&
      probe.jobs <= RULES.maxJobs &&
      (probe.tech > 0 || probe.hits.length > 0)
    );
  });
  await Promise.all(
    (["ashby", "lever"] as const).map(async (ats) => {
      for (const probe of wanted) {
        const [kind, token] = splitKey(probe.key);
        if (kind === ats) await boardName(ats, tokenCase(ats, token, probe.key));
      }
    }),
  );
  loadIndexes();
}

const PART_SIZE = 900;

function writeSeeds(seeds: Pick[]) {
  const sorted = seeds
    .map((seed): BoardSeed => ({
      ats: seed.ats,
      token: seed.token,
      company: seed.company,
      startup: true,
      ...(seed.yc ? { yc: seed.yc } : {}),
    }))
    .sort(
      (a, b) =>
        a.ats.localeCompare(b.ats) || a.token.toLowerCase().localeCompare(b.token.toLowerCase()),
    );
  const parts: string[] = [];
  for (let at = 0; at < sorted.length; at += PART_SIZE) {
    const lines = sorted.slice(at, at + PART_SIZE).map((seed) => {
      const fields = [
        `ats: ${JSON.stringify(seed.ats)}`,
        `token: ${JSON.stringify(seed.token)}`,
        `company: ${JSON.stringify(seed.company)}`,
        "startup: true",
        ...(seed.yc ? [`yc: ${JSON.stringify(seed.yc)}`] : []),
      ];
      return `  { ${fields.join(", ")} },`;
    });
    parts.push(`const PART_${parts.length + 1}: readonly BoardSeed[] = [\n${lines.join("\n")}\n];`);
  }
  const names = parts.map((_, at) => `...PART_${at + 1}`).join(", ");
  writeFileSync(
    OUT,
    `import type { BoardSeed } from "./types";

// Written by scripts/discover-startup-boards.ts --write (docs/job-sources.md, "Startup boards"); split in parts for the type checker.
${parts.join("\n\n")}

export const STARTUP_BOARDS: readonly BoardSeed[] = [${names}];
`,
  );
}

function report(seeds: Pick[]) {
  const sum = (list: Pick[], field: "fresh" | "jobs") =>
    list.reduce((total, seed) => total + seed[field], 0);
  const line = (label: string, list: Pick[]) =>
    console.log(
      `${label}: ${list.length} boards, ${sum(list, "jobs")} open, ${sum(list, "fresh")} from 90 days`,
    );
  for (const ats of ATS)
    line(
      ats,
      seeds.filter((seed) => seed.ats === ats),
    );
  for (const source of [...new Set(seeds.map((seed) => seed.source))].sort())
    line(
      source,
      seeds.filter((seed) => seed.source === source),
    );
  line("all", seeds);
}

// --- Marking the main seed list ---

async function mark() {
  mkdirSync(CACHE, { recursive: true });
  loadProbes();
  const now = Date.now();
  const { hiring, rest } = await ycCompanies();
  const all = await cachedJson<YcCompany[]>(
    "yc-all.json",
    "https://yc-oss.github.io/api/companies/all.json",
  );
  const ycByName = new Map<string, YcCompany>();
  for (const company of [...hiring, ...rest]) ycByName.set(norm(company.name), company);
  const publicYc = new Set(
    all.filter((company) => company.status !== "Active").map((company) => norm(company.name)),
  );

  const main = BOARD_SEEDS.filter(
    (seed) => !STARTUP_BOARDS.includes(seed) && seed.ats !== "workday",
  );
  // Size of each board today, at the ingest's own sources.
  // --no-probe marks by name only: YC by name and board token, others from STARTUP_MAIN.
  const sized = !has("--no-probe");
  await Promise.all(
    ATS.map(async (ats) => {
      for (const seed of main) {
        if (!sized) break;
        if (seed.ats !== ats) continue;
        const company = ycByName.get(norm(seed.company)) ?? null;
        await probe({ ats, token: seed.token, yc: company, seen: 0 }, now);
      }
    }),
  );
  const decisions = new Map<string, { startup: boolean; yc: string | null }>();
  let ycCount = 0;
  for (const seed of main) {
    const name = norm(seed.company);
    const company = ycByName.get(name) ?? null;
    const result = probes.get(keyOf(seed.ats, seed.token));
    if (NOT_STARTUP.has(name) || publicYc.has(name)) continue;
    const sameCompany =
      company !== null &&
      (guesses(company).includes(seed.token.toLowerCase()) ||
        (result?.hits.length ?? 0) > 0 ||
        norm(result?.name ?? "") === name);
    if (company && sameCompany && ycStartup(company) && !NOT_YC.has(name)) {
      decisions.set(keyOf(seed.ats, seed.token), { startup: true, yc: ycBatch(company.batch) });
      ycCount += 1;
      continue;
    }
    if (sized && (!result || result.status !== "ok" || result.jobs > RULES.maxJobs)) continue;
    if (STARTUP_MAIN.has(name))
      decisions.set(keyOf(seed.ats, seed.token), { startup: true, yc: null });
  }
  console.log(`marking ${decisions.size} seeds as startups (${ycCount} YC)`);
  const fresh = (startup: boolean) =>
    main
      .filter((seed) => decisions.has(keyOf(seed.ats, seed.token)) === startup)
      .reduce((total, seed) => total + (probes.get(keyOf(seed.ats, seed.token))?.fresh ?? 0), 0);
  console.log(
    `jobs from 90 days: startups ${fresh(true)}, others ${fresh(false)} (Workday not counted)`,
  );
  if (has("--list")) {
    for (const seed of main) {
      const result = probes.get(keyOf(seed.ats, seed.token));
      const decided = decisions.get(keyOf(seed.ats, seed.token));
      console.log(
        `${decided ? (decided.yc ?? "S") : "-"}\t${seed.ats}\t${seed.company}\t${result?.jobs ?? "?"}`,
      );
    }
  }
  if (!has("--write-marks")) return;
  let text = readFileSync(SEEDS_FILE, "utf8");
  // Every seed is one object literal; its flags go after its other fields.
  text = text.replace(
    /\{\s*ats: "([a-z]+)",\s*token: "([^"]+)",([^{}]*?)\s*\}/g,
    (whole, ats, token, rest) => {
      const decided = decisions.get(keyOf(ats, token));
      const cleaned = String(rest)
        .replace(/,?\s*startup: true/g, "")
        .replace(/,?\s*yc: "[^"]*"/g, "")
        .replace(/,\s*$/, "");
      if (!decided) return `{ ats: "${ats}", token: "${token}",${cleaned} }`;
      const yc = decided.yc ? `, yc: "${decided.yc}"` : "";
      return `{ ats: "${ats}", token: "${token}",${cleaned}, startup: true${yc} }`;
    },
  );
  writeFileSync(SEEDS_FILE, text);
}

// Main seeds whose name and token match a different, newer YC company (checked by hand, 2026-12-10).
const NOT_YC = new Set<string>(
  [
    "ACLU",
    "Recidiviz",
    "Bird",
    "Hopper",
    "Render",
    "Maven",
    "Moss",
    "Asimov",
    "Polar",
    "Float",
    "Zip",
    "Nectar",
    "Prosper",
    "Alloy",
    "Sweep",
    "Warp",
    "Alchemy",
    "Homebase",
    "Plane",
    "Unify",
  ].map(norm),
);

// Private, venture-backed companies under about 1,000 people in the main seed list, by name.
const STARTUP_MAIN = new Set<string>(
  [
    "1X",
    "2070Health",
    "360Learning",
    "7shifts",
    "AI Accountant",
    "Abridge",
    "Acorns",
    "Addi",
    "Agility Robotics",
    "Airbyte",
    "Airtable",
    "Alan",
    "Alchemy",
    "Algolia",
    "Allica Bank",
    "Alloy",
    "Alma",
    "Altos Labs",
    "Altruist",
    "Ambience Healthcare",
    "Anchorage Digital",
    "AngelList",
    "Antora Energy",
    "Anyscale",
    "Apna",
    "Apollo.io",
    "Appcues",
    "Apptronik",
    "Arcadia",
    "Arize AI",
    "Ashby",
    "Asimov",
    "Astrome Technologies",
    "Astronomer",
    "Atlan",
    "Atlys",
    "Attentive",
    "Attio",
    "Augury",
    "Babylist",
    "Back Market",
    "Base Power",
    "Baseten",
    "Belvo",
    "Benchling",
    "BetterUp",
    "Bikky",
    "BitGo",
    "Bitpanda",
    "Black Forest Labs",
    "Blank Street",
    "Blue Machines AI",
    "Bolna",
    "Boom Supersonic",
    "Boulevard",
    "Branch Insurance",
    "BreachLock",
    "Breezeway",
    "Bright Machines",
    "Brightwheel",
    "Brigit",
    "Brilliant",
    "Brooklinen",
    "Bureau",
    "Butternut Box",
    "Calendly",
    "Celigo",
    "Chainguard",
    "Character.AI",
    "Charlie Health",
    "Charm Industrial",
    "CircleCI",
    "Clair",
    "Clara",
    "ClassDojo",
    "Clearco",
    "Cleo",
    "Clerk",
    "Clever",
    "ClickHouse",
    "Climeworks",
    "CloudSEK",
    "Cloudbeds",
    "Coalition",
    "Cockroach Labs",
    "Coder",
    "Cognition",
    "Cohere",
    "Cohere Health",
    "Color Health",
    "Column",
    "Commonwealth Fusion Systems",
    "Commure",
    "ComplyAdvantage",
    "Composio",
    "Connecteam",
    "Consensys",
    "Contentful",
    "CookUnity",
    "CoverGo",
    "CRED",
    "Cresta",
    "Cribl",
    "Crosby",
    "Crusoe",
    "Culture Amp",
    "Cursor",
    "DailyPay",
    "Daybreak Health",
    "Decagon",
    "DeepL",
    "Deepgram",
    "Demandbase",
    "Deputy",
    "Descript",
    "Dexterity",
    "Dialpad",
    "Distyl",
    "Docker",
    "Docyt",
    "Doppler",
    "Drata",
    "Dremio",
    "Druva",
    "E2B",
    "EBANX",
    "Earnin",
    "Echo Neurotechnologies",
    "Eight Sleep",
    "Elation Health",
    "ElevenLabs",
    "EliseAI",
    "Elliptic",
    "Epirus",
    "Equip Health",
    "Ethos",
    "Eucalyptus",
    "Eudia",
    "Everlaw",
    "Everlywell",
    "Expel",
    "Exponent Energy",
    "Factory",
    "FairMoney",
    "FamPay",
    "Figure",
    "Filevine",
    "Fireblocks",
    "Fleetio",
    "Flo Health",
    "FloQast",
    "Float",
    "Flock Homes",
    "Footprint",
    "Fora Travel",
    "Form Energy",
    "Form Health",
    "Formation Bio",
    "Formic",
    "Formlabs",
    "Fortanix",
    "Forto",
    "FourKites",
    "Freenome",
    "Fullstory",
    "Function Health",
    "Galileo",
    "GameChanger",
    "Gamma",
    "Garner Health",
    "Generate Biomedicines",
    "GetYourGuide",
    "GitBook",
    "Glean",
    "Glossier",
    "GoCardless",
    "GoGuardian",
    "GoStudent",
    "Gorgias",
    "Granola",
    "Greenlight",
    "Gridlines",
    "Groq",
    "Grow Therapy",
    "Halter",
    "Handshake",
    "Harness",
    "Harvey",
    "Headway",
    "Healthie",
    "Helion",
    "Helsing",
    "Hermeus",
    "Hevo Data",
    "Hex",
    "Homebase",
    "Homebound",
    "Honeycomb",
    "Honor",
    "House Rx",
    "Human Interest",
    "Huntress",
    "ICEYE",
    "Ideogram",
    "Imagine Pediatrics",
    "Imply",
    "Infinitus",
    "Inflection AI",
    "InfluxData",
    "Inngest",
    "Insider",
    "Insitro",
    "Instawork",
    "Iterable",
    "Jane",
    "Jeeves",
    "Jobber",
    "JumpCloud",
    "Juniper Square",
    "Justworks",
    "Kalshi",
    "Kasa",
    "Kiddom",
    "Kikoff",
    "Kin Insurance",
    "Kit",
    "Klue",
    "Knock",
    "Kodiak",
    "Koho",
    "Kroo",
    "Labelbox",
    "Lambda",
    "LangChain",
    "Lattice",
    "LaunchDarkly",
    "Lawhive",
    "Ledger",
    "Leena AI",
    "Lendable",
    "Lendbuzz",
    "Lessen",
    "Leucine",
    "Lightdash",
    "Lightmatter",
    "Linear",
    "LlamaIndex",
    "Loadsmart",
    "Locus Robotics",
    "Lokal App",
    "Lovable",
    "Lucidya",
    "Magic",
    "Malt",
    "Mapbox",
    "Marshmallow",
    "Materialize",
    "Maven",
    "Maven Clinic",
    "Mercor",
    "Mercury",
    "Middesk",
    "Midi Health",
    "Midjourney",
    "Mindtickle",
    "Mintlify",
    "Mirakl",
    "Misfits Market",
    "Mission Lane",
    "Mixpanel",
    "Mochi Health",
    "Modal",
    "Modern Health",
    "Modern Treasury",
    "Mollie",
    "Moneybox",
    "Monte Carlo",
    "MoonPay",
    "Moss",
    "MotherDuck",
    "Motorway",
    "Multiverse",
    "Mural",
    "Mux",
    "Nectar",
    "Neko Health",
    "Neo Financial",
    "Neo4j",
    "Neon",
    "NetBird",
    "Netlify",
    "Netomi",
    "Neuralink",
    "NewLimit",
    "Nium",
    "Nominal",
    "Nooks",
    "Nourish",
    "Numeric",
    "Nuro",
    "Observe.AI",
    "Octant Bio",
    "Octave",
    "Ohme",
    "Openly",
    "Orca Security",
    "Orchard",
    "Orchard Robotics",
    "Otter.ai",
    "Oula",
    "Oura",
    "Outreach",
    "Oviva",
    "Owner.com",
    "Oyster",
    "Paddle",
    "Pallet",
    "Paradox",
    "Path Robotics",
    "PathAI",
    "Patreon",
    "Pattern",
    "Paxos",
    "Paystand",
    "Pearl Health",
    "Pelago",
    "Pennylane",
    "Perplexity",
    "Persona",
    "Phantom",
    "Physical Intelligence",
    "Pie Insurance",
    "Pika",
    "Pinecone",
    "Pivot Bio",
    "Plane",
    "PlanetScale",
    "Platzi",
    "Pleo",
    "Plum",
    "Polar",
    "Polymarket",
    "Pomelo Care",
    "PostHog",
    "Prefect",
    "Prenuvo",
    "Preply",
    "PriceLabs",
    "Primer",
    "PrizePicks",
    "Profluent",
    "PsiQuantum",
    "Quantexa",
    "Quince",
    "Railway",
    "Raisin",
    "Rapyuta Robotics",
    "Redwood Materials",
    "Reflection AI",
    "RemotePass",
    "Render",
    "Replit",
    "Resend",
    "Retool",
    "Retro Biosciences",
    "RevenueCat",
    "Rho",
    "Ro",
    "Roofstock",
    "Rula",
    "SambaNova",
    "SandboxAQ",
    "Sanity",
    "Sardine",
    "Saronic",
    "Sarvam AI",
    "Satispay",
    "Secureframe",
    "Semafor",
    "Semgrep",
    "Sentry",
    "ShiftKey",
    "Shiftsmart",
    "ShipMonk",
    "Sierra",
    "Sigma Computing",
    "SingleStore",
    "Skydio",
    "Skylight",
    "Smartly",
    "Snorkel AI",
    "Snout",
    "Socket",
    "Socure",
    "SonderMind",
    "Speakeasy",
    "SpotDraft",
    "Stability AI",
    "Starburst",
    "Steadily",
    "Storyblok",
    "Strava",
    "Strive Health",
    "Substack",
    "Suno",
    "Supabase",
    "Superpower",
    "Sweep",
    "Swile",
    "Sword Health",
    "Synthesia",
    "Tabs",
    "Tailscale",
    "Tavus",
    "Tebra",
    "Tecovas",
    "Tekion",
    "Temporal",
    "Tend",
    "Tenstorrent",
    "TerraPay",
    "Thatch",
    "Thyme Care",
    "Tia",
    "Tide",
    "Tines",
    "Together AI",
    "Toku",
    "Tonal",
    "Too Good To Go",
    "Traba",
    "Trulioo",
    "Trustly",
    "Tulip",
    "Turing",
    "Twingate",
    "Two Chairs",
    "Typeform",
    "Underdog",
    "Unify",
    "Uniswap",
    "Unit",
    "Unite Us",
    "Upgrade",
    "Upward Health",
    "Vanta",
    "Vast",
    "Velsera",
    "Vercel",
    "Vestwell",
    "Via",
    "Virta Health",
    "Vivvi",
    "WHOOP",
    "Waabi",
    "Warp",
    "Watershed",
    "Wayve",
    "Wealthsimple",
    "Webflow",
    "Weee!",
    "Wellthy",
    "Wheel",
    "WorkOS",
    "Workstream",
    "Writer",
    "Xaira",
    "YouTrip",
    "YoungOnes",
    "Yugabyte",
    "Zapier",
    "Zed",
    "Zego",
    "Zenjob",
    "Zero Homes",
    "Zilch",
    "Zip",
    "Zipline",
    "n8n",
    "smallest.ai",
    "tldraw",
    "ottonova",
  ].map(norm),
);

// Only when run, not when scripts/discover-more-boards.ts imports its rules.
if (import.meta.main && has("--probe")) await runProbe();
if (import.meta.main && has("--write")) {
  mkdirSync(CACHE, { recursive: true });
  if (probes.size === 0) loadProbes();
  loadIndexes();
  const seeds = pick();
  report(seeds);
  if (has("--dump"))
    writeFileSync(
      path.join(CACHE, "picked.tsv"),
      seeds
        .map((seed) => {
          const probe = probes.get(keyOf(seed.ats, seed.token));
          return [
            seed.source,
            seed.ats,
            seed.token,
            seed.company,
            seed.jobs,
            seed.fresh,
            probe?.tech ?? 0,
          ].join("\t");
        })
        .join("\n"),
    );
  if (!has("--dry")) writeSeeds(seeds);
}
if (import.meta.main && has("--mark")) await mark();
