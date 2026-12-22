import { readFileSync } from "node:fs";
import type { BoardSeed, BoardSource } from "../types";

// The employers whose job boards the daily run reads, one a line in src/data/employers/*.tsv (docs/job-sources.md says where each
// list came from). Only the job scripts import this file: it reads the disk.
export type SeedList = "companies" | "startups" | "found" | "worldwide" | "stapply";

export const seedFile = (list: SeedList) =>
  new URL(`../../../../data/employers/${list}.tsv`, import.meta.url);

const COLUMNS = ["ats", "token", "company", "place", "startup", "yc", "why"] as const;

export function readSeeds(list: SeedList): readonly BoardSeed[] {
  const lines = readFileSync(seedFile(list), "utf8").trimEnd().split("\n").slice(1);
  return lines.map((line): BoardSeed => {
    const [ats, token, company, place, startup, yc, why] = line.split("\t");
    return {
      ats: ats as BoardSource,
      token: token!,
      company: company!,
      ...(place ? { place } : {}),
      ...(startup ? { startup: true } : {}),
      ...(yc ? { yc } : {}),
      ...(why ? { why } : {}),
    };
  });
}

// A list as its file holds it.
export function seedLines(seeds: readonly BoardSeed[]): string {
  const cell = (value: string | true | undefined) =>
    value === true ? "1" : (value ?? "").replace(/\s+/g, " ");
  const lines = seeds.map((seed) =>
    COLUMNS.map((column) => cell(seed[column] || undefined))
      .join("\t")
      .trimEnd(),
  );
  return `${[COLUMNS.join("\t"), ...lines].join("\n")}\n`;
}

// Startups and funded companies by proof (scripts/sources/mark-startups.ts), laid over the lists as they are read.
const EVIDENCE = new Map(
  readFileSync(new URL("startup-evidence.tsv", seedFile("startups")), "utf8")
    .trimEnd()
    .split("\n")
    .slice(1)
    .map((line) => {
      const [ats, token, why] = line.split("\t");
      return [`${ats}:${token}`, why!] as const;
    }),
);
const proven = (seeds: readonly BoardSeed[]): BoardSeed[] =>
  seeds.map((seed) => {
    const why = EVIDENCE.get(`${seed.ats}:${seed.token}`);
    return why ? { ...seed, startup: true, why } : seed;
  });

export const STARTUP_BOARDS = readSeeds("startups");
export const FOUND_BOARDS = readSeeds("found");
export const BOARD_SEEDS = proven([...readSeeds("companies"), ...STARTUP_BOARDS, ...FOUND_BOARDS]);

// The worldwide round's boards (2026-12-18): read only with the CI job database (STORE_LIMITS.worldwide), so the
// Supabase path keeps the others. The stapply list is read from Stapply's daily files (stapply.ts), and live when a file
// can't be used.
export const STAPPLY_SEEDS = readSeeds("stapply");
export const WORLDWIDE_SEEDS = proven([...readSeeds("worldwide"), ...STAPPLY_SEEDS]);
