// bun scripts/assets/geo-areas.ts --in <folder>/admin1CodesASCII.txt (from GeoNames; docs/third-party-notices.md, "City data"). Run after geo-cities.ts.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const CITIES = path.join(process.cwd(), "src/features/jobs/lib/geo/cities.json");
const OUT = path.join(process.cwd(), "src/features/jobs/lib/geo/areas.json");

function flag(name: string): string {
  const index = process.argv.indexOf(name);
  const value = index === -1 ? undefined : process.argv[index + 1];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

const clean = (value: string) => value.replace(/[|\n\r\t]/g, " ").trim();

// Only the regions a listed city is in, the most people first.
const people = new Map<string, number>();
const cities = JSON.parse(readFileSync(CITIES, "utf8")) as { rows: string };
for (const row of cities.rows.split("\n")) {
  const [, , , country, admin, , , pop] = row.split("|");
  if (!country || !admin) continue;
  const key = `${country}.${admin}`;
  people.set(key, (people.get(key) ?? 0) + (Number(pop) || 0));
}

type Area = { country: string; admin: string; name: string; ascii: string; pop: number };
const areas: Area[] = [];
for (const line of readFileSync(flag("--in"), "utf8").split("\n")) {
  const [key, name, ascii] = line.split("\t");
  if (!key || !name) continue;
  const pop = people.get(key);
  const dot = key.indexOf(".");
  if (pop === undefined || dot !== 2) continue;
  areas.push({
    country: key.slice(0, 2),
    admin: key.slice(3),
    name: clean(name),
    ascii: clean(ascii ?? "") || clean(name),
    pop,
  });
}
areas.sort((a, b) => b.pop - a.pop || a.country.localeCompare(b.country));

const rows = areas.map((area) =>
  [area.country, area.admin, area.name === area.ascii ? "" : area.name, area.ascii].join("|"),
);
const data = {
  source: "GeoNames admin1CodesASCII, CC BY 4.0, https://www.geonames.org/",
  columns: "country|admin1|name|ascii",
  rows: rows.join("\n"),
};
writeFileSync(OUT, `${JSON.stringify(data)}\n`);
console.log(`${areas.length} regions, ${(JSON.stringify(data).length / 1024).toFixed(0)} KB`);
