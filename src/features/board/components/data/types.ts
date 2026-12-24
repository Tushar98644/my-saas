import type { MeResponse } from "@/lib/api/types";
import type { BoardJob, BoardResponse as SentResponse } from "@/features/board/lib/board";
import type * as Sent from "@/features/board/lib/companies";
import type * as Fit from "@/features/board/lib/fit";
import { namesOfKinds, type WorkKind } from "@/features/board/lib/kinds";
import type { BoardQuery, CompanySize, SuggestField, Workplace } from "@/features/board/lib/query";
import type { BoardFacets as SentFacets } from "@/features/board/lib/search";
import type { SuggestItem } from "@/features/board/lib/suggest-match";
import type {
  CompanyAbout,
  LockedFounders,
  OpenFounders,
} from "@/features/companies/lib/facts/types";
import type { EmploymentType, Seniority } from "@/features/jobs/lib/types";

// As the API returns them. Apply links and whole posts are never here.
export type { BoardJob } from "@/features/board/lib/board";
export type { BoardFit } from "@/features/board/lib/fit";
export type { BoardMore } from "@/features/board/lib/more";
export type { BoardPay } from "@/features/board/lib/pay";
export type { PlaceCity, PlaceCountry, PlacesResponse } from "@/features/board/lib/places";
export type {
  BoardQuery,
  CompanySize,
  Posted,
  SuggestField,
  Workplace,
} from "@/features/board/lib/query";
export type { SalariesResponse } from "@/features/board/lib/salaries";
export type { SuggestItem, SuggestKind } from "@/features/board/lib/suggest-match";

// What the server sends now, with K optional: answers cached before K existed lack it.
type Later<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export const asksPost = ({ first }: BoardJob, signedIn: boolean) =>
  !first || (signedIn && (first[0] !== "" || first[1]));

export type BoardFitResponse = Fit.BoardFitResponse & { founders?: CompanyFounders };
export type BoardFitAndMe = { fit: BoardFitResponse | null; me: MeResponse };
export type BoardBestResponse = BoardFitResponse & Fit.BoardBestResponse;

export type BoardFacets = Later<SentFacets, "type" | "startup" | "country" | "role">;
export type BoardResponse = Omit<Later<SentResponse, "topCompanies" | "payByLevel">, "facets"> & {
  facets: BoardFacets;
};

export type SuggestResponse = { items: SuggestItem[] };
const SUGGEST_MAX_Q = 60;

// In the form the CDN keeps: any other form costs a redirect.
export function suggestUrl(field: SuggestField, q: string): string {
  const typed = q.toLowerCase().replace(/\s+/g, " ").trim().slice(0, SUGGEST_MAX_Q).trim();
  const params = new URLSearchParams(typed ? { field, q: typed } : { field });
  return `/api/board/suggest?${params}`;
}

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

export type CompanySummary = Later<Sent.CompanySummary, "logo" | "roles" | "pay" | "startup">;
export type CompanyFacets = Later<Sent.CompanyFacets, "roleGroup">;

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

export type CompaniesResponse = {
  total: number;
  page: number;
  pages: number;
  companies: CompanySummary[];
  facets?: CompanyFacets;
};

export type CompanyDetail = {
  slug: string;
  page?: true;
  name: string;
  logo?: string | null;
  jobs: number;
  newThisWeek: number;
  countries: number;
  places: { name: string; country: string; count: number }[];
  levels: Partial<Record<Seniority, number>>;
  workplaces: Partial<Record<Workplace, number>>;
  postedByDay: number[];
  similar: { slug: string; page?: true; name: string; logo?: string | null; jobs: number }[];
  new30?: number;
  placesAre?: "cities" | "countries";
  remoteShare?: number;
  pay?: { currency: string; n: number; median: number; p25: number; p75: number } | null;
  about?: CompanyAbout;
  founders?: LockedFounders;
};

export type CompanyFounders = LockedFounders | OpenFounders;
