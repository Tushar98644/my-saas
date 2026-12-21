// Bytes per job of the packed job store (src/features/jobs/lib/feed/packs.ts: job_packs, job_words, job_posts) and the time
// of a match scan, on local PGlite only, never a real database:
//   bun scripts/matching/packs-size.ts [jobs] [jobs a board]   synthetic jobs shaped like production's
//   bun scripts/matching/packs-size.ts real [boards]            real jobs: that many seed boards read live through the ingest
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { LOCAL_ONLY_DDL } from "@/db/local-schema";
import { readMigrations } from "@/db/migration-files";
import { PGLITE_EXTENSIONS } from "@/db/pglite-extensions";
import cities from "@/features/jobs/lib/geo/cities.json";
import { hash53, listingId } from "@/features/jobs/lib/feed/codes";
import { searchText } from "@/features/jobs/lib/feed/normalize";
import occupations from "@/features/jobs/lib/feed/occupations/data.json";
import { packPost } from "@/features/jobs/lib/feed/post-bytes";
import { SKILL_LABELS } from "@/features/jobs/lib/feed/skills";

const REAL = process.argv[2] === "real";
const JOBS = Number(process.argv[REAL ? 3 : 2] ?? 20_000);
const BOARDS = Math.max(1, Math.round(JOBS / Number(process.argv[3] ?? 40)));

// A fixed seed, so both schemas get the same rows.
let state = 1;
const random = () => {
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return (state >>> 0) / 2 ** 32;
};
const int = (n: number) => Math.floor(random() * n);
// Zipf-like: the first items come up far more often, as real titles, places and skills do.
const zipf = <T>(list: readonly T[]) => list[Math.floor(list.length * random() ** 3)]!;
const letters = (n: number, set = "abcdefghijklmnopqrstuvwxyz") =>
  Array.from({ length: n }, () => set[int(set.length)]).join("");
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

state = 0x2545f491;
const roleNames = [
  ...new Set(occupations.aliases.flatMap((line) => line.split("|")).filter(Boolean)),
].sort(() => random() - 0.5);
const LEVELS = ["", "", "", "Senior ", "Junior ", "Lead ", "Staff ", "Principal ", "Head of "];
const TEAMS = [
  "",
  "",
  "",
  "",
  ", Platform",
  ", Payments",
  " (Remote)",
  " - EMEA",
  ", Growth",
  " II",
];
const titlePool = Array.from(
  { length: 9_000 },
  () =>
    `${zipf(LEVELS)}${roleNames[int(roleNames.length)]!.split(" ").map(capital).join(" ")}${zipf(TEAMS)}`,
);
const countries = new Intl.DisplayNames(["en"], { type: "region" });
const cityRows = cities.rows.split("\n").map((line) => line.split("|"));
const onePlace = () => {
  const city = zipf(cityRows);
  return `${city[2]}, ${countries.of(city[3]!) ?? city[3]}`;
};
const place = () => {
  const roll = random();
  if (roll < 0.1) return "Remote";
  if (roll < 0.18) return `Remote - ${countries.of(zipf(cityRows)[3]!) ?? "Europe"}`;
  return random() < 0.4 ? `${onePlace()}; ${onePlace()}` : onePlace();
};
const companyPool = Array.from({ length: 4_000 }, () =>
  [
    capital(letters(4 + int(6))),
    zipf(["", "", "Labs", "Inc", "GmbH", "Technologies", "Health", "AI"]),
  ]
    .filter(Boolean)
    .join(" "),
);
const skillPool = [...SKILL_LABELS];
const skillIndexes = skillPool.map((_, i) => i).sort(() => random() - 0.5);
// Real English for the feeds' posts, so both compressions see text like a post's.
const english = readdirSync("docs")
  .filter((file) => file.endsWith(".md"))
  .map((file) => readFileSync(`docs/${file}`, "utf8"))
  .join(" ")
  .replace(/[`#*|>_[\]()-]+/g, " ")
  .replace(/\s+/g, " ");
const prose = (chars: number) => {
  const start = int(english.length - chars);
  return english.slice(start, start + chars);
};
const hex = (n: number) => letters(n, "0123456789abcdef");
const ext = () => {
  const roll = random();
  if (roll < 0.2) return String(4_000_000_000 + int(2_000_000_000));
  if (roll < 0.45) return `${hex(8)}-${hex(4)}-${hex(4)}-${hex(4)}-${hex(12)}`;
  if (roll < 0.9)
    return `/job/${capital(letters(6 + int(10)))}/${capital(letters(30 + int(40)))}_R${String(int(1e6)).padStart(6, "0")}`;
  return `${letters(8 + int(30), "abcdefghijklmnopqrstuvwxyz-")}-${int(1e6)}`;
};

type Job = Record<string, unknown> & { id: number };

function makeJobs(
  count: number,
  boards: readonly string[],
  titles: Map<number, string>,
  br: boolean,
): Job[] {
  const jobs: Job[] = [];
  const now = Math.floor(Date.now() / 60_000);
  while (jobs.length < count) {
    const board = 1 + Math.floor(BOARDS * random() ** 2);
    const titleText = zipf(titlePool);
    const title = hash53(titleText);
    titles.set(title, titleText);
    const company = random() < 0.25 ? zipf(companyPool) : "";
    const skills =
      random() < 0.5
        ? []
        : [...new Set(Array.from({ length: 1 + int(9) }, () => zipf(skillIndexes)))];
    const grp = int(2 ** 31);
    // One opening and, for some, the same job copied to other places (32 on the opening, 16 on each copy).
    const copies = random() < 0.22 ? 1 + int(5) : 0;
    const places = Array.from({ length: copies + 1 }, place);
    const evergreen = random() < 0.03 ? 2 : 0;
    const remote = places[0]!.startsWith("Remote") ? 1 : 0;
    const post = random() < 0.027 ? prose(4_500 + int(1_500)) : "";
    for (let i = 0; i <= copies && jobs.length < count; i++) {
      const own = [
        titleText,
        company || boards[board - 1]!,
        places[i]!,
        ...skills.map((s) => skillPool[s]!),
      ];
      const jobExt = ext();
      jobs.push({
        id: listingId(board, jobExt),
        title,
        dedupe: int(2 ** 31) * 2 ** 20,
        posted: now - int(60 * 24 * 30),
        seen: now - int(60 * 24),
        valid: random() < 0.1 ? now + int(60 * 24 * 60) : 0,
        grp,
        hash: int(2 ** 31),
        occ: int(1_000) * 64,
        board,
        level: int(6),
        family: int(12),
        min_years: int(8),
        flags: remote | evergreen | (i > 0 ? 16 : copies > 0 ? 36 : 4),
        missed: 0,
        ext: jobExt,
        title_text: random() < 0.03 ? `${titleText} (m/w/d)` : "",
        location: places[i],
        places: zipf(["US", "GB", "DE", "IN", "CA", "FR", "", "US,CA"]),
        oplaces: i === 0 && copies > 0 ? "US,GB" : "",
        company,
        url: random() < 0.05 ? `https://jobs.example.com/${letters(30)}/${int(1e9)}` : "",
        facts: random() < 0.7 ? letters(18, "abcdefghijklmnopqrstuvwxyz0123456789") : "",
        skills: skills.map((s) => s + 1),
        ...(br
          ? { post: "", post_br: `\\x${packPost(i === 0 ? post : "").toString("hex")}` }
          : { post: i === 0 ? post : "" }),
        city: int(1e7),
        // With every migration, copies and general applications keep no words, as the rebuild writes them.
        search:
          br && (i > 0 || evergreen !== 0)
            ? ""
            : searchText(i === 0 && copies > 0 ? [...own, ...places.slice(1)] : own),
      });
    }
  }
  return jobs;
}
import { drizzle } from "drizzle-orm/pglite";
import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import { runJobsIngest } from "@/features/jobs/lib/feed/ingest";
import {
  poolOpenings,
  readStoredCounts,
  rebuildMatchIndex,
} from "@/features/jobs/lib/feed/match-index";
import { searchPublicJobs } from "@/features/jobs/lib/feed/public-search";
import { DEFAULT_FILTERS } from "@/features/jobs/lib/feed/types";
import { BOARD_SEEDS } from "@/features/jobs/lib/feed/seeds";
import { refreshSkillWeights } from "@/features/jobs/lib/feed/store";

// PACKS_LOAD=<file> reuses a store PACKS_DUMP=<file> saved, to time the scan again without building it.
const LOAD = process.env.PACKS_LOAD;
const client = LOAD
  ? new PGlite({ extensions: PGLITE_EXTENSIONS, loadDataDir: new Blob([readFileSync(LOAD)]) })
  : new PGlite({ extensions: PGLITE_EXTENSIONS });
if (!LOAD) await client.exec(LOCAL_ONLY_DDL);
// Synthetic jobs go into listings as production's were, then the migration that made the packs moves them over.
const migrations = readMigrations();
const cut = migrations.findIndex((migration) => migration.name === "job_packs");
if (!LOAD)
  for (const migration of migrations.slice(0, REAL ? migrations.length : cut))
    await client.exec(migration.sql);
const db = drizzle(client, { schema }) as unknown as Db;
const now = Date.now();

if (LOAD) {
  // Built already.
} else if (REAL) {
  // An even spread of the seed list, startups and others as it holds them; no feeds, no visa registers.
  const step = Math.max(1, Math.floor(BOARD_SEEDS.length / JOBS));
  const seeds = BOARD_SEEDS.filter((seed, i) => i % step === 0 && seed.ats !== "workday").slice(
    0,
    JOBS,
  );
  await runJobsIngest(
    { now, deadline: now + 6 * 60_000 },
    { db, seeds, workers: 8, feeds: false, visa: false, rebuild: false },
  );
} else {
  const boards = Array.from({ length: BOARDS }, () => zipf(companyPool));
  await client.query(
    `insert into public.job_boards (source, token, id, company)
     select 'greenhouse', 'b' || n, n, ($1::text[])[n] from generate_series(1, ${BOARDS}) n`,
    [boards],
  );
  const titleMap = new Map<number, string>();
  state = 0x9e3779b9;
  const jobs = makeJobs(JOBS, boards, titleMap, true);
  for (let i = 0; i < jobs.length; i += 1_000)
    await client.query(
      `insert into public.listings select * from json_populate_recordset(null::public.listings, $1) on conflict do nothing`,
      [JSON.stringify(jobs.slice(i, i + 1_000))],
    );
  const titleRows = [...titleMap].map(([id, text]) => ({
    id,
    text,
    code: `\\x${hex(128)}`,
    occ: 0,
    sim: 0,
    seen: 20_000,
  }));
  for (let i = 0; i < titleRows.length; i += 1_000)
    await client.query(
      `insert into public.titles select * from json_populate_recordset(null::public.titles, $1) on conflict do nothing`,
      [JSON.stringify(titleRows.slice(i, i + 1_000))],
    );
  const started = performance.now();
  for (const migration of migrations.slice(cut)) await client.exec(migration.sql);
  console.log(`migration to packs: ${((performance.now() - started) / 1000).toFixed(1)} s`);
}
if (!LOAD) await build();
async function build() {
  await refreshSkillWeights(db, now);
  // A full build writes every board again as the app does (Brotli cold), as the packs settle after their first day.
  await rebuildMatchIndex(db, now, { full: true });
  // Titles as production keeps them once packed: a job's title goes 3 days after it came (title-vectors.ts).
  await client.exec(`delete from public.titles t where not exists
  (select 1 from public.job_packs p where p.uncoded > 0 and t.id = any(p.title_ids))`);
  await client.exec("vacuum full");
  await client.exec("analyze");
  if (process.env.PACKS_DUMP)
    writeFileSync(
      process.env.PACKS_DUMP,
      Buffer.from(await (await client.dumpDataDir("none")).arrayBuffer()),
    );
}

const { rows: count } = await client.query<{
  n: number;
  boards: number;
  openings: number;
  parts: number;
}>(
  `select count(*)::int n, count(distinct board)::int boards, count(*) filter (where (flags & 18) = 0)::int openings,
     (select count(*) from public.job_packs)::int parts from public.packed_jobs`,
);
const n = count[0]!.n;
console.log(
  `${n} jobs on ${count[0]!.boards} boards (${(n / count[0]!.boards).toFixed(0)} a board), ${count[0]!.openings} openings; ${count[0]!.parts} parts`,
);
const { rows } = await client.query<{ name: string; bytes: number }>(
  `select relname as name, pg_total_relation_size(c.oid)::int as bytes from pg_class c
   where relnamespace = 'public'::regnamespace and relkind = 'r'
     and relname in ('titles', 'job_history_packs', 'job_packs', 'job_words', 'job_posts') order by 1`,
);
const per = new Map(rows.map((row) => [row.name, row.bytes / n]));
for (const [name, bytes] of per)
  console.log(`  ${name.padEnd(12)} ${bytes.toFixed(1).padStart(7)} B/job`);
const packed =
  (per.get("job_packs") ?? 0) + (per.get("job_words") ?? 0) + (per.get("job_posts") ?? 0);
console.log(`packs + words + posts ${packed.toFixed(0)} B/job`);
for (const jobs of [150_000, 300_000, 500_000])
  console.log(
    `  ${jobs.toLocaleString("en-US")} jobs: ${((packed * jobs) / 2 ** 20).toFixed(0)} MB`,
  );
const { rows: names } = await client.query<{ name: string }>(
  `select column_name as name from information_schema.columns
   where table_schema = 'public' and table_name = 'job_packs' order by ordinal_position`,
);
const { rows: cols } = await client.query(
  `select avg(n)::int as jobs, avg(pg_column_size(p.*))::int as row,
     ${names.map(({ name }) => `avg(pg_column_size(${name}))::int as ${name}`).join(", ")}
   from public.job_packs p`,
);
console.log("  a part on average:", cols[0]);
// The match scan (a Matches page) and a public search, warm, best of three.
const counts = await readStoredCounts(db);
const matchQuery = {
  skills: ["Python", "SQL", "AWS", "React", "Kubernetes"],
  families: ["engineering" as const],
  seniority: "senior" as const,
  filters: DEFAULT_FILTERS,
  weights: new Map<string, number>(),
  places: null,
  limit: 30,
};
const best = async (name: string, run: () => Promise<unknown>) => {
  const times: number[] = [];
  for (let i = 0; i < 4; i++) {
    const started = performance.now();
    await run();
    times.push(performance.now() - started);
  }
  console.log(`  ${name}: ${Math.min(...times.slice(1)).toFixed(0)} ms`);
};
await best("match scan", () => poolOpenings(db, matchQuery, counts, now));
await best("public search", () =>
  searchPublicJobs(db, { q: "engineer", remote: false }, { limit: 20, offset: 0 }),
);
// The same match scan on a table with one row per job, as listings was: what the packs must not be slower than.
if (process.env.PACKS_PROFILE) {
  let scan: { text: string; params: unknown[] } | null = null;
  const query = client.query.bind(client);
  client.query = ((text: string, params?: unknown[], options?: unknown) => {
    if (text.includes("as id, unnest(p.posted")) scan = { text, params: params ?? [] };
    return query(text, params, options as never);
  }) as typeof client.query;
  await poolOpenings(db, matchQuery, counts, now);
  client.query = query as typeof client.query;
  await client.exec("create table lst as select * from public.packed_jobs; analyze lst");
  const { text, params } = scan!;
  const rows = text.replace(
    /\(select board, id, posted, occ, facts[\s\S]*?from public\.job_packs p\) u\)/,
    "(select * from lst)",
  );
  await best("same scan on one row a job", () => client.query(rows, params));
  await best("packed scan alone", () => client.query(text, params));
}
await client.close();
process.exit(0);
