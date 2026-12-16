// Bytes per job of `listings` (heap, TOAST, each index) on synthetic jobs shaped like production's (column sizes
// pg_column_size measured on 151,182 jobs, 2026-12-16), with the migrations before AFTER and with all of them, freshly
// built and after rounds of jobs closing and opening; and bytes per row of `titles`. Local PGlite only, never a real
// database. Run: bun scripts/listings-size.ts [jobs]
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { LOCAL_ONLY_DDL } from "@/db/local-schema";
import { readMigrations } from "@/db/migration-files";
import { PGLITE_EXTENSIONS } from "@/db/pglite-extensions";
import cities from "@/lib/geo/cities.json";
import { hash53, listingId } from "@/lib/job-feed/codes";
import { searchText } from "@/lib/job-feed/normalize";
import occupations from "@/lib/job-feed/occupations/data.json";
import { packPost } from "@/lib/job-feed/post-bytes";
import { SKILL_LABELS } from "@/lib/job-feed/skills";

const AFTER = "20261216120000";
const JOBS = Number(process.argv[2] ?? 20_000);
const BOARDS = 300;
// Production's turnover is about 4% of jobs a day, with autovacuum in between (2026-12-16): 25 such days.
const CHURN_ROUNDS = 25;
const CHURN_SHARE = 25; // 1 in 25 jobs closes and as many open each round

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

async function report(client: PGlite, label: string, table: string): Promise<number> {
  const { rows: count } = await client.query<{ n: number }>(
    `select count(*)::int as n from ${table}`,
  );
  const n = count[0]!.n;
  const { rows } = await client.query<{ name: string; bytes: number }>(
    `select 'heap' as name, pg_relation_size($1::regclass)::int as bytes
     union all select 'toast', (pg_total_relation_size($1::regclass) - pg_relation_size($1::regclass) - pg_indexes_size($1::regclass))::int
     union all select c.relname, pg_relation_size(i.indexrelid)::int
       from pg_index i join pg_class c on c.oid = i.indexrelid where i.indrelid = $1::regclass`,
    [table],
  );
  const total = rows.reduce((sum, row) => sum + row.bytes, 0);
  const mb = ((total / n) * 5e5) / 2 ** 20;
  console.log(
    `\n${label}: ${n} rows, ${(total / n).toFixed(0)} B/row; 500,000 rows: ${mb.toFixed(0)} MB`,
  );
  for (const row of rows)
    console.log(`  ${row.name.padEnd(22)} ${(row.bytes / n).toFixed(1).padStart(7)} B/row`);
  return total / n;
}

async function insert(client: PGlite, table: string, rows: readonly object[]) {
  for (let i = 0; i < rows.length; i += 1_000)
    await client.query(
      `insert into ${table} select * from json_populate_recordset(null::${table}, $1) on conflict do nothing`,
      [JSON.stringify(rows.slice(i, i + 1_000))],
    );
}

async function run(all: boolean) {
  state = 0x9e3779b9;
  const client = new PGlite({ extensions: PGLITE_EXTENSIONS });
  await client.exec(LOCAL_ONLY_DDL);
  for (const migration of readMigrations().filter((m) => all || m.version < AFTER))
    await client.exec(migration.sql);
  const boards = Array.from({ length: BOARDS }, () => zipf(companyPool));
  await client.query(
    `insert into public.job_boards (source, token, id, company)
     select 'greenhouse', 'b' || n, n, ($1::text[])[n] from generate_series(1, ${BOARDS}) n`,
    [boards],
  );
  const titles = new Map<number, string>();
  await insert(client, "public.listings", makeJobs(JOBS, boards, titles, all));
  // Freshly built indexes, as after a reindex or vacuum full.
  for (const statement of ["reindex table public.listings", "vacuum analyze public.listings"])
    await client.exec(statement);
  const name = all ? "after" : "before";
  if (!all) {
    const { rows } = await client.query(
      `select count(*) filter (where (flags & 18) = 0)::int as openings, avg(pg_column_size(l.*))::int as row,
         avg(pg_column_size(post))::int as post, avg(pg_column_size(search))::int as search,
         avg(pg_column_size(ext))::int as ext, avg(pg_column_size(location))::int as location,
         avg(pg_column_size(skills))::int as skills, avg(pg_column_size(facts))::int as facts
       from public.listings l`,
    );
    console.log(
      "Shape (production: row 413, post 106, search 90, ext 49, location 28, skills 22, facts 15):",
      rows[0],
    );
  }
  await report(client, `${name}, fresh`, "public.listings");
  // Each round 4% of the jobs close, a plain vacuum runs (as autovacuum would between reads), and as many open,
  // so new jobs reuse the space closed ones left, as they do in production.
  for (let round = 0; round < CHURN_ROUNDS; round++) {
    await client.exec(
      `delete from public.listings where id in (select id from public.listings order by md5(id::text || ext || ${round}) limit (select count(*) / ${CHURN_SHARE} from public.listings))`,
    );
    await client.exec("vacuum analyze public.listings");
    await insert(client, "public.listings", makeJobs(JOBS / CHURN_SHARE, boards, titles, all));
  }
  await client.exec("vacuum analyze public.listings");
  const churned = await report(
    client,
    `${name}, after ${CHURN_ROUNDS} days of 4% closing and opening`,
    "public.listings",
  );
  if (all) {
    await insert(
      client,
      "public.titles",
      [...titles].map(([id, text]) => ({
        id,
        text,
        code: `\\x${hex(128)}`,
        occ: int(1e6),
        sim: int(100),
        seen: 20_000,
      })),
    );
    await client.exec("vacuum analyze public.titles");
    const titleBytes = await report(client, "titles", "public.titles");
    const perJob = titles.size / JOBS;
    // What a job costs in all: its row with indexes, plus its share of titles (production had 0.33-0.66 titles a job).
    console.log(
      `\nper job after churn, with ${perJob.toFixed(2)} titles a job: ${(churned + titleBytes * perJob).toFixed(0)} B; ` +
        `at 0.66 titles a job: ${(churned + titleBytes * 0.66).toFixed(0)} B; ` +
        `jobs in 150 MiB: ${Math.floor((150 * 1024 * 1024) / (churned + titleBytes * perJob)).toLocaleString("en-US")}`,
    );
    const { rows } = await client.query(
      "select avg(pg_column_size(t.*))::int as row, avg(pg_column_size(text))::int as text, avg(pg_column_size(code))::int as code from public.titles t",
    );
    console.log("  columns:", rows[0]);
  }
  await client.close();
}

await run(false);
await run(true);
