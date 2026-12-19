// bun scripts/worldwide-seeds.ts workday --tsv FILE | jazzhr --dir DIR | zoho --cc DIR
// Writes the worldwide round's seed files (docs/job-sources.md, "Worldwide round"; read only with the CI job database,
// seeds.ts WORLDWIDE_SEEDS):
//   workday: src/lib/job-feed/seeds-workday.ts from `scripts/discover-workday.ts --write FILE` (token, jobs, top
//     country), one entry per site, the sites already in BOARD_SEEDS left out.
//   jazzhr: src/lib/job-feed/seeds-jazzhr.ts from JazzHR's job sitemaps (app.jazz.co/feeds/google/xml/N, listed in
//     its robots.txt), saved by hand into DIR (jazz0.xml ...): one employer per applytojob.com subdomain with a job,
//     recruiting shells left out.
//   zoho: src/lib/job-feed/seeds-zoho.ts from Common Crawl URL lists (*.txt) naming `{company}.zohorecruit.*/jobs/{portal}`.
// No request is made: the inputs are files.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BOARD_SEEDS } from "../src/lib/job-feed/seeds";
import type { BoardSeed } from "../src/lib/job-feed/types";

const OUT = fileURLToPath(new URL("../src/lib/job-feed/", import.meta.url));
const PART = 1_000;

function argOf(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index === -1 ? null : (process.argv[index + 1] ?? null);
}

const capital = (word: string) => (word ? word[0]!.toUpperCase() + word.slice(1) : word);

// A short handle reads as letters ("3M", "UBC"); a longer one gets a capital.
export function nameFromHandle(handle: string): string {
  const clean = handle.replace(/[-_]+/g, " ").trim();
  return clean.length <= 4 ? clean.toUpperCase() : clean.split(" ").map(capital).join(" ");
}

const GENERIC =
  /^(careers?|external|ext|externo|jobs?|site|search|opportunities|us|en|global|join|portal|recruiting|work|with|us|at|experienced|professional|\d+)$/i;

// Workday has no company name in its answers. The site often spells it ("CanadaGooseCareers", "Jackson_Careers"): used
// when its words, run together, are the tenant's handle; else the handle.
export function workdayName(tenant: string, site: string): string {
  const words = site
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[\s_-]+/)
    .filter((word) => word && !GENERIC.test(word));
  const joined = words.join("").toLowerCase();
  const fits =
    words.length > 0 &&
    /[A-Z]/.test(words.join("")) &&
    (joined === tenant || joined.startsWith(tenant) || tenant.startsWith(joined));
  return fits && joined.length >= 2 ? words.map(capital).join(" ") : nameFromHandle(tenant);
}

const quote = (value: string) => JSON.stringify(value);

function writeSeeds(file: string, header: string, seeds: BoardSeed[], name: string) {
  const parts: string[] = [];
  const names: string[] = [];
  for (let at = 0; at < seeds.length; at += PART) {
    const part = `PART_${parts.length + 1}`;
    names.push(part);
    const lines = seeds
      .slice(at, at + PART)
      .map(
        (seed) =>
          `  { ats: ${quote(seed.ats)}, token: ${quote(seed.token)}, company: ${quote(seed.company)} },`,
      );
    parts.push(`const ${part}: readonly BoardSeed[] = [\n${lines.join("\n")}\n];`);
  }
  const body = [
    `import type { BoardSeed } from "./types";`,
    "",
    header,
    ...parts.flatMap((part) => [part, ""]),
    `export const ${name}: readonly BoardSeed[] = [${names.map((part) => `...${part}`).join(", ")}];`,
    "",
  ].join("\n");
  writeFileSync(path.join(OUT, file), body);
  console.log(`${file}: ${seeds.length} boards`);
}

const seeded = new Set(BOARD_SEEDS.map((seed) => `${seed.ats}:${seed.token.toLowerCase()}`));

function workday(tsv: string) {
  const seeds: BoardSeed[] = [];
  const seen = new Set<string>();
  const names = new Map<string, string>();
  for (const line of readFileSync(tsv, "utf8").split("\n").slice(1)) {
    const [token, jobs] = line.split("\t");
    if (!token || !(Number(jobs) > 0)) continue;
    const key = token.toLowerCase();
    if (seeded.has(`workday:${key}`) || seen.has(key)) continue;
    seen.add(key);
    const [host, site] = token.split("/");
    const tenant = host!.split(".")[0]!;
    // One name a tenant, from its biggest site (the file is in job order): the store's duplicate check reads the name.
    const company = names.get(tenant) ?? workdayName(tenant, site ?? "");
    names.set(tenant, company);
    seeds.push({ ats: "workday", token, company });
  }
  seeds.sort((a, b) => a.token.localeCompare(b.token));
  writeSeeds(
    "seeds-workday.ts",
    '// Written by scripts/worldwide-seeds.ts workday (docs/job-sources.md, "Worldwide round"): Workday career sites found\n// by scripts/discover-workday.ts in Common Crawl that answered with open jobs on 2026-12-18. CI job database only.',
    seeds,
    "WORKDAY_FOUND",
  );
}

// Insurance-agent and adjuster recruiting shells: thousands of links each, not an employer's own openings.
const JAZZHR_SHELLS = /americanincomelife|adjuster|inspections$|^aflac|globelife|primerica/;

function jazzhr(dir: string) {
  const jobs = new Map<string, number>();
  for (const file of readdirSync(dir).filter((name) => /\.xml$/.test(name))) {
    const xml = readFileSync(path.join(dir, file), "utf8");
    for (const match of xml.matchAll(
      /https:\/\/([a-z0-9-]{1,63})\.applytojob\.com\/apply\/[A-Za-z0-9]+/g,
    )) {
      jobs.set(match[1]!, (jobs.get(match[1]!) ?? 0) + 1);
    }
  }
  const seeds = [...jobs.keys()]
    .filter((token) => !JAZZHR_SHELLS.test(token) && !seeded.has(`jazzhr:${token}`))
    .sort()
    .map((token): BoardSeed => ({ ats: "jazzhr", token, company: nameFromHandle(token) }));
  writeSeeds(
    "seeds-jazzhr.ts",
    '// Written by scripts/worldwide-seeds.ts jazzhr (docs/job-sources.md, "Worldwide round"): every applytojob.com employer\n// in JazzHR\'s job sitemaps on 2026-12-18, recruiting shells left out. The read takes the name from the careers page.',
    seeds,
    "JAZZHR_FOUND",
  );
}

function zoho(dir: string) {
  const portals = new Map<string, Set<string>>();
  const walk = (folder: string): string[] =>
    readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? walk(path.join(folder, entry.name))
        : entry.name.endsWith(".txt")
          ? [path.join(folder, entry.name)]
          : [],
    );
  for (const file of walk(dir)) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(
      /https?:\/\/([a-z0-9-]{1,63}\.zohorecruit\.(?:com\.au|com|in|eu))\/jobs\/([A-Za-z0-9_-]{1,60})/g,
    )) {
      const host = match[1]!;
      portals.set(host, (portals.get(host) ?? new Set()).add(match[2]!));
    }
  }
  const seeds = [...portals.entries()]
    .map(([host, found]): BoardSeed => {
      const portal = found.has("Careers") ? "Careers" : [...found].sort()[0]!;
      return {
        ats: "zoho",
        token: `${host}/${portal}`,
        company: nameFromHandle(host.split(".")[0]!),
      };
    })
    .sort((a, b) => a.token.localeCompare(b.token));
  writeSeeds(
    "seeds-zoho.ts",
    '// Written by scripts/worldwide-seeds.ts zoho (docs/job-sources.md, "Worldwide round"): Zoho Recruit career sites\n// named in Common Crawl URL lists. The read takes the name from the feed.',
    seeds,
    "ZOHO_FOUND",
  );
}

const command = process.argv[2];
if (command === "workday" && argOf("--tsv")) workday(argOf("--tsv")!);
else if (command === "jazzhr" && argOf("--dir")) jazzhr(argOf("--dir")!);
else if (command === "zoho" && argOf("--cc")) zoho(argOf("--cc")!);
else {
  console.error(
    "bun scripts/worldwide-seeds.ts workday --tsv FILE | jazzhr --dir DIR | zoho --cc DIR",
  );
  process.exit(1);
}
