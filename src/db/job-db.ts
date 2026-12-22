import { appendFileSync } from "node:fs";
import type { Db } from "./client";

// The job database the daily workflow's job scripts use (docs/job-files.md, "Job database in the workflow"):
// JOB_DB_DIR, a PGlite folder the workflow restored from R2 (scripts/db/job-db.ts), when set; otherwise the database
// in DATABASE_URL, as before. Every script that opens it calls closeJobDb() before it exits: PGlite writes its last
// pages to the folder only when it shuts down cleanly.

type Closable = {
  $client: { end?: (o: { timeout: number }) => Promise<void>; close?: () => Promise<void> };
};

let opened: Db | null = null;

export const jobDbDir = () => process.env.JOB_DB_DIR?.trim() || "";

export const jobDbConfigured = () =>
  Boolean(jobDbDir() || process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim());

export async function openJobDb(connections: number): Promise<Db> {
  if (opened) return opened;
  const dir = jobDbDir();
  if (dir) {
    // local.ts reads the folder when it opens; it applies any migration the folder lacks, as the deploy does.
    process.env.OTTO_PGLITE_DIR = dir;
    opened = await (await import("./local")).openLocalDb();
  } else {
    opened = (await import("./client")).openDb(connections);
  }
  return opened;
}

// A job database that lost jobs is neither saved nor exported: every later step of the workflow stops without
// JOB_DB_DIR, so the site keeps yesterday's files and the next run starts from yesterday's archive.
export function refuseJobDb(why: string): void {
  if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, "JOB_DB_DIR=\n");
  console.log(`::error::Row check failed: ${why}. Nothing is saved or exported.`);
}

// Ends the pool or shuts PGlite down; a failed close never hides the script's own result.
export async function closeJobDb(): Promise<void> {
  const db = opened as unknown as Closable | null;
  opened = null;
  if (!db) return;
  const client = db.$client;
  // postgres.js ends its pool; PGlite (no end) shuts down.
  await (client.end ? client.end({ timeout: 5 }) : client.close?.())?.catch(() => undefined);
}
