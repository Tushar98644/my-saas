import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { toMinutes } from "@/lib/job-feed/codes";
import { rebuildMatchIndex } from "@/lib/job-feed/match-index";
import { searchText } from "@/lib/job-feed/normalize";
import type { Db } from "./client";
import { LOCAL_ONLY_DDL } from "./local-schema";
import { readMigrations } from "./migration-files";
import { PGLITE_EXTENSIONS } from "./pglite-extensions";
import * as schema from "./schema";
import { MIGRATIONS_TIMEOUT_MS } from "./test-template";

const FIRST = "20261128120000";
const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.now();
const BOARD = "Acme Zürich AG";

// What searchText gives each job below: own title, company, place and skills, and an opening's copies' places.
const EXPECTED: Record<number, string> = {
  101: searchText(["Senior Engineer", BOARD, "São Paulo, Brazil", "Node.js", "C++"]),
  102: searchText(["Ingénieur Logiciel", "Société Générale", "Montréal, Canada"]),
  103: searchText(["Account Executive", BOARD, "London, United Kingdom", "Kraków, Poland"]),
  104: searchText(["Account Executive", BOARD, "Kraków, Poland"]),
  105: searchText(["Senior Engineer", BOARD, "Łódź, Poland"]),
};

describe("listings search migrations", { timeout: MIGRATIONS_TIMEOUT_MS }, () => {
  const client = new PGlite({ extensions: PGLITE_EXTENSIONS });
  const db = drizzle(client, { schema }) as unknown as Db;
  const migrations = readMigrations();
  afterAll(() => client.close());

  beforeAll(async () => {
    await client.exec(LOCAL_ONLY_DDL);
    for (const migration of migrations.filter((m) => m.version < FIRST))
      await client.exec(migration.sql);
    // As if someone had enabled it from the dashboard into public; fresh installs are what every other test database runs.
    await client.exec("create extension pg_trgm with schema public");
  }, MIGRATIONS_TIMEOUT_MS);

  const searches = async () =>
    Object.fromEntries(
      (
        await client.query<{ id: number; search: string }>(
          "select id::int as id, search from public.listings order by id",
        )
      ).rows.map((row) => [row.id, row.search]),
    );

  it("fills every stored job's words as searchText would, indexes them, and the rebuild fills the rest", async () => {
    const day = toMinutes(NOW - DAY);
    await client.exec(`
      insert into public.job_boards (source, token, id, company) values ('greenhouse', 'acme', 1, '${BOARD}');
      insert into public.titles (id, text, seen) values (11, 'Senior Engineer', 0), (12, 'Account Executive', 0);
      insert into public.skills (skill, sid, open_jobs, updated_at) values ('Node.js', 1, 0, 0), ('C++', 2, 0, 0);
      insert into public.listings (id, title, dedupe, posted, seen, grp, hash, board, level, flags, ext, title_text, company, location, skills)
      values
        (101, 11, 1, ${day}, ${day}, 1, 0, 1, 0, 0, 'a', '', '', 'São Paulo, Brazil', '{1,2}'),
        (102, 11, 2, ${day}, ${day}, 2, 0, 1, 0, 0, 'b', 'Ingénieur Logiciel', 'Société Générale', 'Montréal, Canada', '{}'),
        (103, 12, 3, ${day}, ${day}, 3, 0, 1, 0, 36, 'c', '', '', 'London, United Kingdom', '{}'),
        (104, 12, 4, ${day} - 1440, ${day}, 3, 0, 1, 0, 16, 'd', '', '', 'Kraków, Poland', '{}');
    `);
    for (const migration of migrations.filter((m) => m.version >= FIRST)) {
      if (migration.transaction) await client.transaction((tx) => tx.exec(migration.sql));
      else await client.exec(migration.sql);
    }
    expect(await searches()).toEqual(
      Object.fromEntries(Object.entries(EXPECTED).filter(([id]) => id !== "105")),
    );
    // The trigram index of 20261128120020 is replaced by the word index of 20261216120000.
    const index = await client.query<{ name: string; valid: boolean }>(
      "select c.relname as name, i.indisvalid as valid from pg_index i join pg_class c on c.oid = i.indexrelid where c.relname in ('listings_search_idx', 'listings_words_idx')",
    );
    expect(index.rows).toEqual([{ name: "listings_words_idx", valid: true }]);
    const words = await client.query<{ id: number }>(
      "select id::int as id from public.listings where (flags & 18) = 0 and array_to_tsvector(array_remove(string_to_array(search, ' '), '')) @@ $1::tsquery order by id",
      ["'eng':* & 'sao':*"],
    );
    expect(words.rows).toEqual([{ id: 101 }]);
    const home = await client.query<{ schema: string }>(
      "select n.nspname as schema from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'pg_trgm'",
    );
    expect(home.rows).toEqual([{ schema: "public" }]);

    // The old app, still serving during the deploy, stores a job without words.
    await client.exec(`
      insert into public.listings (id, title, dedupe, posted, seen, grp, hash, board, level, flags, ext, location)
      values (105, 11, 5, ${day}, ${day}, 5, 0, 1, 0, 0, 'e', 'Łódź, Poland');
    `);
    expect(await rebuildMatchIndex(db, NOW)).toBe(4);
    // The rebuild clears a copy's words: copies are never searched (match-index.ts).
    expect(await searches()).toEqual({ ...EXPECTED, 104: "" });
  });
});
