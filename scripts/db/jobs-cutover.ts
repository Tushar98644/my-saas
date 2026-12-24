// The cutover ran: it wrote this migration, which dropped the job tables from the app's database.
import { readFileSync } from "node:fs";

export const DROP_SQL = readFileSync(
  new URL("../../supabase/migrations/20261222044026_drop_job_tables.sql", import.meta.url),
  "utf8",
);
