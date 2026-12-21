import type { PGlite } from "@electric-sql/pglite";

// Copies the job tables from the app's database (Supabase) into a new job database, once (docs/job-files.md,
// "Job database in the workflow"). Binary COPY: about the tables' size on the wire, the one read of them this costs.

// Parents first (job_packs and companies name job_boards).
export const JOB_TABLES = [
  "job_boards",
  "skills",
  "titles",
  "job_packs",
  "job_words",
  "job_words_next",
  "job_posts",
  "job_history_packs",
  "companies",
  "job_counts",
  "company_page_shards",
  "company_visa",
] as const;

export type JobTable = (typeof JOB_TABLES)[number];

// A column to copy. vectors: an int2vector[] (job_packs.skills), which crosses as text[], since COPY binary sends an
// empty int2vector (a job with no skills) but can't read it back ("invalid int2vector data").
export type CopyColumn = { name: string; vectors: boolean };

// The source's whole table as COPY binary, the columns in the order given.
export type CopySource = (table: JobTable, columns: readonly CopyColumn[]) => Promise<Uint8Array>;

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

const listOf = (columns: readonly CopyColumn[], cast = "") =>
  columns.map(({ name, vectors }) => quote(name) + (vectors ? cast : "")).join(", ");

export const copyOutSql = (table: string, columns: readonly CopyColumn[]) =>
  `copy (select ${listOf(columns, "::text[]")} from public.${quote(table)}) to stdout with (format binary)`;

// The target has every migration applied (local.ts), so its columns are the source's; generated ones are left out.
async function columnsOf(target: PGlite, table: string): Promise<CopyColumn[]> {
  const { rows } = await target.query<CopyColumn>(
    `select column_name as name, udt_name = '_int2vector' as vectors from information_schema.columns
     where table_schema = 'public' and table_name = $1 and is_generated = 'NEVER'
     order by ordinal_position`,
    [table],
  );
  if (rows.length === 0) throw new Error(`The job database has no table ${table}.`);
  return rows;
}

export async function copyJobTables(
  source: CopySource,
  target: PGlite,
  log: (line: string) => void = () => {},
): Promise<{ bytes: number; rows: Record<string, number> }> {
  // Seed rows a migration wrote would clash with the copies.
  await target.exec(`truncate ${JOB_TABLES.map((t) => `public.${t}`).join(", ")} cascade`);
  let bytes = 0;
  const rows: Record<string, number> = {};
  for (const table of JOB_TABLES) {
    const columns = await columnsOf(target, table);
    const data = await source(table, columns);
    bytes += data.byteLength;
    const into = `public.${quote(table)}`;
    const staged = columns.some((column) => column.vectors);
    if (staged)
      await target.exec(
        `create temp table job_copy as select ${listOf(columns, "::text[]")} from ${into} with no data`,
      );
    await target.query(
      `copy ${staged ? "job_copy" : into} (${listOf(columns)}) from '/dev/blob' with (format binary)`,
      [],
      { blob: new Blob([data as BlobPart]) },
    );
    if (staged)
      await target.exec(`insert into ${into} (${listOf(columns)})
        select ${listOf(columns, "::int2vector[]")} from job_copy;
        drop table job_copy`);
    const { rows: counted } = await target.query<{ n: number }>(
      `select count(*)::int as n from public.${quote(table)}`,
    );
    rows[table] = counted[0]?.n ?? 0;
    log(`${table}: ${rows[table]} rows, ${(data.byteLength / 1048576).toFixed(1)} MB`);
  }
  // Sequences (job_boards.id) carry on after the copied ids.
  const { rows: serials } = await target.query<{ t: string; c: string; s: string }>(
    `select table_name as t, column_name as c, pg_get_serial_sequence('public.' || quote_ident(table_name), column_name) as s
     from information_schema.columns
     where table_schema = 'public' and table_name = any($1) and column_default like 'nextval(%'`,
    [[...JOB_TABLES]],
  );
  for (const { t, c, s } of serials)
    if (s)
      await target.query(
        `select setval($1, coalesce((select max(${quote(c)}) from public.${quote(t)}), 0) + 1, false)`,
        [s],
      );
  await target.exec("analyze");
  return { bytes, rows };
}
