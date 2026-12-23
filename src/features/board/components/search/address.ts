import { kindsNamed, WORK_KINDS } from "@/features/board/lib/kinds";
import { BOARD_LEVELS, EMPLOYMENT_TYPES } from "@/features/jobs/lib/types";
import type { Region } from "@/features/jobs/lib/files/regions";
import {
  EMPTY_QUERY,
  queryParams,
  SEARCH_KEYS,
  type BoardQuery,
  type Posted,
  type Workplace,
} from "../data/types";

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
  "russia",
  "other",
];
const MAX_WORDS = 100;
const MAX_COUNTRIES = 20;

export function queryFromAddress(search: string): BoardQuery {
  const params = new URLSearchParams(search);
  const words = (key: string) => (params.get(key) ?? "").trim().slice(0, MAX_WORDS);
  const listed = (key: string) => (params.get(key) ?? "").split(",");
  const some = <T extends string>(key: string, known: readonly T[], asked = listed(key)): T[] =>
    known.filter((value) => asked.includes(value));
  const on = (key: string) => params.get(key) === "1";
  const page = Number(params.get("page"));
  const codes = (params.get("country") ?? "").toUpperCase().split(",");
  return {
    ...EMPTY_QUERY,
    q: words("q"),
    where: words("where"),
    posted: some("posted", POSTED)[0] ?? "any",
    level: some("level", BOARD_LEVELS),
    workplace: some("workplace", WORKPLACES),
    region: some("region", REGIONS),
    type: some("type", EMPLOYMENT_TYPES),
    role: some("role", WORK_KINDS, kindsNamed(listed("role"))),
    country: [...new Set(codes.filter((code) => /^[A-Z]{2}$/.test(code)))].slice(0, MAX_COUNTRIES),
    startup: on("startup"),
    pay: on("pay"),
    visa: on("visa"),
    sort: params.get("sort") === "pay" ? "pay" : "new",
    page: Number.isInteger(page) && page > 0 && page <= 500 ? page : 1,
  };
}

export const jobFromAddress = () => new URLSearchParams(window.location.search).get("job");

// push: a step of its own, so Back closes the job.
export function setJobInAddress(id: string | null, push = false) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("job", id);
  else url.searchParams.delete("job");
  if (push) window.history.pushState(window.history.state, "", url);
  else window.history.replaceState(window.history.state, "", url);
}

// One of the page's own marks (?alert=1, ?saved=1, ?pro=week), read once: what it said, and gone from the address.
export function takeFromAddress(name: string): string | null {
  const url = new URL(window.location.href);
  const value = url.searchParams.get(name);
  if (value === null) return null;
  url.searchParams.delete(name);
  window.history.replaceState(window.history.state, "", url);
  return value;
}

// The search and its filters, written into the address: a company page and Back, a reload or a shared link keep them.
// Whatever else is there (?alert=, a campaign's utm_ tags) stays for the ones who read it.
export function setSearchInAddress(query: BoardQuery) {
  const url = new URL(window.location.href);
  for (const key of SEARCH_KEYS) url.searchParams.delete(key);
  const rest = [...url.searchParams];
  const next = new URLSearchParams(queryParams({ ...query, job: undefined }));
  for (const [key, value] of rest) next.append(key, value);
  url.search = next.toString();
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
}
