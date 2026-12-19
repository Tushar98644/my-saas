import { WORK_KINDS } from "@/lib/board/kinds";
import { EMPLOYMENT_TYPES, SENIORITIES } from "@/lib/job-feed/types";
import type { Region } from "@/lib/job-files/regions";
import { EMPTY_QUERY, type BoardQuery, type Posted, type Workplace } from "./types";

// A search read back from the page's address. The pages themselves are static files, the same for every visitor, so the
// browser reads it, once, after the page is shown. Anything unknown is left out, as the API would refuse it.

export const POSTED: readonly Posted[] = ["any", "24h", "7d", "30d"];
export const WORKPLACES: readonly Workplace[] = ["remote", "hybrid", "onsite"];
export const REGIONS: readonly Region[] = [
  "north_america",
  "europe",
  "south_asia",
  "east_asia",
  "southeast_asia_oceania",
  "latam",
  "middle_east",
  "africa",
  "other",
];
const MAX_WORDS = 100;
const MAX_COUNTRIES = 20;

export function queryFromAddress(search: string): BoardQuery {
  const params = new URLSearchParams(search);
  const words = (key: string) => (params.get(key) ?? "").trim().slice(0, MAX_WORDS);
  const some = <T extends string>(key: string, known: readonly T[]): T[] => {
    const asked = new Set((params.get(key) ?? "").split(","));
    return known.filter((value) => asked.has(value));
  };
  const on = (key: string) => params.get(key) === "1";
  const page = Number(params.get("page"));
  const codes = (params.get("country") ?? "").toUpperCase().split(",");
  return {
    ...EMPTY_QUERY,
    q: words("q"),
    where: words("where"),
    posted: some("posted", POSTED)[0] ?? "any",
    level: some("level", SENIORITIES),
    workplace: some("workplace", WORKPLACES),
    region: some("region", REGIONS),
    type: some("type", EMPLOYMENT_TYPES),
    role: some("role", WORK_KINDS),
    country: [...new Set(codes.filter((code) => /^[A-Z]{2}$/.test(code)))].slice(0, MAX_COUNTRIES),
    startup: on("startup"),
    pay: on("pay"),
    visa: on("visa"),
    sort: params.get("sort") === "pay" ? "pay" : "new",
    page: Number.isInteger(page) && page > 0 && page <= 500 ? page : 1,
  };
}
