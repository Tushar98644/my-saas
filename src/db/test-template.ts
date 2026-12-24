import { PGlite } from "@electric-sql/pglite";
import { LOCAL_ONLY_DDL } from "./local-schema";
import { readMigrations } from "./migration-files";
import { PGLITE_EXTENSIONS } from "./pglite-extensions";

// Every migration on a fresh PGlite takes seconds, and several times that on a busy machine.
export const MIGRATIONS_TIMEOUT_MS = 120_000;

export async function buildDatabase(): Promise<PGlite> {
  const client = new PGlite({ extensions: PGLITE_EXTENSIONS });
  await client.exec(LOCAL_ONLY_DDL);
  for (const migration of readMigrations()) await client.exec(migration.sql);
  return client;
}
