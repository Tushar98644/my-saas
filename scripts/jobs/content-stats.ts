// Read-only counts from the job listings for data-driven social posts: totals only, never a job's own text.
// DATABASE_URL, or JOB_DB_DIR: the Daily workflow's job database restored from R2 (content-stats.yml does that when
// JOB_DB_IN_CI is 1, as the job tables then leave Supabase; docs/job-files.md).
import { sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { closeJobDb, jobDbConfigured, openJobDb } from "@/db/job-db";
import { bucketName } from "@/features/jobs/lib/files/layout";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";

const FAMILIES = [
  "other",
  "engineering",
  "data",
  "design",
  "product",
  "marketing",
  "sales",
  "support",
  "operations",
  "people",
  "finance",
  "legal",
];
const FRESH_DAYS = 90;
const STATS = ["entry-years", "db-sizes", "r2-sizes"] as const;

const stat = (process.env.STAT ?? process.argv[2] ?? "").trim();

// Where R2's bytes go: each bucket's files by their first two folders, sizes and counts only (lists, reads nothing).
async function r2Sizes() {
  const config = r2ConfigFromEnv("write");
  if (!config) throw new Error("Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY.");
  const client = new R2Client(config);
  const out: Record<string, unknown> = { stat };
  for (const kind of ["public", "private"] as const) {
    const objects = await client.list(bucketName(kind));
    const groups = new Map<string, { files: number; bytes: number }>();
    for (const { key, size } of objects) {
      const parts = key.split("/");
      const group =
        parts.length > 2 ? `${parts[0]}/${parts[1]}/` : parts.length > 1 ? `${parts[0]}/` : key;
      const at = groups.get(group) ?? { files: 0, bytes: 0 };
      at.files += 1;
      at.bytes += size;
      groups.set(group, at);
    }
    // Writes a day, from the write notes' names (r2/budget.ts: usage/<day>/<writer>-<n>_<writes>).
    if (kind === "private") {
      const writes: Record<string, number> = {};
      for (const { key } of objects) {
        const found = /^usage\/(\d{4}-\d\d-\d\d)\/.+_(\d+)$/.exec(key);
        if (found) writes[found[1]!] = (writes[found[1]!] ?? 0) + Number(found[2]);
        // And by the run that wrote them (the writer is <GITHUB_RUN_ID>.<id>).
        const run = /^usage\/[^/]+\/([^.]+)\./.exec(key)?.[1];
        if (found && run) writes[`run ${run}`] = (writes[`run ${run}`] ?? 0) + Number(found[2]);
      }
      out.writes = writes;
    }
    out[kind] = {
      files: objects.length,
      bytes: objects.reduce((sum, item) => sum + item.size, 0),
      groups: [...groups].sort((a, b) => b[1].bytes - a[1].bytes).slice(0, 40),
    };
  }
  return out;
}

if (stat === "r2-sizes") {
  console.log(`CONTENT_STATS ${JSON.stringify(await r2Sizes())}`);
  process.exit(0);
}
if (!jobDbConfigured()) {
  console.error("Set DATABASE_URL or JOB_DB_DIR.");
  process.exit(1);
}
if (!STATS.includes(stat as (typeof STATS)[number])) {
  console.error(`STAT must be one of ${STATS.join(", ")}`);
  process.exit(1);
}

type Row = Record<string, unknown>;
// postgres.js returns the rows, PGlite an object holding them.
const rowsOf = (result: unknown): Row[] =>
  Array.isArray(result) ? (result as Row[]) : ((result as { rows: Row[] }).rows ?? []);

// One live opening per job: fresh in the last 90 days, not a copy (flag 16), not a standing "general application" (flag 2).
const open = (): SQL => sql`
  (flags & 16) = 0 and (flags & 2) = 0
  and least(posted, seen) >= (extract(epoch from now()) / 60)::int - ${FRESH_DAYS * 24 * 60}`;

async function entryYears(tx: Pick<Db, "execute">) {
  const [totals] = rowsOf(
    await tx.execute(sql`
    select count(*)::int as open,
      count(*) filter (where level = 1)::int as junior,
      count(*) filter (where level = 0)::int as intern,
      count(*) filter (where level = 1 and min_years = 0)::int as junior_none,
      count(*) filter (where level = 1 and min_years = 1)::int as junior_1,
      count(*) filter (where level = 1 and min_years = 2)::int as junior_2,
      count(*) filter (where level = 1 and min_years between 3 and 4)::int as junior_3_4,
      count(*) filter (where level = 1 and min_years >= 5)::int as junior_5_plus,
      count(*) filter (where level = 1 and (flags & 1) <> 0)::int as junior_remote,
      count(*) filter (where level = 0 and min_years >= 1)::int as intern_any_years,
      count(*) filter (where level = 2)::int as mid,
      count(*) filter (where level = 2 and min_years >= 3)::int as mid_3_plus,
      count(*) filter (where level = 1 and (' ' || search || ' ') like '% associate %')::int as junior_associate,
      count(*) filter (where level = 1 and (' ' || search || ' ') like '% associate %' and min_years >= 2)::int as junior_associate_2_plus
    from public.packed_jobs where ${open()}`),
  );
  const families = rowsOf(
    await tx.execute(sql`
    select family, count(*)::int as junior,
      count(*) filter (where min_years >= 2)::int as two_plus,
      count(*) filter (where min_years >= 3)::int as three_plus,
      -- "Associate" can be a mid-level title (an associate marketing manager), so it's counted apart too. Titles
      -- are in the packs' cold bytes; an opening's search words hold its title's (and its company's and places').
      count(*) filter (where (' ' || search || ' ') not like '% associate %')::int as junior_core,
      count(*) filter (where (' ' || search || ' ') not like '% associate %' and min_years >= 2)::int as core_two_plus,
      count(*) filter (where (' ' || search || ' ') not like '% associate %' and min_years = 0)::int as core_none
    from public.packed_jobs where ${open()} and level = 1
    group by family order by count(*) desc`),
  );
  const sources = rowsOf(
    await tx.execute(sql`
    select b.source, count(*)::int as open
    from public.packed_jobs l join public.job_boards b on b.id = l.board
    where ${open()} group by b.source order by count(*) desc`),
  );
  const [clock] = rowsOf(
    await tx.execute(
      sql`select to_char(now() at time zone 'utc', 'YYYY-MM-DD HH24:MI "UTC"') as at`,
    ),
  );
  return {
    stat,
    at: clock?.at,
    window_days: FRESH_DAYS,
    definitions: {
      junior:
        "title says junior, jr, entry level, graduate, new grad, associate, apprentice, trainee, I or level 1",
      years: "the smallest 'N years of experience' in the post's text; 0 when it names none",
    },
    totals,
    families: families.map((f) => ({
      ...f,
      family: FAMILIES[f.family as number] ?? `family ${f.family}`,
    })),
    sources,
  };
}

// Where the job database's bytes go: each table with its indexes and TOAST, its biggest indexes, and for the biggest
// tables what their columns hold, so live data and free space between rows can be told apart.
async function dbSizes(tx: Pick<Db, "execute">) {
  const tables = rowsOf(
    await tx.execute(sql`
    select c.relname as name, c.reltuples::bigint as rows,
      pg_relation_size(c.oid)::bigint as heap,
      coalesce(pg_total_relation_size(nullif(c.reltoastrelid, 0)), 0)::bigint as toast,
      pg_indexes_size(c.oid)::bigint as indexes,
      pg_total_relation_size(c.oid)::bigint as total
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'm')
    order by pg_total_relation_size(c.oid) desc limit 30`),
  );
  const indexes = rowsOf(
    await tx.execute(sql`
    select i.relname as name, t.relname as on_table, pg_relation_size(i.oid)::bigint as bytes
    from pg_index x join pg_class i on i.oid = x.indexrelid join pg_class t on t.oid = x.indrelid
      join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' order by pg_relation_size(i.oid) desc limit 15`),
  );
  const columns: Record<string, Row> = {};
  for (const { name } of tables.slice(0, 8)) {
    const names = rowsOf(
      await tx.execute(sql`
      select column_name as c from information_schema.columns
      where table_schema = 'public' and table_name = ${name} order by ordinal_position`),
    ).map((row) => String(row.c));
    if (names.length === 0) continue;
    const sums = names
      .map((c) => `coalesce(sum(pg_column_size("${c}")), 0)::bigint as "${c}"`)
      .join(", ");
    const [row] = rowsOf(
      await tx.execute(sql.raw(`select count(*)::bigint as rows, ${sums} from public."${name}"`)),
    );
    columns[String(name)] = row ?? {};
  }
  const [db] = rowsOf(
    await tx.execute(sql`select pg_database_size(current_database())::bigint as bytes`),
  );
  return { stat, database: db?.bytes, tables, indexes, columns };
}

try {
  const db = await openJobDb(1);
  const result = await db.transaction(async (tx) => {
    await tx.execute(sql`set transaction read only`);
    return stat === "db-sizes" ? dbSizes(tx) : entryYears(tx);
  });
  console.log(`CONTENT_STATS ${JSON.stringify(result)}`);
} finally {
  await closeJobDb();
}
