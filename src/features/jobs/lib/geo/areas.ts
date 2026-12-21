import "server-only";
import { AREA_CODES, AREA_NAMES } from "./area-names";
import { cityKey } from "./cities";
import data from "./areas.json";

// GeoNames' first-level regions (states, provinces, nations) that a listed city is in (CC BY 4.0), the most people first (scripts/assets/geo-areas.ts).
export type Area = { country: string; admin: string; name: string };

type Row = { area: Area; ascii: string; keys: string[]; codes: string[] };
type Table = { rows: Row[]; byKey: Map<string, Row> };

let table: Table | null = null;

function codesOf(country: string, admin: string): string[] {
  const own = country === "US" && /^[A-Z]{2}$/.test(admin) ? [admin] : [];
  return [...own, ...(AREA_CODES[`${country}.${admin}`] ?? [])];
}

function load(): Table {
  if (table) return table;
  const rows: Row[] = [];
  const byKey = new Map<string, Row>();
  for (const line of data.rows.split("\n")) {
    const [country = "", admin = "", name = "", ascii = ""] = line.split("|");
    const area = { country, admin, name: name || ascii };
    const local = AREA_NAMES[`${country}.${admin}`] ?? [];
    const keys = [...new Set([area.name, ascii, ...local].map(cityKey).filter(Boolean))];
    const row = { area, ascii, keys, codes: codesOf(country, admin) };
    rows.push(row);
    byKey.set(`${country}.${admin}`, row);
  }
  table = { rows, byKey };
  return table;
}

export const areaOf = (country: string, admin: string): Area | null =>
  load().byKey.get(`${country}.${admin}`)?.area ?? null;

// Regions whose short form is what was typed ("tx", "nsw"), then those whose name, in English or locally, starts with it; the most people first.
export function searchAreas(query: string, limit: number): Area[] {
  const key = cityKey(query);
  if (key.length < 2) return [];
  const { rows } = load();
  const code = key.toUpperCase();
  const exact = rows.filter((row) => row.codes.includes(code));
  const named = rows.filter(
    (row) =>
      !exact.includes(row) && row.keys.some((name) => name === key || name.startsWith(`${key} `)),
  );
  const started = rows.filter(
    (row) =>
      !exact.includes(row) && !named.includes(row) && row.keys.some((name) => name.startsWith(key)),
  );
  return [...exact, ...named, ...started].slice(0, limit).map((row) => row.area);
}

// Regular expressions, the same in Postgres and in JavaScript, for a job's location that names a region but no city.
export type AreaText = {
  country: string;
  // Any of its names, as a word, any case.
  names: string;
  // Its short forms in capitals after a comma, dash, slash or bracket, or last ("Remote, TX"); null when it has none.
  codes: string | null;
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LETTER = "A-Za-zÀ-ɏ";

export function areaText(country: string, admin: string): AreaText | null {
  const row = load().byKey.get(`${country}.${admin}`);
  if (!row) return null;
  const names = [
    ...new Set(
      [row.area.name, row.ascii, ...(AREA_NAMES[`${country}.${admin}`] ?? [])].filter(Boolean),
    ),
  ];
  const codes = row.codes.map(escape).join("|");
  return {
    country,
    names: `(^|[^${LETTER}])(${names.map(escape).join("|")})([^${LETTER}]|$)`,
    codes: codes ? `(^|[,/(–-])\\s*(${codes})([^A-Za-z]|$)|\\s(${codes})$` : null,
  };
}

// The JavaScript side of areaText, for a row already read.
export function namesArea(text: AreaText): (row: { location: string; places: string }) => boolean {
  const names = new RegExp(text.names, "i");
  const codes = text.codes ? new RegExp(text.codes) : null;
  return (row) =>
    ` ${row.places} `.includes(` ${text.country} `) &&
    (names.test(row.location) || (codes?.test(row.location) ?? false));
}
