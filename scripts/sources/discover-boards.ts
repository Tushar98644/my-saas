// Finds employers' job boards on the hiring systems we read, in any country, and adds the live ones no list has yet to
// the worldwide list (docs/job-sources.md, "Finding more boards").
//   bun scripts/sources/discover-boards.ts [--only ashby,hrmos] and any of
//     --crawls CC-MAIN-2026-51,...  reads the boards' addresses from these Common Crawl indexes
//     --list FILE                   reads them from any file that names them: a CSV, a saved sitemap, a list of links
//     --probe [--hours 3]           asks each board once, after its robots.txt, at the daily read's pace
//     --country DE,JP               counts and adds only boards with most of their jobs there
//     --write                       adds what the probes found; without it, only counts
// Kept in node_modules/.cache/job-boards, so a run can stop and carry on. A system stops at its first 429, 403 or
// challenge page, an employer's own site that refuses is left out alone, and nothing is retried around a refusal.
import {
  appendFileSync,
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { gunzipSync } from "node:zlib";
import { jobPlaceTokens } from "@/features/jobs/lib/facts/job-places";
import { roleFamily } from "@/features/jobs/lib/match/roles";
import { USER_AGENT } from "@/features/jobs/lib/posting/fetch";
import { decodeEntities } from "@/features/jobs/lib/posting/html";
import { careersUrl, workdayBoard } from "@/features/jobs/lib/read/careers";
import { boardUrl, HOST_SPACING_MS, pacer, workdayShard } from "@/features/jobs/lib/read/ingest";
import * as parsers from "@/features/jobs/lib/read/parsers";
import { parseEasycruit } from "@/features/jobs/lib/read/parsers/easycruit";
import { parseHirehive } from "@/features/jobs/lib/read/parsers/hirehive";
import { parseHrmos } from "@/features/jobs/lib/read/parsers/hrmos";
import { jazzhrCompanyName, parseJazzhr } from "@/features/jobs/lib/read/parsers/jazzhr";
import { jobscoreCompanyName, parseJobscore } from "@/features/jobs/lib/read/parsers/jobscore";
import { parseManatal } from "@/features/jobs/lib/read/parsers/manatal";
import { parsePageup } from "@/features/jobs/lib/read/parsers/pageup";
import {
  parseSoftgarden,
  softgardenCompanyName,
} from "@/features/jobs/lib/read/parsers/softgarden";
import {
  countryFacet,
  parseWorkdayList,
  workdayListBody,
} from "@/features/jobs/lib/read/parsers/workday";
import { parseZoho, zohoCompanyName } from "@/features/jobs/lib/read/parsers/zoho";
import { robotsAllows } from "@/features/jobs/lib/read/robots";
import {
  BOARD_SEEDS,
  readSeeds,
  seedFile,
  seedLines,
  WORLDWIDE_SEEDS,
} from "@/features/jobs/lib/read/seeds";
import { STAPPLY_SOURCES, stapplyBoards } from "@/features/jobs/lib/read/stapply";
import type { BoardSeed, BoardSource } from "@/features/jobs/lib/types";
import { DAY_MS, HOUR_MS } from "@/lib/time";

type System = {
  // Where Common Crawl files its pages: the start of the host, reversed.
  crawl: string[];
  // A board's address: the groups, joined with "/", are its token.
  address: RegExp;
  read: (data: never, company: string, token: string) => parsers.RawJob[];
  name?: (data: never) => string | null | undefined;
};

const reversed = (host: string) => host.split(".").reverse().join(",");
// Every employer on one host, "jobs.ashbyhq.com/{token}", or on a host each, "{token}.recruitee.com".
const onPath = (...places: string[]) => ({
  crawl: places.map((place) => `${reversed(place.split("/")[0]!)})`),
  address: new RegExp(
    `\\b(?:${places.join("|")})/(?:embed/job_\\w+\\?(?:[^"\\s]*&)?for=)?([^/?#&"\\s,]+)`,
    "gi",
  ),
});
const onHost = (domain: string) => ({
  crawl: [`${reversed(domain)},`],
  address: new RegExp(`(?<!%)\\b([a-z0-9-]+)\\.${domain}\\b`, "gi"),
});
type Named = { name?: string; company_name?: string };
const tagged = (pattern: RegExp) => (body: string) => decodeEntities(pattern.exec(body)?.[1] ?? "");

// To look for a new system, once the daily read knows it (boardUrl in read/ingest.ts), add its line.
const SYSTEMS: Partial<Record<BoardSource, System>> = {
  greenhouse: {
    ...onPath("boards.greenhouse.io", "job-boards.greenhouse.io"),
    read: parsers.parseGreenhouse,
    name: (data: { jobs: Named[] }) => data.jobs[0]?.company_name,
  },
  ashby: { ...onPath("jobs.ashbyhq.com"), read: parsers.parseAshby },
  lever: { ...onPath("jobs.lever.co"), read: parsers.parseLever },
  levereu: { ...onPath("jobs.eu.lever.co"), read: parsers.parseLever },
  gem: { ...onPath("jobs.gem.com"), read: parsers.parseGem },
  workable: {
    ...onPath("apply.workable.com"),
    read: parsers.parseWorkable,
    name: (data: Named) => data.name,
  },
  jobscore: {
    ...onPath("careers.jobscore.com/careers"),
    read: parseJobscore,
    name: jobscoreCompanyName,
  },
  hrmos: {
    ...onPath("hrmos.co/pages"),
    read: (html: string, company) => parseHrmos(html, company).jobs,
    name: tagged(/<meta property="og:title" content="([^"]*)"/),
  },
  recruitee: {
    ...onHost("recruitee.com"),
    read: parsers.parseRecruitee,
    name: (data: { offers: Named[] }) => data.offers[0]?.company_name,
  },
  manatal: { ...onHost("careers-page.com"), read: parseManatal },
  teamtailor: {
    ...onHost("teamtailor.com"),
    read: parsers.parseTeamtailor,
    name: tagged(/<channel>\s*<title>([^<]*)</),
  },
  homerun: {
    ...onHost("homerun.co"),
    read: parsers.parseHomerun,
    name: tagged(/<author>\s*<name>(?:(?:Werken bij|Careers at|Jobs at|Work at) )?([^<]*)</i),
  },
  jazzhr: { ...onHost("applytojob.com"), read: parseJazzhr, name: jazzhrCompanyName },
  personio: {
    ...onHost("jobs.personio.de"),
    read: (xml: string, company, token) =>
      parsers.parsePersonio(xml, company, `${token}.jobs.personio.de`),
  },
  pinpoint: {
    ...onHost("pinpointhq.com"),
    read: (data, company, token) => parsers.parsePinpoint(data, company, `${token}.pinpointhq.com`),
  },
  hirehive: {
    ...onHost("hirehive.com"),
    read: (data, company, token) => parseHirehive(data, company, `${token}.hirehive.com`),
  },
  zoho: {
    crawl: ["com,zohorecruit,", "in,zohorecruit,", "eu,zohorecruit,", "au,com,zohorecruit,"],
    address: /\b([a-z0-9-]+\.zohorecruit\.(?:com\.au|com|in|eu))\/jobs\/([\w-]{1,60})/gi,
    read: parseZoho,
    name: zohoCompanyName,
  },
  softgarden: {
    ...onHost("softgarden.io"),
    read: (html: string, company, token) =>
      parseSoftgarden(html, company, `${token}.softgarden.io`),
    name: softgardenCompanyName,
  },
  easycruit: {
    ...onHost("easycruit.com"),
    read: (xml: string, company, token) => parseEasycruit(xml, company, `${token}.easycruit.com`),
  },
  // The feed names no employer: read its name on the careers site ("careers.pageuppeople.com/541/cw/en/listing").
  pageup: { ...onPath("careers.pageuppeople.com"), read: parsePageup },
  // Its list only counts (probe() reads it): "{tenant}.wd5.myworkdayjobs.com/en-US/{site}", or the same site as
  // "wd5.myworkdaysite.com/en-US/recruiting/{tenant}/{site}" (addressesIn rewrites it).
  workday: {
    crawl: ["com,myworkdayjobs,", "com,myworkdaysite,"],
    address:
      /\b([a-z0-9-]+\.wd\d+)\.myworkdayjobs\.com\/(?:[a-z]{2}(?:-[a-z]{2,4})?\/)?(?!(?:wday|jobs?|login|robots|sitemap|favicon)(?![\w-]))([\w-]+)/gi,
    read: () => [],
  },
};

const CACHE = path.join(process.cwd(), "node_modules/.cache/job-boards");
const PROBES = path.join(CACHE, "probes.jsonl");
const FRESH_MS = 90 * DAY_MS;
const PROBE_TTL_MS = 7 * DAY_MS;
const TOKEN = /^[a-z0-9][a-z0-9._-]{0,99}$/i;
const NOT_TOKENS = new Set(
  "embed api v1 jobs job careers static assets favicon.ico robots.txt sitemap.xml b meeting _next www app en de fr es nl sv help support status cdn img images login signin career feed 404".split(
    " ",
  ),
);

const has = (flag: string) => process.argv.includes(flag);
const argOf = (flag: string) =>
  has(flag) ? process.argv[process.argv.indexOf(flag) + 1] : undefined;
const listOf = (flag: string) => argOf(flag)?.split(",");
const headers = { "User-Agent": USER_AGENT };
const keyOf = (ats: string, token: string) => `${ats}:${token.toLowerCase()}`;
const most = (counts: Record<string, number>) => Object.entries(counts).sort((a, b) => b[1] - a[1]);

// A name to compare by, in any script: without legal forms, spaces and accents.
const norm = (name: string) =>
  name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(
      /\b(inc|llc|ltd|limited|corp|corporation|co|gmbh|ai|hq|labs?|technologies|technology|the)\b/g,
      " ",
    )
    .replace(/[^\p{L}\p{N}]/gu, "");

// Without what a page adds to the name: "Jobs @ Acme", "Acme - Karriere", "Acme Early Careers", "Acme | Join us".
const CAREERS =
  "(?:(?:early |all |contract |linkedin |operations |corporate )?(?:careers(?: opportunities| page)?|career (?:opportunities|page)|jobs)|karriere(?:seite)?|(?:current )?vacancies|open positions|offene stellen|stellenangebote)";
const FIRST = new RegExp(
  `^(?:${CAREERS}|trabajos|join (?:the team|our team))(?:\\s+(?:at|bei|en)\\s+|\\s*[-@:|]\\s*)`,
  "i",
);
const LAST = new RegExp(`(?:\\s*[-–|:]\\s*|\\s+)${CAREERS}(?:\\s*\\([A-Z]{2}\\))?$`, "i");
const cleanName = (name: string) =>
  decodeEntities(name)
    .replace(/\s+/g, " ")
    .trim()
    .replace(FIRST, "")
    .split(/\s+[|–—]\s+/)[0]!
    .replace(LAST, "")
    .slice(0, 80);

// A short handle reads as letters ("3M", "UBC"); a longer one gets capitals.
function nameFromHandle(handle: string): string {
  const clean = handle.replace(/[-_]+/g, " ").trim();
  return clean.length <= 4
    ? clean.toUpperCase()
    : clean.replace(/(^| )./g, (at) => at.toUpperCase());
}

const GENERIC =
  /^(careers?|external|ext|externo|jobs?|site|search|opportunities|us|en|global|join|portal|recruiting|work|with|at|experienced|professional|\d+)$/i;

// Workday's list names no employer. The site often spells it ("CanadaGooseCareers"): used when its words, run together,
// are the tenant's handle.
function workdayName(token: string): string {
  const { tenant, site } = workdayBoard(token);
  const words = site
    .replace(/([a-z])([A-Z])|([A-Z])(?=[A-Z][a-z])/g, "$1$3 $2")
    .split(/[\s_-]+/)
    .filter((word) => word && !GENERIC.test(word));
  const joined = words.join("").toLowerCase();
  const fits = joined.length > 1 && (joined.startsWith(tenant) || tenant.startsWith(joined));
  return nameFromHandle(fits && /[A-Z]/.test(site) ? words.join(" ") : tenant);
}

const SEEDS = [...BOARD_SEEDS, ...WORLDWIDE_SEEDS];
const SEEDED = new Set(SEEDS.map((seed) => keyOf(seed.ats, seed.token)));
// "Acme" must not join a list that already has "Acme Careers".
const SEEDED_NAMES = new Set(
  SEEDS.flatMap(({ company }) => [norm(company), norm(cleanName(company))]),
);

// Second boards, job boards, staffing and participant pools: not one employer's own openings.
const NOT_EMPLOYER =
  /staffing|recruit|recrut|rekryt|henkilöstö|personalberat|personalmanagement|ärztevermittl|executive search|search group|\bhires\b|bemanning|personaldienst|personalvermittl|zeitarbeit|detacher|uitzend|\binterim|\b(?:hr|rh)\b|randstad|talent (partners|community|network|pool|solutions|acquisition)|\btalent\b|personnel|headhunt|job ?board|jobs? (portal|network|abroad)|employment|workforce|manpower|outsourc|\bagency\b|consultancy|consulting group|\bhire\b|hiring|\bgig (work|jobs|economy|platform|marketplace)\b|freelance|\bclients?\b|referral|general application|\binternal\b|\btest\b|\bsandbox\b|\bdemo\b|prolific academic|participant|american ?income ?life|adjuster|inspections$|^aflac|globe ?life|primerica/i;
// The same kind under names that don't say so, found by reading the biggest boards.
const NOT_EMPLOYER_TOKENS = new Set(
  `teamtailor:migen teamtailor:eworgmbh teamtailor:gendajob teamtailor:worksterjobs lever:destinationknot
   lever:aisle_and_abroad jazzhr:jazzwebinars jazzhr:behatplanthreesub recruitee:eworgmbh jazzhr:aoglobelifesholaadebayo
   lever:jobgether lever:aogarciaagency lever:bluelightconsulting workable:kreyco workable:next-job-abroad
   workable:mercier-consultancy-group workable:pavago workable:clients-blackbox-inc workable:toloka-ai workable:huzzle
   workable:nogigiddy workable:hire-resolve-the-top-recruitment-agency workable:tehora workable:cxg workable:weekday-1
   workable:fuku workable:apt-resources workable:raydar workable:wealthbridge-financial-group
   workable:mediix-recruitment greenhouse:prolificacademicltd greenhouse:oosmanagementcorp greenhouse:liquidpersonnel
   greenhouse:hrtechx greenhouse:privateequityinsights ashby:bjakcareer pinpoint:trilongroup gem:testbox-buffer4
   gem:testbox-buffer5 gem:blazetalent gem:ketchtalent gem:ssg personio:suhm-ventures
   personio:element-personalberatung personio:internaljobsatro personio:dreibrueder-peoplex-gmbh personio:talentandcare
   workable:joss-search workable:staff4me workable:talentspoc-llc workable:tcw jazzhr:appcast jazzhr:jobtarget
   jazzhr:myjobhelper jazzhr:intuit jazzhr:jazzhrenablement jazzhr:resourcingedgenfrdemo jazzhr:focusstaff
   jazzhr:hrxservices jazzhr:zenefits1 jazzhr:omegahires
   teamtailor:talentflow teamtailor:talentx teamtailor:headhuntersperu teamtailor:lhigroup teamtailor:methodjob
   jobvite:lhhcareers jobvite:medicushcs jobvite:myhrpartnerinc jobvite:buckman jobvite:shutterflyinc hrmos:athuman
   hrmos:tempstaff hrmos:yamatohc softgarden:prs-personal talentsoft:allianceemploi-career
   teamtailor:clefjob teamtailor:jobsbynordics teamtailor:jobsolutionsweden`.split(/\s+/),
);

type Candidate = { ats: BoardSource; token: string; seen: number };

// The boards a text names and no list has, with how often it names them.
function addressesIn(file: string, ats: BoardSource, found: Map<string, Candidate>) {
  const text = readFileSync(file, "utf8").replace(
    /\b(wd\d+)\.myworkdaysite\.com\/(?:[a-z]{2}(?:-[a-z]{2,4})?\/)?recruiting\/([a-z0-9-]+)\//gi,
    "$2.$1.myworkdayjobs.com/",
  );
  for (const [, first = "", site] of text.matchAll(SYSTEMS[ats]!.address)) {
    const start = ats === "ashby" ? first : first.toLowerCase();
    if (!TOKEN.test(start) || (!site && NOT_TOKENS.has(start.toLowerCase()))) continue;
    const token = site ? `${start}/${site}` : start;
    const key = keyOf(ats, token);
    if (!SEEDED.has(key)) found.set(key, { ats, token, seen: (found.get(key)?.seen ?? 0) + 1 });
  }
}

// Common Crawl's index, read from its files as its index server often times out: cluster.idx says which compressed
// blocks hold a system's hosts, and only those are fetched, one a second.
async function readCrawl(crawl: string, systems: BoardSource[]) {
  const from = `https://data.commoncrawl.org/cc-index/collections/${crawl}/indexes`;
  const dir = path.join(CACHE, crawl);
  mkdirSync(dir, { recursive: true });
  const wanted = (ats: BoardSource, line: string) =>
    SYSTEMS[ats]!.crawl.some((prefix) => line.startsWith(prefix));
  const missing = systems.filter((ats) => !existsSync(path.join(dir, `${ats}.idx`)));
  if (missing.length > 0) {
    const res = await fetch(`${from}/cluster.idx`, { headers });
    if (!res.ok || !res.body) throw new Error(`${crawl}: cluster.idx answered ${res.status}`);
    const blocks = new Map(missing.map((ats) => [ats, new Set<string>()]));
    const decoder = new TextDecoder();
    let before = "";
    let rest = "";
    for await (const chunk of res.body) {
      const lines = (rest + decoder.decode(chunk, { stream: true })).split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines) {
        // The block before the first match starts before the host and may end in it.
        // A small system's hosts can sit inside one block that starts before them and ends after them.
        for (const [ats, kept] of blocks)
          if (wanted(ats, line)) kept.add(before).add(line);
          else if (SYSTEMS[ats]!.crawl.some((prefix) => before < prefix && prefix < line))
            kept.add(before);
        before = line;
      }
    }
    for (const [ats, kept] of blocks)
      writeFileSync(path.join(dir, `${ats}.idx`), [...kept].join("\n"));
  }
  for (const ats of systems)
    for (const line of readFileSync(path.join(dir, `${ats}.idx`), "utf8").split("\n")) {
      const [, shard, offset, length, block] = line.split("\t");
      const file = path.join(dir, `${ats}.${block}.txt`);
      if (!shard || existsSync(file)) continue;
      const Range = `bytes=${offset}-${Number(offset) + Number(length) - 1}`;
      const res = await fetch(`${from}/${shard}`, { headers: { ...headers, Range } });
      if (res.status !== 206) throw new Error(`${crawl}: ${shard} answered ${res.status}`);
      const rows = gunzipSync(Buffer.from(await res.arrayBuffer()))
        .toString()
        .split("\n");
      writeFileSync(file, rows.filter((row) => wanted(ats, row)).join("\n"));
      await sleep(1_000);
    }
}

const OWN_SITES: BoardSource[] = ["teamtailor", "pinpoint", "softgarden", "talentsoft"];

class Stop extends Error {}
const pace = pacer({ ...HOST_SPACING_MS, "apply.workable.com": 5_000 }, 1_000, true);

async function get(url: URL, body?: unknown, redirect: RequestRedirect = "manual") {
  await pace(url);
  try {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { ...headers, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      redirect,
      signal: AbortSignal.timeout(30_000),
    });
    const text = await res.text();
    // A challenge page names itself in its title or loads the challenge script; a normal page may mention reCAPTCHA.
    const title = /<title>([^<]*)<\/title>/i.exec(text.slice(0, 5_000))?.[1] ?? "";
    if (
      res.status === 429 ||
      res.headers.has("cf-mitigated") ||
      /just a moment|attention required|captcha|access denied|are you a robot|verify you are human/i.test(
        title,
      ) ||
      /cdn-cgi\/challenge-platform|cf-chl-/i.test(text.slice(0, 20_000))
    )
      throw new Stop(`${res.status} "${title}" at ${url.host}`);
    return { status: res.status, text };
  } catch (error) {
    if (error instanceof Stop) throw error;
    return { status: 0, text: "" };
  }
}

const robots = new Map<string, Promise<string | null>>();
// A missing robots.txt allows everything and an unreachable one nothing (RFC 9309); its redirects are followed.
async function allowed(url: URL): Promise<boolean> {
  const pending =
    robots.get(url.host) ??
    get(new URL("/robots.txt", url), undefined, "follow").then(({ status, text }) =>
      status === 200 ? text : status >= 400 && status < 500 ? "" : null,
    );
  robots.set(url.host, pending);
  const rules = await pending;
  return rules !== null && robotsAllows(rules, USER_AGENT.split("/")[0]!, url.pathname);
}

type Probe = {
  ats: BoardSource;
  token: string;
  at: number;
  name: string;
  jobs: number;
  fresh: number;
  // Engineering, data, design and product roles.
  builders: number;
  places: Record<string, number>;
};

const BUILDERS = new Set<string | null>(["engineering", "data", "design", "product"]);

// What a board holds now; null when it didn't answer.
async function probe({ ats, token }: Candidate): Promise<Probe | null> {
  const url = boardUrl(ats, token);
  // Counting needs no post's text, ten times the bytes.
  for (const extra of ["content", "details"]) url.searchParams.delete(extra);
  const result: Probe = {
    ats,
    token,
    at: Date.now(),
    name: "",
    jobs: 0,
    fresh: 0,
    builders: 0,
    places: {},
  };
  // An employer's own host says no for itself; a host they all share says it for the system.
  const shared = !url.hostname.startsWith(token.toLowerCase().split("/")[0]!);
  if (!(await allowed(url))) {
    if (shared) throw new Stop(`robots.txt at ${url.host}`);
    return result;
  }
  const { status, text } = await get(url, ats === "workday" ? workdayListBody(0) : undefined);
  if (status === 403 && shared) throw new Stop(`403 at ${url.host}`);
  if (status === 0 || status >= 500) return null;
  if (status !== 200) return result;
  const count = (place: string | null, jobs = 1) => {
    if (place) result.places[place] = (result.places[place] ?? 0) + jobs;
  };
  try {
    const { read, name } = SYSTEMS[ats]!;
    const data = (/^\s*[[{]/.test(text) ? JSON.parse(text) : text) as never;
    if (ats === "workday") {
      const page = parseWorkdayList(data);
      result.jobs = result.fresh = page.total;
      for (const value of countryFacet(page.facets)?.values ?? []) count(value.code, value.count);
      result.name = workdayName(token);
      return result;
    }
    const jobs = read(data, "", token);
    result.jobs = jobs.length;
    // The daily read keeps a job with no date from the day it first sees it, so it counts here too.
    result.fresh = jobs.filter(
      ({ postedAt }) => !postedAt || result.at - postedAt <= FRESH_MS,
    ).length;
    result.builders = jobs.filter((job) => BUILDERS.has(roleFamily(job.title))).length;
    for (const job of jobs) for (const place of jobPlaceTokens(job.location)) count(place);
    result.name = name?.(data) ?? "";
  } catch {
    return result;
  }
  const page = careersUrl(ats, token);
  if (!result.name && result.fresh > 0 && page)
    result.name = /<title>([^<]*)<\/title>/i.exec((await get(new URL(page))).text)?.[1] ?? "";
  // These two spell the employer in its address.
  if (!result.name && (ats === "jazzhr" || ats === "zoho"))
    result.name = nameFromHandle(token.split(".")[0]!);
  return { ...result, name: cleanName(result.name) };
}

const probes = new Map<string, Probe>();
const noteProbe = (probed: Probe) => probes.set(keyOf(probed.ats, probed.token), probed);

// One queue a system (Workday: a shard), the most seen boards first.
async function probeAll(candidates: Candidate[]) {
  const stopAt = Date.now() + Number(argOf("--hours") ?? 3) * HOUR_MS;
  const queues = Map.groupBy(candidates, ({ ats, token }) =>
    ats === "workday" ? workdayShard(workdayBoard(token).host) : ats,
  );
  const ask = async ([queue, list]: [string | null, Candidate[]]) => {
    let failures = 0;
    for (const candidate of list.sort((a, b) => b.seen - a.seen)) {
      if (Date.now() > stopAt) break;
      const known = probes.get(keyOf(candidate.ats, candidate.token));
      if (known && Date.now() - known.at < PROBE_TTL_MS) continue;
      const probed = await probe(candidate);
      failures = probed ? 0 : failures + 1;
      if (failures >= 5) throw new Stop(`5 failures in a row at ${candidate.token}`);
      if (!probed) continue;
      noteProbe(probed);
      appendFileSync(PROBES, `${JSON.stringify(probed)}\n`);
    }
    console.log(`${queue}: done`);
  };
  await Promise.all(
    [...queues].map((queue) =>
      ask(queue).catch((error: unknown) => {
        if (!(error instanceof Stop)) throw error;
        console.log(`STOPPED ${queue[0]}: ${error.message}`);
      }),
    ),
  );
}

// Employers that aren't venture-backed startups whatever their board's size.
const NOT_STARTUP =
  /universit|college|school|academy|hospital|health system|medical center|clinic\b|county|city of|state of|government|ministry|church|law firm|consult|llp\b|\bllc\b|l\.l\.c|\bl\.p\.|\blp\b|bank\b|credit union|realty|restaurant|hotel|casino|charter|district|foundation\b|society\b|association\b|council\b|museum|institute|nonprofit|cooperative|capital management|asset management|investment|family office|private equity|trading\b|advisors|holdings|\bbet\b|memecoin|airdrop|intern(ship)?s?\b|graduates?\b|early careers|linkedin|website|external|careers page|marketplace/i;

type YcCompany = { name: string; batch: string; status: string; team_size: number | null };

async function ycCompanies(): Promise<Map<string, YcCompany>> {
  const res = await fetch("https://yc-oss.github.io/api/companies/all.json", { headers });
  if (!res.ok) throw new Error(`Y Combinator's list answered ${res.status}`);
  return new Map(
    ((await res.json()) as YcCompany[]).map((company) => [norm(company.name), company]),
  );
}

// Why a board counts as a startup's; nothing when it doesn't. "Winter 2024" is "W24"; Spring and Fall are X and F.
function startup(board: Probe, yc: Map<string, YcCompany>): Partial<BoardSeed> {
  if (board.ats === "workday" || NOT_STARTUP.test(board.name)) return {};
  const backed = yc.get(norm(board.name));
  const [, season, year] =
    /^(Winter|Summer|Spring|Fall) \d\d(\d\d)$/.exec(backed?.batch ?? "") ?? [];
  if (backed && season) {
    const batch = `${season === "Spring" ? "X" : season[0]}${year}`;
    const young = backed.status === "Active" && (backed.team_size ?? 0) <= 1_000;
    return young ? { startup: true, yc: batch, why: `Y Combinator ${batch}` } : {};
  }
  return board.jobs <= 150 && board.builders >= Math.max(1, board.jobs / 4)
    ? { startup: true, why: "Likely startup: small board, a quarter or more builder roles" }
    : {};
}

// Boards that show a bigger one's jobs again (VINCI's brands, JBS's), found by comparing their titles, and Talentsoft
// sites whose list page says noindex.
const LEFT_OUT = new Set(
  `softgarden:omexom softgarden:actemium softgarden:ves-ia
   softgarden:vinci-energies-deutschland-building-solutions-gmbh jobvite:pilgrims jobvite:empirepacking jobvite:ookla
   jobvite:everyday-health-professional jobvite:ziff-davis-shopping jobvite:torexgold-sp talentsoft:enedis-recrute
   talentsoft:edf-recrute talentsoft:dexia-career talentsoft:howdens-career talentsoft:mnt-coll
   talentsoft:acareer-mobility talentsoft:ars-la-reunion-recrute talentsoft:cfaointernalcareers`.split(
    /\s+/,
  ),
);

// The live boards no list has: one a company, the one with the most recent jobs. Each of a Workday employer's sites
// lists its own.
function choose(): Probe[] {
  const countries = listOf("--country");
  const only = listOf("--only");
  const chosen = new Map<string, Probe>();
  for (const [key, board] of probes) {
    const { ats, token, name, fresh, places } = board;
    if (fresh < 1 || SEEDED.has(key) || (only && !only.includes(ats))) continue;
    if (!name || NOT_EMPLOYER.test(name) || NOT_EMPLOYER_TOKENS.has(key) || LEFT_OUT.has(key))
      continue;
    // PageUp in the US is mostly its public universities (docs/job-sources.md, "Left out").
    if (ats === "pageup" && ["US", undefined].includes(most(places)[0]?.[0])) continue;
    if (/recruit|staffing/i.test(token.replace("zohorecruit", ""))) continue;
    if (countries && !countries.includes(most(places)[0]?.[0] ?? "")) continue;
    const company = ats === "workday" ? key : norm(name) || key;
    if (!SEEDED_NAMES.has(company) && fresh > (chosen.get(company)?.fresh ?? 0))
      chosen.set(company, board);
  }
  return [...chosen.values()].sort(
    (a, b) => a.ats.localeCompare(b.ats) || a.token.localeCompare(b.token),
  );
}

async function main() {
  mkdirSync(CACHE, { recursive: true });
  if (has("--stapply"))
    for (const ats of STAPPLY_SOURCES.filter((one) => listOf("--only")?.includes(one) ?? true))
      for (const board of await stapplyBoards(ats, Date.now()))
        noteProbe({ ...board, at: Date.now(), name: cleanName(board.name) });
  else if (existsSync(PROBES))
    for (const line of readFileSync(PROBES, "utf8").trim().split("\n"))
      noteProbe(JSON.parse(line) as Probe);
  const systems = (Object.keys(SYSTEMS) as BoardSource[]).filter(
    (ats) => listOf("--only")?.includes(ats) ?? true,
  );
  for (const crawl of listOf("--crawls") ?? []) await readCrawl(crawl, systems);
  const found = new Map<string, Candidate>();
  const list = argOf("--list");
  for (const ats of systems)
    for (const file of [
      ...globSync(path.join(CACHE, `CC-*/${ats}.*.txt`)),
      ...(list ? [list] : []),
    ])
      addressesIn(file, ats, found);
  if (has("--probe")) await probeAll([...found.values()]);

  const chosen = choose();
  const places: Record<string, number> = {};
  for (const board of chosen)
    for (const [place, jobs] of most(board.places)) places[place] = (places[place] ?? 0) + jobs;
  console.table(
    systems.map((ats) => {
      const boards = chosen.filter((board) => board.ats === ats);
      const jobs = boards.reduce((sum, board) => sum + board.jobs, 0);
      const named = [...found.values()].filter((board) => board.ats === ats).length;
      return { system: ats, "not in a list": named, "live now": boards.length, jobs };
    }),
  );
  console.log(
    `Most jobs: ${most(places)
      .slice(0, 25)
      .map((entry) => entry.join(" "))
      .join(", ")}`,
  );
  if (!has("--write")) return;
  const yc = await ycCompanies();
  // An employer can keep robots off its own site: the probe asks first, a row from a file hasn't.
  const open = await Promise.all(
    chosen.map(
      ({ ats, token }) =>
        !has("--stapply") || !OWN_SITES.includes(ats) || allowed(boardUrl(ats, token)),
    ),
  );
  const seeds = chosen
    .filter((_, at) => open[at])
    .map((board): BoardSeed => {
      const { ats, token, name } = board;
      return { ats, token, company: name, ...startup(board, yc) };
    });
  const target = has("--stapply") ? "stapply" : "worldwide";
  writeFileSync(seedFile(target), seedLines([...readSeeds(target), ...seeds]));
  console.log(`Added ${seeds.length} boards to the ${target} list.`);
}

if (import.meta.main) await main();
