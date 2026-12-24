import { appendFileSync } from "node:fs";
import type { Db } from "./client";

// Call closeJobDb() before exiting: PGlite writes its last pages only on a clean shutdown.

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
    process.env.OTTO_PGLITE_DIR = dir;
    opened = await (await import("./local")).openLocalDb();
  } else {
    opened = (await import("./client")).openDb(connections);
  }
  return opened;
}

// A job database that lost jobs is neither saved nor exported: the site keeps yesterday's files.
export function refuseJobDb(why: string): void {
  if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, "JOB_DB_DIR=\n");
  console.log(`::error::Row check failed: ${why}. Nothing is saved or exported.`);
}

// A failed close never hides the script's own result.
export async function closeJobDb(): Promise<void> {
  const db = opened as unknown as Closable | null;
  opened = null;
  if (!db) return;
  const client = db.$client;
  await (client.end ? client.end({ timeout: 5 }) : client.close?.())?.catch(() => undefined);
}
