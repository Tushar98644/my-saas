// Finds which employers on our lists are startups or other companies investors backed, by proof and not by the look of
// their board, and writes them to src/data/employers/startup-evidence.tsv (docs/job-sources.md, "Startups by proof").
//   bun scripts/sources/mark-startups.ts --companies FILE [--portfolios FILE] [--ask] [--write]
// The companies are People Data Labs' free file (CC BY 4.0), the .json.gz copy company-details.yml downloads. Portfolios
// is a TSV of employers (ats, token) whose name is on a venture investor's portfolio page. Funding rounds (Fundraising
// Fox, CC BY 4.0), Y Combinator's list and Wikidata's owned companies (CC0) are read from their sites, one request each.
// Job counts come from the job files (JOB_FILES_DIR, or R2 with the read key).
//
// Proof is a funding round, Y Combinator or a venture portfolio, of any year, and the company behind it must be the
// employer: the website on its own hiring page (--ask reads that page, once an employer, kept in
// node_modules/.cache/startups) is the backed company's. Without a website there, the company file must know one company
// by that name. When unsure, the answer is no.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readPdl, type PdlRow } from "@/features/companies/lib/facts/bulk";
import { companyDomain, nameHints, registrable } from "@/features/companies/lib/facts/domain";
import { PoliteFetcher } from "@/features/companies/lib/facts/fetch";
import { hiringPage, statedDomain } from "@/features/companies/lib/facts/hiring-page";
import { compact, coreName } from "@/features/companies/lib/facts/names";
import { WIKIDATA_ENDPOINT } from "@/features/companies/lib/facts/wikidata";
import { COUNTRY_CODES, countryName } from "@/features/eligibility/lib/places";
import { jobFiles } from "@/features/jobs/lib/files/read";
import { USER_AGENT } from "@/features/jobs/lib/posting/fetch";
import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { BOARD_SEEDS, seedFile, WORLDWIDE_SEEDS } from "@/features/jobs/lib/read/seeds";
import { ROLE_FAMILIES } from "@/features/jobs/lib/types";

const ROUNDS =
  "https://huggingface.co/datasets/fundraisingfox/venture-capital/resolve/main/rounds.csv";
const YC = "https://yc-oss.github.io/api/companies/all.json";
const SITES = path.resolve("node_modules/.cache/startups/sites.tsv");
// A name one company in the file has is its own from this length; shorter ones need a website that says the same.
const OWN_NAME = 6;

export type Employer = {
  ats: string;
  token: string;
  company: string;
  jobs: number;
  // Engineering, data, design and product roles among them.
  builders: number;
  // Jobs that treat, care for or teach people.
  carers: number;
  // Where its jobs are, the most first.
  countries: string[];
};
// stage: the furthest one it reached, and the year it first did. unstaged: rounds that name no stage; filed ones are
// known only from filings with the SEC, which a clinic or a property fund makes too.
export type Backing = {
  name: string;
  batch?: string;
  portfolio?: boolean;
  stage?: { is: string; year: number };
  unstaged?: { first: number; last: number; filed: boolean };
};

const nameKey = (name: string) => compact(coreName(name));
const siteOf = (website: string | null | undefined) =>
  registrable(
    (website ?? "")
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split(/[/:?]/)[0]!,
  );
const peopleOf = (size: string | null) => Number(/\d+$/.exec(size ?? "")?.[0] ?? Infinity);

const COUNTRIES = new Map(
  COUNTRY_CODES.map((code) => [compact(countryName(code)), code as string]),
);

// The one company in the file this employer is, or null: the same name, in a country it hires in, with more people than
// open jobs and a website that reads like the name or the board's address. Of two such companies, only one 20 times the
// size of the other.
export function companyOf(employer: Employer, named: readonly PdlRow[]): PdlRow | null {
  const { company, token, jobs, countries } = employer;
  const here = named.filter(({ country, size }) => {
    if (jobs > peopleOf(size)) return false;
    const code = COUNTRIES.get(compact(country ?? ""));
    return !code || countries.length === 0 || countries.slice(0, 6).includes(code);
  });
  const keys = new Set([nameKey(company), compact(token)]);
  const [first, second] = here
    .filter(({ website }) => {
      const site = siteOf(website);
      return site && (keys.has(compact(site.split(".")[0]!)) || keys.has(compact(site)));
    })
    .sort((a, b) => peopleOf(b.size) - peopleOf(a.size));
  if (first && (!second || peopleOf(first.size) >= 20 * peopleOf(second.size))) return first;
  const alone = !first && named.length === 1 && nameKey(company).length >= OWN_NAME;
  return alone ? (here[0] ?? null) : null;
}

// Never one, whoever backed it: staffing, care, schools, charities, government, investors, and parts of a company.
const NOT_BY_NAME =
  /staffing|recruit|recrut|talent|\bhir(?:e|ing)\b|personnel|manpower|outsourc|consult|agency|agentur|clinic|hospital|health system|medical (?:center|group)|dental|dentist|physician|therapy\b|school|academy|college|universit|\bcounty\b|city of|state of|government|ministry|church|charit|foundation\b|association\b|society\b|council\b|museum|institute|law firm|\bllp\b|restaurant|hotel|casino|realty|credit union|franchis|cooperative|(?:capital|asset) management|investment|family office|private equity|ventures\b|advisors|home ?care|senior living|hospice|autism|dealership|freelance|\b(?:part of|an?) .+ company\b|\bpart of\b/i;
const NOT_BY_INDUSTRY =
  /staffing|law practice|medical practice|mental health|primary\/secondary|higher education|religious|government|military|civic|non-?profit|philanthropy|fund-raising|museums|libraries|judiciary|law enforcement|legislative|public policy|political|think tanks|venture capital|investment management/i;
// Clinics and course providers as often as software for them: a quarter of the jobs must build a product.
const CARE = /health|medicine|veterinary|family services|training|education/i;
// A round without a stage proves a venture investor only for a company that makes a product.
const PRODUCT =
  /software|internet|information services|network|biotech|pharma|games|semiconductors|electronics|hardware|renewables|devices|nanotech|automation|aerospace|defense|e-learning|online media|wireless|telecom|financial services|machinery|robotics|research/i;

const PORTFOLIO = "Backed by a venture investor";

// What proves investors backed this employer, or null when nothing does.
export function backedWhy(
  { company, jobs, builders, carers }: Employer,
  row: PdlRow | null,
  backing: Backing | undefined,
): string | null {
  if (!backing || NOT_BY_NAME.test(company)) return null;
  const { batch, portfolio, stage, unstaged } = backing;
  const industry = row?.industry ?? "";
  if (NOT_BY_INDUSTRY.test(industry)) return null;
  if (CARE.test(industry) && builders <= jobs / 4) return null;
  if (carers > 0 && carers >= jobs / 4 && builders < jobs / 2) return null;
  if (batch) return `Y Combinator ${batch}`;
  // The rounds' own websites are wrong at times, so the company file must know the company by name and website too.
  if (!row) return null;
  const founded = row.founded ?? 0;
  if (stage) {
    // An early round of an old company, or long after its first money, is a namesake's or a part's.
    const early = stage.is !== "Growth";
    const most = /^(?:Pre-Seed|Seed|Series A)$/.test(stage.is) ? 15 : early ? 18 : 40;
    const late =
      (founded && stage.year - founded > most) ||
      (early && unstaged && stage.year - unstaged.first > 6);
    if (!late) return `Raised ${early ? stage.is : "growth funding"} ${stage.year}`;
  }
  if (portfolio) return PORTFOLIO;
  // A listed or a family company raises money without a stage too.
  const maker = PRODUCT.test(industry) && builders >= jobs / 10;
  return unstaged && maker && founded >= (unstaged.filed ? 2000 : 1995)
    ? `Raised private funding ${unstaged.last}`
    : null;
}

// The occupation groups of clinicians, counsellors, care aides and teachers (codes.ts packOccupation without its last
// digits: 291 is 29-1).
const CARERS = new Set([211, 251, 252, 253, 254, 259, 291, 311, 312, 319]);

// ---- What the sites say, by website.
const read = async (url: string, init?: RequestInit) => {
  const res = await fetch(url, {
    ...init,
    headers: { "User-Agent": USER_AGENT, ...init?.headers },
  });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res;
};

const cellsOf = (line: string) =>
  [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(
    ([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain ?? "",
  );

const STAGES = ["Pre-Seed", "Seed", "Series A", "Series B", "Series C", "Growth"];

// Each company's rounds as one, by website.
export function backingOf(csv: string): Map<string, Backing> {
  const [head = "", ...lines] = csv.trimEnd().split(/\r?\n/);
  const names = cellsOf(head);
  const column = (name: string) => names.indexOf(name);
  const at = {
    name: column("company_name"),
    site: column("domain"),
    day: column("announced_on"),
    stage: column("stage"),
    basis: column("basis"),
  };
  const companies = new Map<string, Backing>();
  for (const line of lines) {
    const cells = cellsOf(line);
    const site = siteOf(cells[at.site]);
    const year = Number((cells[at.day] ?? "").slice(0, 4));
    if (!site || !year) continue;
    const known = companies.get(site) ?? { name: cells[at.name] ?? "" };
    companies.set(site, known);
    const is = cells[at.stage]?.replace("Late Stage", "Growth");
    if (is) {
      const further = STAGES.indexOf(is) - STAGES.indexOf(known.stage?.is ?? "");
      if (further > 0) known.stage = { is, year };
      else if (further === 0) known.stage!.year = Math.min(known.stage!.year, year);
      continue;
    }
    const filed = cells[at.basis] === "sec_filing";
    const { unstaged = { first: year, last: year, filed } } = known;
    known.unstaged = {
      first: Math.min(unstaged.first, year),
      last: Math.max(unstaged.last, year),
      filed: unstaged.filed && filed,
    };
  }
  return companies;
}

type YcCompany = {
  name: string;
  website: string | null;
  batch: string;
  status: string;
  nonprofit?: boolean;
};

// "Winter 2024" is "W24"; Spring and Fall are X and F. A company that closed or was bought is null, and so is a charity.
export function ycBacking({ name, batch, status, nonprofit }: YcCompany): Backing | null {
  const [, season, year] = /^(Winter|Summer|Spring|Fall) (\d{4})$/.exec(batch) ?? [];
  if (!season || nonprofit || !/^(?:Active|Public)$/.test(status)) return null;
  const short = `${season === "Spring" ? "X" : season[0]}${year!.slice(2)}`;
  return { name, batch: short };
}

// Companies owned by another one.
const OWNED = `PREFIX wdt: <http://www.wikidata.org/prop/direct/>
SELECT ?site WHERE { ?company wdt:P749 ?owner ; wdt:P856 ?site }`;

async function readBacking(): Promise<Map<string, Backing>> {
  const backing = backingOf(await (await read(ROUNDS)).text());
  const owned = await read(`${WIKIDATA_ENDPOINT}?${new URLSearchParams({ query: OWNED })}`, {
    headers: { Accept: "text/tab-separated-values" },
  });
  for (const line of (await owned.text()).split("\n"))
    backing.delete(siteOf(line.replace(/[<>"]/g, "")) ?? "");
  // Y Combinator knows best which of its own were bought.
  for (const company of (await (await read(YC)).json()) as YcCompany[]) {
    const site = siteOf(company.website);
    if (!site) continue;
    const yc = ycBacking(company);
    if (yc) backing.set(site, yc);
    else backing.delete(site);
  }
  return backing;
}

// ---- The website each employer names on its hiring page; "" when it names none.
const keyOf = ({ ats, token }: { ats: string; token: string }) => `${ats}:${token}`;

const readSites = () =>
  new Map(
    (existsSync(SITES) ? readFileSync(SITES, "utf8").trimEnd().split("\n") : []).map((line) => {
      const [key, site] = line.split("\t");
      return [key!, site ?? ""] as const;
    }),
  );

// Four pages of a system side by side, each host at the fetcher's pace; a system that refuses is left alone from then on.
// So many pages in a row that can't be read: the system itself says no.
const REFUSALS = 25;

async function askSites(employers: readonly Employer[], sites: Map<string, string>) {
  const fetcher = new PoliteFetcher();
  mkdirSync(path.dirname(SITES), { recursive: true });
  const ask = async ([ats, list]: [string, Employer[]]) => {
    let refused = 0;
    const read = async ({ token, company }: Employer) => {
      const page = hiringPage({ source: ats, token } as Parameters<typeof hiringPage>[0]);
      if (!page || page.picture || refused >= REFUSALS) return;
      let site = "";
      try {
        const { url, body } = await fetcher.page(
          page.url,
          page.accept ? { accept: page.accept } : {},
        );
        const named = companyDomain([body], nameHints(company, token));
        site = statedDomain(ats, body, url) ?? named?.domain ?? "";
        refused = 0;
      } catch (error) {
        // Its page is gone, or leads to the company's own careers site and that one refuses: no website then.
        const gone = error instanceof JobReadError && error.reason === "not_found";
        if (gone) refused = 0;
        else if (++refused === REFUSALS)
          console.log(`${ats} stopped at ${token}: ${String(error)}`);
      }
      sites.set(`${ats}:${token}`, site);
      appendFileSync(SITES, `${ats}:${token}\t${site}\n`);
    };
    const queue = list.values();
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (const employer of queue) await read(employer);
      }),
    );
    console.log(`${ats}: done`);
  };
  console.log(`asking ${employers.length} hiring pages`);
  await Promise.all([...Map.groupBy(employers, ({ ats }) => ats)].map(ask));
}

// Every employer on our lists, with its open jobs in the newest job files (0 when it isn't read yet); a job posted in
// more places counts once.
async function readEmployers(): Promise<Employer[]> {
  const { boards, scan } = await jobFiles();
  const employers = new Map<string, Employer & { at: Map<string, number> }>(
    [...BOARD_SEEDS, ...WORLDWIDE_SEEDS].map(({ ats, token, company }) => [
      `${ats}:${token}`,
      {
        ats,
        token,
        company,
        jobs: 0,
        builders: 0,
        carers: 0,
        countries: [],
        at: new Map<string, number>(),
      },
    ]),
  );
  const builders = new Set(
    (["engineering", "data", "design", "product"] as const).map(
      (one) => ROLE_FAMILIES.indexOf(one) + 1,
    ),
  );
  const repeats = new Set<number>();
  for (let i = 0; i < scan.n; i++) {
    const board = boards.get(scan.board[i]!);
    const employer = board && employers.get(`${board.source}:${board.token}`);
    const repeat = scan.rep?.[i] ?? 0;
    if (!employer || repeats.has(repeat)) continue;
    if (repeat) repeats.add(repeat);
    employer.jobs += 1;
    if (CARERS.has(Math.floor(scan.occ[i]! / 100_000))) employer.carers += 1;
    // packs.ts hotFacts: the role family is bits 14 to 18.
    if (builders.has((scan.facts[i]! >> 14) & 31)) employer.builders += 1;
    const country = /^[A-Z]{2}\b/.exec(scan.dicts.places[scan.places[i]!] ?? "")?.[0];
    if (country) employer.at.set(country, (employer.at.get(country) ?? 0) + 1);
  }
  return [...employers.values()].map(({ at, ...employer }) => ({
    ...employer,
    countries: [...at].sort((a, b) => b[1] - a[1]).map(([country]) => country),
  }));
}

// Bought by another company, or not a company investors backed: found by hand in the new marks and in the employers' own
// job ads ("a Siemens company"), 2026-12-22. The sources above don't know.
const LEFT_OUT = new Set(
  `
    ashby:deliveroo ashby:farfetch ashby:listenlabs ashby:supercell greenhouse:deliveroo greenhouse:dotmatics
    greenhouse:eater greenhouse:eventbriteinc greenhouse:generalatlantic greenhouse:gocardless
    greenhouse:graphcore greenhouse:intercom greenhouse:nextinsurance66 greenhouse:nozominetworks
    greenhouse:oddball greenhouse:recidiviz greenhouse:recordedfuture greenhouse:reltio
    greenhouse:singularitysix greenhouse:taskrabbit greenhouse:truebill greenhouse:tubitv greenhouse:valimail
    jazzhr:carbonengineering jazzhr:tecton levereu:silverfin lever:thimble lever:tonkean lever:waveapps
    personio:contorion teamtailor:busuu workable:privy-2 workable:senseye workable:wonderbly
  `
    .trim()
    .split(/\s+/),
);

// Systems of big companies with no page that names the website: a small company of the name is another one.
const BIG = new Set(["workday", "successfactors"]);

const optionOf = (name: string) => {
  const at = process.argv.indexOf(name);
  return at < 0 ? undefined : process.argv[at + 1];
};

async function main() {
  const file = optionOf("--companies");
  if (!file) throw new Error("--companies FILE is missing");
  const out = new URL("startup-evidence.tsv", seedFile("startups"));
  // Those in the file already stay candidates, so the list of portfolio names is needed only for new ones.
  const portfolios = optionOf("--portfolios");
  const inPortfolio = new Set(
    [
      ...(portfolios ? readFileSync(portfolios, "utf8").split("\n") : []),
      ...readFileSync(out, "utf8")
        .split("\n")
        .filter((line) => line.endsWith(`\t${PORTFOLIO}`)),
    ].map((line) => line.split("\t").slice(0, 2).join(":")),
  );
  const employers = await readEmployers();
  const backing = await readBacking();
  const names = new Set(
    [...backing].flatMap(([site, { name }]) => [nameKey(name), compact(site.split(".")[0]!)]),
  );
  const sites = readSites();
  const maybe = employers.filter(
    (one) =>
      !LEFT_OUT.has(keyOf(one)) &&
      (names.has(nameKey(one.company)) ||
        names.has(compact(one.token)) ||
        backing.has(sites.get(keyOf(one)) ?? "") ||
        inPortfolio.has(keyOf(one))),
  );
  if (process.argv.includes("--ask"))
    await askSites(
      maybe
        .filter((one) => !sites.has(keyOf(one)) && !NOT_BY_NAME.test(one.company))
        .sort((a, b) => b.jobs - a.jobs),
      sites,
    );
  const rows = await readPdl(
    file,
    maybe.map(({ token, company }) => ({ slug: token, name: company })),
  );
  const lines: string[] = [];
  const jobs: Record<string, number> = {};
  for (const employer of maybe) {
    const named = rows.get(nameKey(employer.company)) ?? [];
    const known = companyOf(employer, named);
    const asked = sites.get(keyOf(employer));
    if (!asked && BIG.has(employer.ats) && peopleOf(known?.size ?? null) < 1_000) continue;
    const site = asked || siteOf(known?.website);
    if (!site) continue;
    const row = named.find(({ website }) => siteOf(website) === site) ?? null;
    const portfolio = inPortfolio.has(keyOf(employer)) && row !== null && row === known;
    const proof = backing.get(site) ?? (portfolio ? { name: employer.company } : undefined);
    const why = backedWhy(employer, row, proof && { ...proof, portfolio });
    if (!why) continue;
    jobs[employer.ats] = (jobs[employer.ats] ?? 0) + employer.jobs;
    lines.push([employer.ats, employer.token, why].join("\t"));
  }
  console.table(jobs);
  console.log(`${lines.length} backed of ${employers.length} employers, ${maybe.length} by name`);
  if (!process.argv.includes("--write")) return;
  writeFileSync(out, `${["ats\ttoken\twhy", ...lines.sort()].join("\n")}\n`);
}

if (import.meta.main) await main();
