import { PGlite } from "@electric-sql/pglite";
import { afterAll, describe, expect, it } from "vitest";
import { LOCAL_ONLY_DDL } from "./local-schema";
import { readMigrations } from "./migration-files";
import { PGLITE_EXTENSIONS } from "./pglite-extensions";
import { MIGRATIONS_TIMEOUT_MS } from "./test-template";

const VERSION = "20261218120000";

describe("jobs autovacuum migration", { timeout: MIGRATIONS_TIMEOUT_MS }, () => {
  const client = new PGlite({ extensions: PGLITE_EXTENSIONS });
  afterAll(() => client.close());

  it("vacuums the job tables after 2% of their rows change, and runs twice", async () => {
    await client.exec(LOCAL_ONLY_DDL);
    const migrations = readMigrations();
    for (const migration of migrations.filter((m) => m.version < VERSION))
      await client.exec(migration.sql);
    const target = migrations.find((m) => m.version === VERSION);
    expect(target?.transaction).toBe(true);
    await client.exec(target!.sql);
    await client.exec(target!.sql);

    const { rows } = await client.query<{ relname: string; reloptions: string[] }>(
      `select relname, reloptions from pg_class where relnamespace = 'public'::regnamespace
         and relname in ('listings', 'titles', 'job_history', 'public_company_pages') order by relname`,
    );
    const options = Object.fromEntries(rows.map((row) => [row.relname, row.reloptions]));
    expect(options.listings).toContain("autovacuum_vacuum_scale_factor=0.02");
    expect(options.titles).toContain("autovacuum_vacuum_scale_factor=0.02");
    expect(options.job_history).toContain("autovacuum_vacuum_scale_factor=0.02");
    expect(options.public_company_pages).toContain("autovacuum_vacuum_scale_factor=0.05");
  });
});
