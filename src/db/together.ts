import { is, sql, SQL, type GetColumnData, type SQLWrapper } from "drizzle-orm";
import { PgColumn, QueryBuilder, type PgTable } from "drizzle-orm/pg-core";
import type { Db, Tx } from "./client";

// One round trip for several statements: each becomes a named CTE of one query, and its rows come back as JSON. They
// share one snapshot, so a part never sees another's writes in the tables; it reads them from that part by name.
// After a wait on another request's lock, only the row waited for is fresh: a count beside a lock needs a function
// (supabase/migrations/20261221210000_one_statement_writes.sql).

export type Fields = Record<string, PgColumn | SQL<unknown>>;
type FieldValue<F> = F extends PgColumn
  ? GetColumnData<F>
  : F extends SQL<infer Value>
    ? Value
    : never;
export type FieldRow<F extends Fields> = { [K in keyof F]: FieldValue<F[K]> };

export type Part<Row> = {
  readonly query: SQLWrapper;
  readonly names: readonly string[];
  // Only for the type: what a row of it holds.
  readonly row?: Row;
};

type AnyPart = Part<unknown>;
export type Parts = Record<string, AnyPart>;
export type RowsOf<P extends Parts> = {
  [K in keyof P]: NonNullable<P[K]> extends Part<infer Row> ? Row[] : never;
};

// The columns keep the fields' own names, in the fields' order, so `build` must select or return exactly these.
export function part<F extends Fields>(
  fields: F,
  build: (fields: F) => SQLWrapper,
): Part<FieldRow<F>> {
  const query = build(fields);
  // A query builder brackets itself; plain SQL doesn't.
  return { query: is(query, SQL) ? sql`(${query})` : query, names: Object.keys(fields) };
}

// Writes a part's select; `together` is what runs it.
export const selecting = new QueryBuilder();

export async function together<P extends Parts>(db: Db | Tx, parts: P): Promise<RowsOf<P>> {
  const entries = Object.entries(parts);
  const ctes = entries.map(([name, { query, names }]) => {
    const columns = names.map((column) => sql.identifier(column));
    return sql`${sql.identifier(name)} (${sql.join(columns, sql`, `)}) as ${query}`;
  });
  const answers = entries.map(([name]) => {
    const cte = sql.identifier(name);
    return sql`(select coalesce(json_agg(row_to_json(part_row)), '[]'::json) from ${cte} part_row) as ${cte}`;
  });
  const [row] = resultRows<RowsOf<P>>(
    await db.execute(sql`with ${sql.join(ctes, sql`, `)} select ${sql.join(answers, sql`, `)}`),
  );
  if (!row) throw new Error("together: no answer row");
  return row;
}

// postgres.js hands back an array of rows, PGlite an object holding them.
export function resultRows<T>(result: unknown): T[] {
  return (Array.isArray(result) ? result : (result as { rows: T[] }).rows) as T[];
}

type Values<T extends PgTable> = { [K in keyof T["$inferInsert"]]?: T["$inferInsert"][K] | SQL };

const assignments = <T extends PgTable>(table: T, values: Values<T>) => {
  const columns = table as unknown as Record<string, PgColumn>;
  return Object.entries(values).flatMap(([key, value]) => {
    const column = columns[key];
    if (!column || value === undefined) return [];
    return [{ column, value: is(value, SQL) ? value : sql.param(value, column) }];
  });
};

// `insert … select <values> <from>`: a row for each row of `from`, so it writes nothing when that finds none.
export function insertFrom<T extends PgTable, F extends Fields>(
  table: T,
  {
    values,
    from,
    conflict,
    returning,
  }: {
    values: Values<T>;
    from: SQL;
    conflict?: { on: readonly PgColumn[]; set: Values<T> | null; where?: SQL };
    returning: F;
  },
): Part<FieldRow<F>> {
  const set = assignments(table, values);
  const target = conflict?.on.map(({ name }) => sql.identifier(name)) ?? [];
  const update = conflict?.set
    ? sql`do update set ${sql.join(
        assignments(table, conflict.set).map(
          ({ column, value }) => sql`${sql.identifier(column.name)} = ${value}`,
        ),
        sql`, `,
      )}${conflict.where ? sql` where ${conflict.where}` : sql``}`
    : sql`do nothing`;
  return part(returning, (fields) => {
    const names = set.map(({ column }) => sql.identifier(column.name));
    // Cast, since a select's parameters don't take their type from the column they land in.
    const row = set.map(({ column, value }) => sql`${value}::${sql.raw(column.getSQLType())}`);
    return sql`insert into ${table} (${sql.join(names, sql`, `)}) select ${sql.join(row, sql`, `)} ${from}${
      conflict ? sql` on conflict (${sql.join(target, sql`, `)}) ${update}` : sql``
    } returning ${sql.join(Object.values(fields), sql`, `)}`;
  });
}
