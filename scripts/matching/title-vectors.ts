// What `scripts/matching/title-vectors.py fit` reads after the occupations change: every occupation's names and a sample
// of job titles from a copy of the local database.
//   OTTO_PGLITE_DIR=<copy> bun scripts/matching/title-vectors.ts OUT.json
import { writeFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import rawData from "@/data/job-titles/occupations.json";
import { openLocalDb } from "@/db/local";
import type { OccupationData } from "@/features/jobs/lib/job-titles/data-types";
import { CUSTOM_OCCUPATIONS, TECH_NAMES } from "@/features/jobs/lib/job-titles/tech";
import { rowsOf } from "@/features/jobs/lib/read/records";
import { titleVectorKey } from "@/features/jobs/lib/match/title-vectors";

const OTHERS = 12;
const SAMPLE = 20_000;

const out = process.argv[2];
if (!out || !process.env.OTTO_PGLITE_DIR?.trim()) {
  console.error("Name the file to write, and set OTTO_PGLITE_DIR to a copy of the database.");
  process.exit(1);
}

// Each occupation's own names, then Otto's names for it and its shortest aliases.
const data = rawData as OccupationData;
const occupations: Record<string, { names: string[]; others: string[] }> = {};
data.codes.forEach((code, i) => {
  const aliases = data.aliases[i]!.split("|").filter(Boolean);
  occupations[code] = {
    names: [...new Set([data.names[i]!, data.titles[i]!])],
    others: aliases.sort((a, b) => a.length - b.length).slice(0, OTHERS),
  };
});
for (const { code, name } of CUSTOM_OCCUPATIONS) occupations[code] = { names: [name], others: [] };
for (const [name, code] of TECH_NAMES) {
  const entry = occupations[code];
  if (entry && !entry.names.includes(name)) entry.others.unshift(name);
}
for (const entry of Object.values(occupations)) entry.others = entry.others.slice(0, OTHERS * 2);

const titles = rowsOf<{ title: string }>(
  await (
    await openLocalDb()
  ).execute(sql`select t.text as title from titles t order by md5(t.text) limit ${SAMPLE}`),
);
const sample = [...new Set(titles.map((row) => titleVectorKey(row.title)))];
writeFileSync(out, JSON.stringify({ occupations, sample }));
console.log(`Wrote ${Object.keys(occupations).length} occupations and ${sample.length} titles`);
process.exit(0);
