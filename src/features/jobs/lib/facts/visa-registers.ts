import { and, eq, gt, notInArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { companyVisa, jobBoards, packedJobs } from "@/db/schema";
import { cityById } from "@/features/jobs/lib/geo/cities";
import { USER_AGENT } from "@/features/jobs/lib/posting/fetch";
import { DAY_MS } from "@/lib/time";
import { companyKey } from "./visa";
import { VISA_REGISTER_NAMES, type RegisterNames } from "../match/visa-matches";

// Which of our employers the two registers name: the hand-checked names in visa-matches.ts, then every employer whose
// name is a register's own (visa.ts companyKey) and that hires where the register says it is. UK data: Open Government
// Licence v3.0.

const UK_PAGE =
  "https://www.gov.uk/api/content/government/publications/register-of-licensed-sponsors-workers";
const USCIS_FILES = "https://www.uscis.gov/archive/h-1b-employer-data-hub-files";
// By the company alone these names would also mark its shop and driver jobs: the board asks sponsorsJob (visa.ts).
export const VISA_REFRESH_AFTER_MS = 30 * DAY_MS;
const TIMEOUT_MS = 60_000;

async function download(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT },
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
  return res.text();
}

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length > 0) rows.push([...row, field]);
  const [header, ...body] = rows;
  if (!header) return [];
  const names = header.map((name) => name.replace(/^﻿/, "").trim());
  return body
    .filter((cells) => cells.some((cell) => cell.trim()))
    .map((cells) => Object.fromEntries(names.map((name, i) => [name, (cells[i] ?? "").trim()])));
}

// A register's names, each with its places: UK towns and counties in lower case, US state codes.
export type UkRegister = Map<string, { places: string[] }>;
export type H1bYear = { year: number; approvals: Map<string, { places: string[]; count: number }> };

export function ukSkilledWorkers(csv: string): UkRegister {
  const names: UkRegister = new Map();
  for (const row of parseCsv(csv)) {
    const name = row["Organisation Name"];
    if (row["Route"] !== "Skilled Worker" || !name) continue;
    const known = names.get(name) ?? { places: [] };
    for (const place of [row["Town/City"], row["County"]])
      if (place) known.places.push(place.toLowerCase());
    names.set(name, known);
  }
  return names;
}

export function h1bApprovals(csv: string): H1bYear {
  const approvals: H1bYear["approvals"] = new Map();
  let year = 0;
  for (const row of parseCsv(csv)) {
    const name = row["Employer"] ?? "";
    if (!name) continue;
    year = Math.max(year, Number(row["Fiscal Year"]) || 0);
    const count =
      Number((row["Initial Approval"] ?? "0").replace(/,/g, "")) +
      Number((row["Continuing Approval"] ?? "0").replace(/,/g, ""));
    if (count <= 0) continue;
    const known = approvals.get(name) ?? { places: [], count: 0 };
    known.count += count;
    if (row["State"]) known.places.push(row["State"]);
    approvals.set(name, known);
  }
  return { year, approvals };
}

// An employer of ours, by its name's key: the UK towns and US states its jobs are in.
export type Hiring = ReadonlyMap<string, { uk: ReadonlySet<string>; us: ReadonlySet<string> }>;

async function employersHiring(db: Db): Promise<Hiring> {
  const name = sql<string>`coalesce(nullif(${packedJobs.company}, ''), ${jobBoards.company})`;
  const rows = await db
    .select({ name, city: packedJobs.city })
    .from(packedJobs)
    .innerJoin(jobBoards, eq(jobBoards.id, packedJobs.board))
    .where(and(gt(packedJobs.city, 0), sql`${packedJobs.places} ~ '\\m(US|GB)\\M'`))
    .groupBy(name, packedJobs.city);
  const hiring = new Map<string, { uk: Set<string>; us: Set<string> }>();
  for (const row of rows) {
    const city = cityById(row.city);
    if (city?.country !== "US" && city?.country !== "GB") continue;
    const key = companyKey(row.name);
    const known = hiring.get(key) ?? { uk: new Set<string>(), us: new Set<string>() };
    if (city.country === "US") known.us.add(city.admin);
    else known.uk.add(city.name.toLowerCase());
    hiring.set(key, known);
  }
  return hiring;
}

// A short name of one word ("Tide", "Chime") is many companies': those wait for a hand check (visa-registers.json).
const isClearName = (key: string) => key.length >= 8 || key.includes(" ");
// One or two approvals may be one person's transfer.
const LEAST_APPROVALS = 3;

// The register names an employer of ours goes by: its own name, in a place it hires in.
function namesByKey(
  registers: readonly ReadonlyMap<string, { places: readonly string[] }>[],
  hiring: Hiring,
  country: "uk" | "us",
): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const [name, { places }] of registers.flatMap((register) => [...register])) {
    const key = companyKey(name);
    const hires = isClearName(key) ? hiring.get(key)?.[country] : undefined;
    if (!hires || !places.some((place) => hires.has(place))) continue;
    const names = found.get(key) ?? [];
    if (!names.includes(name)) found.set(key, [...names, name]);
  }
  return found;
}

export type VisaRow = typeof companyVisa.$inferInsert;

export function visaRows(
  checked: Readonly<Record<string, RegisterNames>>,
  uk: UkRegister,
  years: readonly H1bYear[],
  hiring: Hiring,
  now: number,
): VisaRow[] {
  const newestFirst = [...years].sort((a, b) => b.year - a.year);
  const rows = new Map<string, VisaRow>();
  const add = (company: string, listed: RegisterNames, least: number) => {
    const ukName = listed.uk?.find((name) => uk.has(name)) ?? null;
    const approved = newestFirst.flatMap(({ year, approvals }) => {
      const hits = (listed.us ?? []).filter((name) => approvals.has(name));
      const count = hits.reduce((sum, name) => sum + approvals.get(name)!.count, 0);
      return count > 0 ? [{ year, count, name: hits[0]! }] : [];
    });
    const [newest] = approved.reduce((sum, { count }) => sum + count, 0) >= least ? approved : [];
    if (ukName === null && !newest) return;
    rows.set(company, {
      companyKey: company,
      ukName,
      h1bYear: newest?.year ?? null,
      h1bApprovals: newest?.count ?? null,
      usName: newest?.name ?? null,
      checkedAt: now,
    });
  };
  const byHand = new Set(Object.keys(checked).map(companyKey));
  for (const [company, listed] of Object.entries(checked)) add(companyKey(company), listed, 1);
  const own = {
    uk: namesByKey([uk], hiring, "uk"),
    us: namesByKey(
      years.map((year) => year.approvals),
      hiring,
      "us",
    ),
  };
  for (const key of new Set([...own.uk.keys(), ...own.us.keys()]))
    if (!byHand.has(key)) add(key, { uk: own.uk.get(key), us: own.us.get(key) }, LEAST_APPROVALS);
  return [...rows.values()];
}

async function ukRegisterCsv(): Promise<string> {
  const page = JSON.parse(await download(UK_PAGE)) as {
    details?: { attachments?: { url?: string; content_type?: string }[] };
  };
  const file = page.details?.attachments?.find(
    (item) =>
      item.content_type === "text/csv" &&
      item.url?.startsWith("https://assets.publishing.service.gov.uk/"),
  );
  if (!file?.url) throw new Error("The UK register page lists no CSV file");
  return download(file.url);
}

async function h1bCsvs(count = 2): Promise<string[]> {
  const page = await download(USCIS_FILES);
  const files = [
    ...page.matchAll(/\/sites\/default\/files\/document\/data\/h1b_datahubexport-(\d{4})\.csv/g),
  ]
    .map((match) => ({ year: Number(match[1]), path: match[0] }))
    .sort((a, b) => b.year - a.year);
  const newest = [...new Map(files.map((file) => [file.year, file])).values()].slice(0, count);
  if (newest.length === 0) throw new Error("The USCIS page lists no H-1B files");
  return Promise.all(newest.map((file) => download(`https://www.uscis.gov${file.path}`)));
}

export type VisaRefresh = { companies: number; uk: number; us: number; h1bYear: number | null };

export async function refreshVisaRegisters(db: Db, now: number): Promise<VisaRefresh> {
  const hiring = await employersHiring(db);
  const [ukCsv, usCsvs] = await Promise.all([ukRegisterCsv(), h1bCsvs()]);
  const uk = ukSkilledWorkers(ukCsv);
  if (uk.size < 10_000) throw new Error(`The UK register has only ${uk.size} Skilled Worker rows`);
  const years = usCsvs.map(h1bApprovals);
  const rows = visaRows(VISA_REGISTER_NAMES, uk, years, hiring, now);
  await db.transaction(async (tx) => {
    const keys = rows.map((row) => row.companyKey);
    await tx
      .delete(companyVisa)
      .where(keys.length > 0 ? notInArray(companyVisa.companyKey, keys) : sql`true`);
    for (const row of rows) {
      await tx
        .insert(companyVisa)
        .values(row)
        .onConflictDoUpdate({ target: companyVisa.companyKey, set: row });
    }
  });
  return {
    companies: rows.length,
    uk: rows.filter((row) => row.ukName).length,
    us: rows.filter((row) => row.h1bYear !== null).length,
    h1bYear: Math.max(0, ...years.map((year) => year.year)) || null,
  };
}

// When the table was last filled: null, which the daily run takes as due, for never and for a table of the names checked
// by hand only (all it held until 2026-12-22).
export async function visaCheckedAt(db: Db): Promise<number | null> {
  try {
    const [row] = await db
      .select({
        at: sql<number | null>`max(${companyVisa.checkedAt})`,
        companies: sql<number>`count(*)`,
      })
      .from(companyVisa);
    if (!row?.at || Number(row.companies) <= Object.keys(VISA_REGISTER_NAMES).length) return null;
    return Number(row.at);
  } catch {
    return null;
  }
}
