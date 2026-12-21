// bun scripts/sources/discover-workday.ts --cc DIR [--probe] [--hours N] [--report] [--write FILE]
// Finds more Workday career sites (docs/job-sources.md, "Workday"; owner-approved 2026-11-22) from Common Crawl URL
// lists, then asks each site's job search once for its open-job count and its country facet.
// --cc DIR: *.txt files of crawled URLs, one per line (scratch output of a Common Crawl index read for
//   `com,myworkdayjobs,`). Sites already in BOARD_SEEDS are left out.
// --probe: one POST per site ({limit: 20, offset: 0}), after that host's robots.txt allows the job search. One queue per
//   Workday shard (wd1, wd5, ...), 1.5 s apart, shards in parallel. A shard stops at its first challenge page
//   (Cloudflare "cf-mitigated") or 429; a tenant's own 403 skips only that site. Three stopped shards stop the run. Probes are cached for 7 days in
//   node_modules/.cache/workday-boards, so a run can stop and carry on (or run on a CI runner and copy the cache back).
// --seeded: probe or report the sites already seeded instead of the crawl's.
// --report: open jobs by continent and country. --write FILE: the found sites as TSV (token, jobs, top country).
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import {
  countryFacet,
  parseWorkdayList,
  workdayListBody,
  workdayListUrl,
  workdayRobotsUrl,
} from "../../src/features/jobs/lib/feed/parsers/workday";
import { workdayBoard, type WorkdayBoard } from "../../src/features/jobs/lib/feed/careers";
import { robotsAllows } from "../../src/features/jobs/lib/feed/robots";
import { BOARD_SEEDS } from "../../src/features/jobs/lib/feed/seeds";

const CACHE = path.join(process.cwd(), "node_modules/.cache/workday-boards");
const PROBES = path.join(CACHE, "probes.jsonl");
const UA = "OttoResumeBot/1.0";
const SPACING_MS = 1_500;
const TTL_MS = 7 * 24 * 60 * 60 * 1_000;

const has = (flag: string) => process.argv.includes(flag);
const argOf = (flag: string) => {
  const at = process.argv.indexOf(flag);
  return at === -1 ? null : (process.argv[at + 1] ?? null);
};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Probe = {
  token: string;
  at: number;
  status: "ok" | "none" | "robots" | "fail";
  total: number;
  countries: Record<string, number>;
};

const LOCALE = /^[a-z]{2}(?:-[A-Za-z]{2,4})?$/;
const NOT_SITE = new Set([
  "wday",
  "job",
  "jobs",
  "login",
  "robots.txt",
  "sitemap.xml",
  "favicon.ico",
]);

// "https://acme.wd5.myworkdayjobs.com/en-US/External/job/..." -> "acme.wd5/External", with how often it was seen.
function sitesFromCrawl(dir: string): Map<string, number> {
  const seen = new Map<string, number>();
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
      if (!host.endsWith(".myworkdayjobs.com")) continue;
      const [tenant, shard] = host.split(".");
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] && LOCALE.test(parts[0])) parts.shift();
      const site = parts[0];
      if (!tenant || !shard || !site || NOT_SITE.has(site.toLowerCase())) continue;
      const token = `${tenant}.${shard}/${site}`;
      try {
        workdayBoard(token);
      } catch {
        continue;
      }
      seen.set(token, (seen.get(token) ?? 0) + 1);
    }
  }
  return seen;
}

const SEEDED = new Set(
  BOARD_SEEDS.filter((seed) => seed.ats === "workday").map((seed) => seed.token.toLowerCase()),
);

class Stop extends Error {}

async function call(url: URL, body?: unknown): Promise<{ status: number; text: string }> {
  try {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: {
        "User-Agent": UA,
        Accept: "application/json, text/plain;q=0.8",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: "manual",
      signal: AbortSignal.timeout(30_000),
    });
    const text = await res.text();
    if (res.headers.get("cf-mitigated") || /<title>Just a moment/i.test(text.slice(0, 3_000)))
      throw new Stop(`challenge at ${url.host}`);
    // A 429 is the shard asking us to slow down; a plain 403 is one tenant's site (closed or private).
    if (res.status === 429) throw new Stop(`429 at ${url.host}`);
    return { status: res.status, text };
  } catch (error) {
    if (error instanceof Stop) throw error;
    return { status: 0, text: "" };
  }
}

const robotsCache = new Map<string, boolean>();
async function allowed(board: WorkdayBoard): Promise<boolean> {
  const base = `/wday/cxs/${board.tenant}/${board.site}`;
  const { status, text } = await call(workdayRobotsUrl(board));
  // A missing file allows everything (RFC 9309); an unreachable one doesn't.
  if (status !== 200) return status >= 400 && status < 500;
  return robotsAllows(text, "OttoResumeBot", `${base}/jobs`);
}

function loadProbes(): Map<string, Probe> {
  const out = new Map<string, Probe>();
  if (existsSync(PROBES))
    for (const line of readFileSync(PROBES, "utf8").split("\n"))
      if (line) {
        const probe = JSON.parse(line) as Probe;
        out.set(probe.token, probe);
      }
  return out;
}

async function probeAll(tokens: string[], probes: Map<string, Probe>) {
  mkdirSync(CACHE, { recursive: true });
  const now = Date.now();
  const stopAt = now + Number(argOf("--hours") ?? 2) * 60 * 60 * 1_000;
  const shards = new Map<string, string[]>();
  for (const token of tokens) {
    const shard = token.split("/")[0]!.split(".")[1]!;
    shards.set(shard, [...(shards.get(shard) ?? []), token]);
  }
  let stoppedShards = 0;
  await Promise.all(
    [...shards.entries()].map(async ([shard, list]) => {
      let done = 0;
      try {
        for (const token of list) {
          if (Date.now() > stopAt || stoppedShards >= 3) return;
          const cached = probes.get(token);
          if (cached && now - cached.at < TTL_MS) continue;
          const board = workdayBoard(token);
          const probe: Probe = { token, at: now, status: "fail", total: 0, countries: {} };
          let ok = robotsCache.get(board.host);
          if (ok === undefined) {
            ok = await allowed(board);
            robotsCache.set(board.host, ok);
            await sleep(SPACING_MS);
          }
          if (!ok) probe.status = "robots";
          else {
            const { status, text } = await call(workdayListUrl(board), workdayListBody(0));
            if (status === 200) {
              try {
                const page = parseWorkdayList(JSON.parse(text));
                probe.status = page.total > 0 ? "ok" : "none";
                probe.total = page.total;
                for (const value of countryFacet(page.facets)?.values ?? [])
                  probe.countries[value.code ?? "?"] =
                    (probe.countries[value.code ?? "?"] ?? 0) + value.count;
              } catch {
                probe.status = "none";
              }
            } else if (status >= 300 && status < 500) probe.status = "none";
            await sleep(SPACING_MS);
          }
          probes.set(token, probe);
          appendFileSync(PROBES, `${JSON.stringify(probe)}\n`);
          if (++done % 100 === 0) console.log(`${shard}: ${done} probed`);
        }
        console.log(`${shard}: done (${done} probed)`);
      } catch (error) {
        if (!(error instanceof Stop)) throw error;
        stoppedShards += 1;
        console.log(`STOPPED ${shard}: ${error.message}`);
      }
    }),
  );
}

const CONTINENT: [string, string][] = [
  ["North America", "US PR GU VI MP AS UM CA MX"],
  [
    "Europe",
    "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK IS LI NO CH GB AD AL BA BY FO GG GI IM JE MC MD ME MK RS RU SM UA VA AX SJ",
  ],
  [
    "Asia",
    "JP KR CN HK TW MO SG MY TH VN PH ID IN PK BD LK NP BT MV MM KH LA BN MN TL KZ KG TJ TM UZ AF AE BH IL IQ IR JO KW LB OM PS QA SA SY TR YE AM AZ GE",
  ],
  ["Oceania", "AU NZ PG FJ NC PF WS TO VU SB KI FM MH NR PW TV"],
  [
    "South America & Caribbean",
    "AR BO BR BZ CL CO CR CU DO EC GT HN HT NI PA PE PY SV UY VE GY SR GF JM TT BS BB",
  ],
  [
    "Africa",
    "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TG TN TZ UG YT ZA ZM ZW",
  ],
];
const continentOf = (code: string) =>
  CONTINENT.find(([, codes]) => codes.split(" ").includes(code))?.[0] ?? "Unknown";

function report(probes: Map<string, Probe>, tokens: Set<string>) {
  const ok = [...probes.values()].filter((p) => p.status === "ok" && tokens.has(p.token));
  const total = ok.reduce((sum, p) => sum + p.total, 0);
  const byContinent = new Map<string, number>();
  const byCountry = new Map<string, number>();
  for (const p of ok) {
    const facetSum = Object.values(p.countries).reduce((a, b) => a + b, 0);
    // A site whose facet doesn't add up to its total (multi-country jobs, or no facet) counts the rest as Unknown.
    // A job in two countries counts in both facets: scale the facet down to the site's total.
    const scale = facetSum > p.total ? p.total / facetSum : 1;
    for (const [code, raw] of Object.entries(p.countries)) {
      const count = Math.round(raw * scale);
      byCountry.set(code, (byCountry.get(code) ?? 0) + count);
      byContinent.set(continentOf(code), (byContinent.get(continentOf(code)) ?? 0) + count);
    }
    if (facetSum < p.total)
      byContinent.set("Unknown", (byContinent.get("Unknown") ?? 0) + p.total - facetSum);
  }
  const counts = (status: Probe["status"]) =>
    [...probes.values()].filter((p) => p.status === status && tokens.has(p.token)).length;
  console.log(
    `sites: ${tokens.size} new; probed ok ${ok.length}, empty ${counts("none")}, robots ${counts("robots")}, failed ${counts("fail")}`,
  );
  // A tenant's sites often list the same jobs (an external site and a students' site): the biggest site per tenant
  // is the safe count, the sum the most it could be.
  const perTenant = new Map<string, number>();
  for (const p of ok) {
    const tenant = p.token.split(".")[0]!;
    perTenant.set(tenant, Math.max(perTenant.get(tenant) ?? 0, p.total));
  }
  const safe = [...perTenant.values()].reduce((sum, n) => sum + n, 0);
  console.log(
    `open jobs on new sites: ${total} (biggest site per tenant: ${safe}, ${perTenant.size} tenants)`,
  );
  console.log(
    `median per site: ${ok.map((p) => p.total).sort((a, b) => a - b)[Math.floor(ok.length / 2)] ?? 0}`,
  );
  for (const [name, count] of [...byContinent.entries()].sort((a, b) => b[1] - a[1]))
    console.log(`  ${name}: ${count}`);
  console.log(
    `top countries: ${[...byCountry.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([code, count]) => `${code} ${count}`)
      .join(", ")}`,
  );
}

async function main() {
  const dir = argOf("--cc");
  if (!dir) throw new Error("--cc DIR is required");
  // --seeded: the sites already in BOARD_SEEDS instead, to see how many of their jobs the per-site cap leaves out.
  const sites = has("--seeded")
    ? new Map(
        BOARD_SEEDS.filter((seed) => seed.ats === "workday").map(
          (seed) => [seed.token, 1] as const,
        ),
      )
    : sitesFromCrawl(dir);
  // Per tenant, the most-seen sites first; a tenant's internal or duplicate sites are usually seen least.
  // Each tenant's most-seen site first, then every tenant's second, and so on.
  const rank = new Map<string, number>();
  const tokens = [...sites.entries()]
    .filter(([token]) => has("--seeded") || !SEEDED.has(token.toLowerCase()))
    .sort((a, b) => b[1] - a[1])
    .map(([token, seen]) => {
      const tenant = token.split(".")[0]!;
      const nth = rank.get(tenant) ?? 0;
      rank.set(tenant, nth + 1);
      return { token, nth, seen };
    })
    .sort((a, b) => a.nth - b.nth || b.seen - a.seen)
    .map(({ token }) => token);
  const tenants = new Set(tokens.map((token) => token.split(".")[0]));
  console.log(`crawl: ${sites.size} sites, ${tokens.length} not seeded, ${tenants.size} tenants`);
  const probes = loadProbes();
  // --reverse: a second run from the other end of each shard's queue (each tenant host still waits 1.5 s).
  if (has("--probe")) await probeAll(has("--reverse") ? [...tokens].reverse() : tokens, probes);
  if (has("--report")) report(probes, new Set(tokens));
  const out = argOf("--write");
  if (out) {
    const rows = [...probes.values()]
      .filter((p) => p.status === "ok" && sites.has(p.token))
      .sort((a, b) => b.total - a.total)
      .map((p) => {
        const top = Object.entries(p.countries).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
        return `${p.token}\t${p.total}\t${top}`;
      });
    writeFileSync(out, `token\tjobs\ttop_country\n${rows.join("\n")}\n`);
    console.log(`wrote ${rows.length} sites to ${out}`);
  }
}

await main();
