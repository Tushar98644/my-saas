import type { MeResponse } from "@/lib/api/types";
import { type KindGroup, namesOfKinds, type WorkKind } from "@/features/board/lib/kinds";
import type { BoardLevel, EmploymentType, Seniority } from "@/features/jobs/lib/types";
import type { Region } from "@/features/jobs/lib/files/regions";

// As GET /api/board returns them. Apply links and whole posts are never here.
export type Workplace = "remote" | "hybrid" | "onsite";
export type Posted = "any" | "24h" | "7d" | "30d";

// ote: on-target earnings (base plus commission), not a salary.
export type BoardPay = {
  min: number;
  max: number;
  currency: string;
  period: string;
  ote?: boolean;
  from?: boolean;
};

export type BoardJob = {
  id: string;
  title: string;
  company: string;
  companySlug: string | null;
  companyPage?: true;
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
  places?: number;
  history?: { posts: number; since: string };
  usual?: { pct: number; role: string; n: number };
  // Empty and not cut: it has no description. Absent: ask for them.
  first?: [text: string, cut: boolean];
};

export const asksPost = ({ first }: BoardJob, signedIn: boolean) =>
  !first || (signedIn && (first[0] !== "" || first[1]));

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
  saved?: string[];
  founders?: CompanyFounders;
};
export type BoardFitAndMe = { fit: BoardFitResponse | null; me: MeResponse };
export type BoardBestResponse = BoardFitResponse & {
  jobs: BoardJob[];
  page: number;
  pages: number;
  more: number;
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
  country?: { code: string; n: number }[];
  role?: Partial<Record<WorkKind, number>>;
};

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
  topCompanies?: {
    name: string;
    slug: string | null;
    page?: true;
    logo: string | null;
    count: number;
  }[];
  payByLevel?: Partial<Record<Seniority, { median: number; currency: string; n: number }>>;
  jobs: BoardJob[];
  related?: { role: string; jobs: BoardJob[] };
  didYouMean?: string;
  understood?: { what: string; where: string };
  relax?: { filter: RelaxFilter; count: number }[];
};

export type SuggestField = "what" | "where";
export type SuggestKind = "role" | "company" | "city" | "country" | "remote";
export type SuggestItem = {
  kind: SuggestKind;
  label: string;
  value: string;
  count: number;
  pay?: { median: number; currency: string; n: number };
};
export type SuggestResponse = { items: SuggestItem[] };
const SUGGEST_MAX_Q = 60;

// In the form the CDN keeps: any other form costs a redirect.
export function suggestUrl(field: SuggestField, q: string): string {
  const typed = q.toLowerCase().replace(/\s+/g, " ").trim().slice(0, SUGGEST_MAX_Q).trim();
  const params = new URLSearchParams(typed ? { field, q: typed } : { field });
  return `/api/board/suggest?${params}`;
}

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
  company: string;
  companies?: boolean;
  type?: EmploymentType[];
  startup?: boolean;
  country?: string[];
  role?: WorkKind[];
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

export type CompanySummary = {
  slug: string;
  page?: true;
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
  about?: {
    summary?: string;
    website?: string;
    founded?: number;
    hq?: string;
    industry?: string;
    size?: string;
  };
  founders?: { locked: true; count: number };
};

export type CompanyFounders =
  | { locked: true; count: number }
  | { locked: false; people: { name: string; role: string; profile?: string }[] };

export type { SalariesResponse } from "@/features/board/lib/salaries";

export type { PlaceCity, PlaceCountry, PlacesResponse } from "@/features/board/lib/places";
