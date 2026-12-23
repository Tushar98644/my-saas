import type { MeResponse } from "@/lib/api/types";
import { type KindGroup, namesOfKinds, type WorkKind } from "@/features/board/lib/kinds";
import type { BoardLevel, EmploymentType, Seniority } from "@/features/jobs/lib/types";
import type { Region } from "@/features/jobs/lib/files/regions";

// The public board's shapes, as GET /api/board returns them. Apply links and whole posts are never here.
export type Workplace = "remote" | "hybrid" | "onsite";
export type Posted = "any" | "24h" | "7d" | "30d";

// ote: on-target earnings (base plus commission), not a salary.
export type BoardPay = {
  min: number;
  max: number;
  currency: string;
  period: string;
  ote?: boolean;
  // Only the least is known: "From $20 an hour".
  from?: boolean;
};

export type BoardJob = {
  id: string;
  title: string;
  company: string;
  companySlug: string | null;
  // The address of its company's logo, when its website gives one.
  logo: string | null;
  place: string;
  country: string | null;
  workplace: Workplace | null;
  level: Seniority | null;
  type: EmploymentType | null;
  pay: BoardPay | null;
  postedAt: string;
  skills: string[];
  isNew: boolean;
  visa: boolean;
  // The same job posted in this many other places, shown as this one row ("+3 places").
  places?: number;
  // Posted `posts` times (7+ days apart) since `since`, or (posts 1) open since `since` for 30+ days.
  history?: { posts: number; since: string };
  // Its pay against the median for its role, level and currency (pct: +12 is 12% above), from n jobs.
  usual?: { pct: number; role: string; n: number };
  // Its description's first lines, as anyone may read them, and whether there is more (openingLines). Empty and not cut:
  // it has no description. Absent: ask for them.
  first?: [text: string, cut: boolean];
};

// Whether opening a job asks for its description: not when it has none, nor for a visitor whose lines came with it.
export const asksPost = ({ first }: BoardJob, signedIn: boolean) =>
  !first || (signedIn && (first[0] !== "" || first[1]));

// GET /api/board/fit: how well the jobs on a page fit the signed-in person's resume.
export type BoardFit = {
  id: string;
  score: number;
  label: "strong" | "good" | "stretch" | null;
  reason: string;
  found: string[];
  missing: string[];
  notes: string[];
};
// locked (Free): only the day's best matches have a fit; the others' scores are never sent.
export type BoardFitResponse = {
  hasResume: boolean;
  locked: boolean;
  fits: BoardFit[];
  // The ids of the jobs they saved.
  saved?: string[];
  // Pro, asked with &founders=<company>: its founders.
  founders?: CompanyFounders;
};
// The same with GET /api/me's answer beside it.
export type BoardFitAndMe = { fit: BoardFitResponse | null; me: MeResponse };
// ?best=1: the person's best matches over every open job. more: how many further ones Pro shows.
export type BoardBestResponse = BoardFitResponse & {
  jobs: BoardJob[];
  page: number;
  pages: number;
  more: number;
  // A Pro search by fit: the jobs in it, and how many of them (the closest) are listed in order.
  search?: { total: number; ranked: number };
};

export type BoardFacets = {
  posted: Record<Posted, number>;
  level: Partial<Record<BoardLevel, number>>;
  workplace: Record<Workplace, number>;
  region: Partial<Record<Region, number>>;
  pay: number;
  visa: number;
  // Optional: answers cached before these facets existed lack them.
  type?: Partial<Record<EmploymentType, number>>;
  startup?: number;
  // Up to 30 countries, most jobs first (ISO codes).
  country?: { code: string; n: number }[];
  role?: Partial<Record<WorkKind, number>>;
};

// The filters an empty answer may offer to remove (BoardResponse.relax).
type RelaxFilter =
  | "where"
  | "posted"
  | "level"
  | "workplace"
  | "region"
  | "pay"
  | "visa"
  | "type"
  | "startup"
  | "country"
  | "role";

export type BoardResponse = {
  total: number;
  page: number;
  pages: number;
  updatedAt: string;
  newToday: number;
  countries: number;
  companies: number;
  facets: BoardFacets;
  topCompanies?: { name: string; slug: string | null; logo: string | null; count: number }[];
  payByLevel?: Partial<Record<Seniority, { median: number; currency: string; n: number }>>;
  jobs: BoardJob[];
  // Few jobs for a role query: jobs in roles close to it; `role` is the occupation the query reads as.
  related?: { role: string; jobs: BoardJob[] };
  // Few or no jobs and a word that looks misspelled: the search with it corrected, which has jobs.
  didYouMean?: string;
  // `q` named a role and a place ("nurse london") and no `where` was given: what it was read as. `where` goes into
  // the `where` param as it is ("London, UK", "Remote"); to drop the place, search q = `what` alone.
  understood?: { what: string; where: string };
  // No jobs: the single filters whose removal gives some, most jobs first, at most 3.
  relax?: { filter: RelaxFilter; count: number }[];
};

// GET /api/board/suggest: what a search box offers while typing. `value` goes into `q` (field "what") or `where`
// (field "where") as it is, and `count` is how many jobs that search gives. An empty `q` gives the popular ones.
export type SuggestField = "what" | "where";
export type SuggestKind = "role" | "company" | "city" | "country" | "remote";
export type SuggestItem = {
  kind: SuggestKind;
  label: string;
  value: string;
  count: number;
  // Roles only: the typical yearly pay the salaries page gives for this search, when enough of its jobs post pay.
  pay?: { median: number; currency: string; n: number };
};
export type SuggestResponse = { items: SuggestItem[] };
const SUGGEST_MAX_Q = 60;

// The address of one suggestion request, in the form the CDN keeps (any other form costs a redirect).
export function suggestUrl(field: SuggestField, q: string): string {
  const typed = q.toLowerCase().replace(/\s+/g, " ").trim().slice(0, SUGGEST_MAX_Q).trim();
  const params = new URLSearchParams(typed ? { field, q: typed } : { field });
  return `/api/board/suggest?${params}`;
}

// GET /api/board/[id]/more: at most 4 each, never the job itself.
export type BoardMore = { similar: BoardJob[]; company: BoardJob[] };

export type BoardQuery = {
  q: string;
  where: string;
  posted: Posted;
  level: BoardLevel[];
  workplace: Workplace[];
  region: Region[];
  pay: boolean;
  visa: boolean;
  sort: "new" | "pay";
  page: number;
  // One company's jobs (its slug), from a company page.
  company: string;
  // A city's page asks for the longer list of companies hiring.
  companies?: boolean;
  // Job types, startups only, and countries (ISO codes, e.g. "US").
  type?: EmploymentType[];
  startup?: boolean;
  country?: string[];
  // Kinds of role (WORK_KINDS).
  role?: WorkKind[];
  // The job open on the page (its public id), for a link to it.
  job?: string;
};

export const EMPTY_QUERY: BoardQuery = {
  q: "",
  where: "",
  posted: "any",
  level: [],
  workplace: [],
  region: [],
  pay: false,
  visa: false,
  sort: "new",
  page: 1,
  company: "",
};

// Every name queryParams() may write but the job's own: what a page's address holds besides is not the search's.
export const SEARCH_KEYS = [
  "q",
  "where",
  "posted",
  "level",
  "workplace",
  "region",
  "pay",
  "visa",
  "sort",
  "page",
  "company",
  "companies",
  "type",
  "startup",
  "role",
  "country",
] as const;

// The query as URL params, sorted and without defaults, so equal queries share one CDN entry.
export function queryParams(query: BoardQuery): string {
  const out: [string, string][] = [];
  if (query.q.trim()) out.push(["q", query.q.trim().toLowerCase()]);
  if (query.where.trim()) out.push(["where", query.where.trim().toLowerCase()]);
  if (query.posted !== "any") out.push(["posted", query.posted]);
  if (query.level.length) out.push(["level", [...query.level].sort().join(",")]);
  if (query.workplace.length) out.push(["workplace", [...query.workplace].sort().join(",")]);
  if (query.region.length) out.push(["region", [...query.region].sort().join(",")]);
  if (query.pay) out.push(["pay", "1"]);
  if (query.visa) out.push(["visa", "1"]);
  if (query.sort !== "new") out.push(["sort", query.sort]);
  if (query.page > 1) out.push(["page", String(query.page)]);
  if (query.company) out.push(["company", query.company]);
  if (query.companies) out.push(["companies", "1"]);
  if (query.type?.length) out.push(["type", [...new Set(query.type)].sort().join(",")]);
  if (query.startup) out.push(["startup", "1"]);
  if (query.role?.length) out.push(["role", namesOfKinds([...new Set(query.role)]).join(",")]);
  const countries = [...new Set((query.country ?? []).map((code) => code.trim().toUpperCase()))]
    .filter(Boolean)
    .sort();
  if (countries.length) out.push(["country", countries.join(",")]);
  if (query.job?.trim()) out.push(["job", query.job.trim().toLowerCase()]);
  out.sort(([a], [b]) => a.localeCompare(b));
  return new URLSearchParams(out).toString();
}

export type CompanySummary = {
  slug: string;
  name: string;
  logo?: string | null;
  jobs: number;
  newThisWeek: number;
  countries: number;
  topPlaces: string[];
  levels: Partial<Record<Seniority, number>>;
  remoteShare: number;
  latestPostedAt: string;
  roles?: WorkKind[];
  pay?: { currency: string; median: number } | null;
  startup?: boolean;
};

// The Companies page's search (GET /api/board/companies): a company is listed when one open job of it passes all.
export type CompanySize = "1-10" | "11-50" | "51-200" | "201";
export type CompaniesQuery = {
  q: string;
  role: WorkKind[];
  workplace: Workplace[];
  country: string[];
  level: Seniority[];
  type: EmploymentType[];
  size: CompanySize[];
  week: boolean;
  startup: boolean;
  pay: boolean;
  visa: boolean;
  sort: "jobs" | "new" | "pay" | "name";
};
export type CompanyFacets = {
  role: Partial<Record<WorkKind, number>>;
  // Left out by an answer written before 24 December 2026.
  roleGroup?: Record<KindGroup, number>;
  workplace: Record<Workplace, number>;
  country: { code: string; n: number }[];
  level: Partial<Record<Seniority, number>>;
  type: Partial<Record<EmploymentType, number>>;
  size: Record<CompanySize, number>;
  week: number;
  startup: number;
  pay: number;
  visa: number;
};

export type CompaniesResponse = {
  total: number;
  page: number;
  pages: number;
  companies: CompanySummary[];
  facets?: CompanyFacets;
};

export type CompanyDetail = {
  slug: string;
  name: string;
  logo?: string | null;
  jobs: number;
  newThisWeek: number;
  countries: number;
  places: { name: string; country: string; count: number }[];
  levels: Partial<Record<Seniority, number>>;
  workplaces: Partial<Record<Workplace, number>>;
  postedByDay: number[];
  similar: { slug: string; name: string; logo?: string | null; jobs: number }[];
  // Optional: answers cached before these existed lack them.
  new30?: number;
  placesAre?: "cities" | "countries";
  remoteShare?: number;
  pay?: { currency: string; n: number; median: number; p25: number; p75: number } | null;
  about?: {
    summary?: string;
    website?: string;
    founded?: number;
    hq?: string;
    industry?: string;
    size?: string;
  };
  // How many founders we know; their names come from /founders, for Pro only.
  founders?: { locked: true; count: number };
};

export type CompanyFounders =
  | { locked: true; count: number }
  | { locked: false; people: { name: string; role: string; profile?: string }[] };

// GET /api/board/salaries: what the matching jobs pay (the Salaries page).
export type { SalariesResponse } from "@/features/board/lib/salaries";

// GET /api/board/places: where the matching jobs are, city by city (the Map page).
export type { PlaceCity, PlaceCountry, PlacesResponse } from "@/features/board/lib/places";
