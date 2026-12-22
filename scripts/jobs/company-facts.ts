// Company details and founders for the company pages (docs/job-files.md "Company details"): reads the companies of the
// newest job files, looks at the ones seen longest ago on their own websites and in Wikidata, and writes the results
// beside the job files. Only this script fetches anything; a page visit never does.
//   bun scripts/jobs/company-facts.ts --limit 1500 --minutes 60   R2 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)
//   bun scripts/jobs/company-facts.ts --dir out --limit 40        that folder (removals read from it too); the jobs come
//                                                            from JOB_FILES_DIR, e.g. .jobs-data
//   --without-logo   only the companies that have no logo yet
//   --first-pass companies.json.gz   first fills every company from open data: that file (bulk.ts) and Wikidata
// Stop it any time: the state is saved every 5,000 companies and the next run goes on from there.
import type { FactsRecord } from "@/features/companies/lib/facts/types";

const arg = (name: string) => {
  const at = process.argv.indexOf(name);
  return at >= 0 ? process.argv[at + 1] : undefined;
};
const number = (name: string, fallback: number) => {
  const value = Number(arg(name) ?? fallback);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} needs a number above 0`);
  return value;
};

process.env.JOBS_FROM_FILES = "1";
// One key pair in the workflow: the writer's also reads.
process.env.R2_READ_ACCESS_KEY_ID ||= process.env.R2_ACCESS_KEY_ID ?? "";
process.env.R2_READ_SECRET_ACCESS_KEY ||= process.env.R2_SECRET_ACCESS_KEY ?? "";

const { companyIndexFor } = await import("@/features/board/lib/companies");
const { boardData } = await import("@/features/board/lib/data");
const { preparedFor } = await import("@/features/board/lib/search");
const { firstPass, readPdl } = await import("@/features/companies/lib/facts/bulk");
const { foundersPass } = await import("@/features/companies/lib/facts/bulk-founders");
const { PoliteFetcher } = await import("@/features/companies/lib/facts/fetch");
const { sameName } = await import("@/features/companies/lib/facts/names");
const { refreshCompanies } = await import("@/features/companies/lib/facts/refresh");
const { localStore, parseRemovals, publishFacts, r2Store, readState, REMOVALS_KEY } =
  await import("@/features/companies/lib/facts/store");
const { wikidataAsk } = await import("@/features/companies/lib/facts/wikidata");
const { COUNTRY_CODES } = await import("@/features/eligibility/lib/places");
const { FEED_SOURCES, REGISTER_SOURCES } = await import("@/features/jobs/lib/types");
const { unbrotli } = await import("@/features/jobs/lib/files/format");
const { bucketName } = await import("@/features/jobs/lib/files/layout");
const { r2Sink } = await import("@/features/jobs/lib/files/sink");
const { fileJobsByIds, filePosts, jobRun } = await import("@/features/jobs/lib/files/read");
const { R2Client, r2ConfigFromEnv } = await import("@/lib/r2/client");

// Jobs from shared job boards link to the board, whose pages are not ours to read for this.
const SHARED_BOARDS = new Set<string>([...FEED_SOURCES, ...REGISTER_SOURCES]);
// Room both buckets must have before a run writes.
const PLANNED_BYTES = 20 * 1024 ** 2;
const PLANNED_FILES = 5_000;

async function main() {
  const started = Date.now();
  const limit = number("--limit", 1_500);
  const minutes = number("--minutes", 60);
  const dir = arg("--dir");
  let store;
  if (dir) store = localStore(dir);
  else {
    const config = r2ConfigFromEnv("write");
    if (!config)
      throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY, or use --dir");
    const client = new R2Client(config, { usageBucket: bucketName("private") });
    await r2Sink(client).begin(PLANNED_BYTES, PLANNED_FILES);
    store = r2Store(client);
  }
  const removals = parseRemovals(await store.get("private", REMOVALS_KEY));
  const state = await readState(store);
  // With JOBS_FROM_FILES set above, the board reads only the files, never a database.
  const ix = companyIndexFor(preparedFor(await boardData(null as never), started), started);
  const { scan } = ix.prep.data;
  const { boards } = await jobRun();
  const at = new Map<string, number>();
  // The country of most of a company's jobs.
  const countryAt = (g: number) => {
    const jobs = new Map<number, number>();
    for (const row of ix.rows.subarray(ix.rowsAt[g]!, ix.rowsAt[g + 1]!)) {
      const code = ix.prep.country[row]!;
      if (code >= 0) jobs.set(code, (jobs.get(code) ?? 0) + 1);
    }
    const [most] = [...jobs].sort((a, b) => b[1] - a[1]);
    return most && COUNTRY_CODES[most[0]];
  };
  const companies = Array.from(ix.byJobs, (g) => {
    const slug = ix.prep.slugs[g]!;
    at.set(slug, g);
    const rows = ix.rows.subarray(ix.rowsAt[g]!, ix.rowsAt[g + 1]!);
    const startup = rows.some((row) => ix.prep.startup[row] === 1);
    return { slug, name: ix.names[g]!, jobs: ix.jobs[g]!, country: countryAt(g), startup };
  });
  const fetcher = new PoliteFetcher();
  const having = (test: (record: FactsRecord) => unknown) =>
    [...state.values()].filter(test).length;
  const counts = () =>
    `website ${having((r) => r.about.website)}, description ${having((r) => r.about.summary)}, ` +
    `founded ${having((r) => r.about.founded)}, HQ ${having((r) => r.about.hq)}, ` +
    `industry ${having((r) => r.about.industry)}, size ${having((r) => r.about.size)}, ` +
    `logo ${having((r) => r.logo)}, founders ${having((r) => r.founders.length)}`;
  const ask = wikidataAsk(fetcher);
  const file = arg("--first-pass");
  if (file) {
    console.log(`first pass, before: ${counts()}`);
    const pdl = await readPdl(file, companies);
    console.log(`first pass: file read in ${Math.round((Date.now() - started) / 1000)}s`);
    await firstPass({ companies, state, ask, pdl, now: started, log: console.log });
    console.log(`first pass, after: ${counts()}`);
  }
  // Nothing once every website was read again: startups first, then the most open jobs, at most half the run.
  const people = await foundersPass({
    companies: [...companies].sort((a, b) => Number(b.startup) - Number(a.startup)),
    state,
    removals,
    fetcher,
    deadline: started + minutes * 30_000,
    log: console.log,
  });
  console.log(
    `founders: ${people.found} of ${people.read} websites name them, ${people.left} left`,
  );
  const result = await refreshCompanies({
    companies,
    state,
    removals,
    store,
    fetcher,
    ask,
    limit,
    withoutLogo: process.argv.includes("--without-logo"),
    deadline: started + minutes * 60_000,
    log: console.log,
    async postingOf({ slug, name }) {
      const g = at.get(slug)!;
      // The company's newest jobs on its own hiring page first.
      const rows = Array.from(ix.rows.subarray(ix.rowsAt[g]!, ix.rowsAt[g + 1]!));
      const own = rows.filter(
        (row) => !SHARED_BOARDS.has(ix.prep.data.boardSource(scan.board[row]!) ?? ""),
      );
      const ids = [...own.slice(0, 3), ...rows.slice(0, 3)].map((row) => scan.id[row]!);
      const jobs = await fileJobsByIds(ids);
      const posts = await filePosts(ids);
      const board = own.length > 0 ? boards.get(scan.board[own[0]!]!) : undefined;
      const first = own.length > 0 ? jobs.find((job) => job.id === scan.id[own[0]!]!) : undefined;
      const ad = jobs
        .map((job) => /^https:\/\/arbetsformedlingen\.se\/.*?\/(\d+)\/?$/.exec(job.url ?? "")?.[1])
        .find(Boolean);
      return {
        page: first?.url || null,
        texts: [...posts.values()].map((bytes) => unbrotli(bytes).toString("utf8")),
        token: first ? (boards.get(scan.board[own[0]!]!)?.token ?? "") : "",
        ...(board && sameName(board.company, name) ? { hiring: board } : {}),
        ...(own.length === 0 && ad ? { ad: { source: "jobtech", token: ad } } : {}),
      };
    },
  });
  const bytes = await publishFacts(store, state);
  console.log(
    `company facts: ${result.done} read (${fetcher.requests} requests), ${state.size} of ${companies.length} companies known; ` +
      `${counts()} (with a profile ${having((r) => r.founders.some((f) => f.profile))}); ` +
      `${Math.round(bytes / 1024)} KB published in ${Math.round((Date.now() - started) / 1000)}s.`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    const detail = (error as { detail?: string | null }).detail;
    console.error(
      `company facts: ${error instanceof Error ? error.message : String(error)}${detail ? ` (${detail})` : ""}`,
    );
    process.exit(1);
  });
