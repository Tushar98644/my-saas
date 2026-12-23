import { z } from "zod";
import { REGIONS, type Region } from "@/features/jobs/lib/files/regions";
import { PAY_CURRENCIES } from "@/features/jobs/lib/facts/pay";
import { isSlug } from "@/features/jobs/lib/companies/public-pages";
import { isCountryCode } from "@/features/eligibility/lib/places";
import {
  BOARD_LEVELS,
  EMPLOYMENT_TYPES,
  SENIORITIES,
  type BoardLevel,
  type EmploymentType,
  type Seniority,
} from "@/features/jobs/lib/types";
import { kindsNamed, namesOfKinds, WORK_KINDS, type WorkKind } from "./kinds";

// The public job board's query (GET /api/board): read from the URL, checked, and written back in one canonical form
// (sorted keys, sorted lists, no defaults, lowercased text) so equal queries share one CDN entry.

export const BOARD_PAGE_SIZE = 20;
export const BOARD_MAX_PAGE = 500;
const MAX_Q = 100;
const MAX_WHERE = 80;
const MAX_SLUG = 80;

export const POSTED = ["any", "24h", "7d", "30d"] as const;
export type Posted = (typeof POSTED)[number];
export const WORKPLACES = ["remote", "hybrid", "onsite"] as const;
export type Workplace = (typeof WORKPLACES)[number];
export const SORTS = ["new", "pay"] as const;

export type BoardQuery = {
  q: string;
  where: string;
  // One company's jobs only: its slug (BoardJob.companySlug), "" for every company.
  company: string;
  posted: Posted;
  level: BoardLevel[];
  workplace: Workplace[];
  region: Region[];
  pay: boolean;
  visa: boolean;
  sort: (typeof SORTS)[number];
  page: number;
  // The longer list of companies hiring (a city's page), in place of the top few.
  companies?: boolean;
  // Job types (from the post's own field), startups' boards only, and countries (ISO codes, the job's one country).
  type?: EmploymentType[];
  startup?: boolean;
  country?: string[];
  // Kinds of role (the family each job's title reads as).
  role?: WorkKind[];
  // The job open on the page (its public id, ?job=): only the page reads it; the answer is the same without it.
  job?: string;
};

const KNOWN = [
  "q",
  "where",
  "company",
  "posted",
  "level",
  "workplace",
  "region",
  "pay",
  "visa",
  "sort",
  "page",
  "companies",
  "type",
  "startup",
  "country",
  "role",
  "job",
];

const MAX_COUNTRIES = 30;
// A public job id (codes.ts publicJobId): the UUID shape.
const JOB_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const text = (max: number) =>
  z
    .string()
    .max(max)
    .transform((value) => value.trim().toLowerCase());

// A comma list of one enum's values, each once, sorted.
const list = <T extends string>(
  values: readonly [T, ...T[]],
  named = (parts: string[]): string[] => parts,
) =>
  z
    .string()
    .transform((value) =>
      named(
        value
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean),
      ),
    )
    .pipe(z.array(z.enum(values)).max(values.length))
    .transform((items) => [...new Set(items)].sort());

const slug = text(MAX_SLUG).refine((value) => value === "" || isSlug(value));

const flag = z
  .enum(["1", "0", "true", "false"])
  .transform((value) => value === "1" || value === "true");

const Schema = z.object({
  q: text(MAX_Q).default(""),
  where: text(MAX_WHERE).default(""),
  company: slug.default(""),
  posted: z.enum(POSTED).default("any"),
  level: list(BOARD_LEVELS as unknown as [BoardLevel, ...BoardLevel[]]).default([]),
  workplace: list(WORKPLACES as unknown as [Workplace, ...Workplace[]]).default([]),
  region: list(REGIONS as unknown as [Region, ...Region[]]).default([]),
  pay: flag.default(false),
  visa: flag.default(false),
  sort: z.enum(SORTS).default("new"),
  page: z
    .string()
    .regex(/^\d{1,4}$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(BOARD_MAX_PAGE))
    .default(1),
  companies: flag.default(false),
  type: list(EMPLOYMENT_TYPES as unknown as [EmploymentType, ...EmploymentType[]]).default([]),
  startup: flag.default(false),
  country: z
    .string()
    .transform((value) =>
      value
        .split(",")
        .map((part) => part.trim().toUpperCase())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().refine((code) => isCountryCode(code))).max(MAX_COUNTRIES))
    .transform((codes) => [...new Set(codes)].sort())
    .default([]),
  role: list(WORK_KINDS as unknown as [WorkKind, ...WorkKind[]], kindsNamed).default([]),
  job: text(36)
    .refine((value) => value === "" || JOB_ID.test(value))
    .default(""),
});

export type ParsedQuery = Parsed<BoardQuery>;

type Parsed<T> = { ok: true; query: T; canonical: string } | { ok: false; message: string };

// Each known key at most once, checked by the schema; unknown keys are dropped (the canonical form leaves them out).
function parseWith<T>(
  params: URLSearchParams,
  known: readonly string[],
  schema: z.ZodType<T>,
  canonical: (query: T) => string,
): Parsed<T> {
  const raw: Record<string, string> = {};
  for (const key of known) {
    const values = params.getAll(key);
    if (values.length > 1) return { ok: false, message: `Give ${key} once.` };
    if (values.length === 1) raw[key] = values[0]!;
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: `Bad ${issue?.path.join(".") || "query"}.` };
  }
  return { ok: true, query: parsed.data, canonical: canonical(parsed.data) };
}

export function parseBoardQuery(params: URLSearchParams): ParsedQuery {
  return parseWith(params, KNOWN, Schema as unknown as z.ZodType<BoardQuery>, canonicalQuery);
}

const sortedParams = (out: [string, string][]) => {
  out.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return new URLSearchParams(out).toString();
};

// The same string the board's client builds (src/features/board/components/data/types.ts queryParams).
export function canonicalQuery(query: BoardQuery): string {
  const out: [string, string][] = [];
  if (query.q) out.push(["q", query.q]);
  if (query.where) out.push(["where", query.where]);
  if (query.company) out.push(["company", query.company]);
  if (query.posted !== "any") out.push(["posted", query.posted]);
  if (query.level.length) out.push(["level", [...query.level].sort().join(",")]);
  if (query.workplace.length) out.push(["workplace", [...query.workplace].sort().join(",")]);
  if (query.region.length) out.push(["region", [...query.region].sort().join(",")]);
  if (query.pay) out.push(["pay", "1"]);
  if (query.visa) out.push(["visa", "1"]);
  if (query.sort !== "new") out.push(["sort", query.sort]);
  if (query.page > 1) out.push(["page", String(query.page)]);
  if (query.companies) out.push(["companies", "1"]);
  if (query.type?.length) out.push(["type", [...query.type].sort().join(",")]);
  if (query.startup) out.push(["startup", "1"]);
  if (query.country?.length) out.push(["country", [...query.country].sort().join(",")]);
  if (query.role?.length) out.push(["role", namesOfKinds(query.role).join(",")]);
  return sortedParams(out);
}

// ---- GET /api/board/suggest: what a search box offers while typing.

export const SUGGEST_FIELDS = ["what", "where"] as const;
export type SuggestField = (typeof SUGGEST_FIELDS)[number];
export const SUGGEST_MAX_Q = 60;
export type SuggestQuery = { field: SuggestField; q: string };

const SuggestSchema = z.object({
  field: z.enum(SUGGEST_FIELDS),
  q: z
    .string()
    .max(SUGGEST_MAX_Q)
    .transform((value) => value.toLowerCase().replace(/\s+/g, " ").trim())
    .default(""),
});

export function parseSuggestQuery(params: URLSearchParams): Parsed<SuggestQuery> {
  return parseWith(
    params,
    ["field", "q"],
    SuggestSchema as unknown as z.ZodType<SuggestQuery>,
    ({ field, q }) =>
      sortedParams([["field", field], ...(q ? [["q", q] as [string, string]] : [])]),
  );
}

// ---- GET /api/board/companies: companies with open jobs, by name words and region.

export const COMPANIES_PAGE_SIZE = 24;
export const COMPANIES_MAX_PAGE = 2000;
export const COMPANY_SORTS = ["jobs", "name", "new", "pay"] as const;
export type CompanySort = (typeof COMPANY_SORTS)[number];

// How many open jobs a company has, as ranges.
export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201"] as const;
export type CompanySize = (typeof COMPANY_SIZES)[number];

// The board's own job filters, asked of companies: one is listed when a single open job of it passes them all.
export type JobFilters = Required<
  Pick<
    BoardQuery,
    | "posted"
    | "level"
    | "workplace"
    | "region"
    | "pay"
    | "visa"
    | "type"
    | "startup"
    | "country"
    | "role"
  >
>;
export type CompaniesQuery = JobFilters & {
  q: string;
  size: CompanySize[];
  sort: CompanySort;
  page: number;
};

const CompaniesSchema = Schema.pick({
  q: true,
  posted: true,
  level: true,
  workplace: true,
  region: true,
  pay: true,
  visa: true,
  type: true,
  startup: true,
  country: true,
  role: true,
}).extend({
  size: list(COMPANY_SIZES).default([]),
  sort: z.enum(COMPANY_SORTS).default("jobs"),
  page: z
    .string()
    .regex(/^\d{1,4}$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(COMPANIES_MAX_PAGE))
    .default(1),
});

export function parseCompaniesQuery(params: URLSearchParams): Parsed<CompaniesQuery> {
  return parseWith(
    params,
    [
      "q",
      "posted",
      "level",
      "workplace",
      "region",
      "pay",
      "visa",
      "type",
      "startup",
      "country",
      "role",
      "size",
      "sort",
      "page",
    ],
    CompaniesSchema as unknown as z.ZodType<CompaniesQuery>,
    canonicalCompaniesQuery,
  );
}

export function canonicalCompaniesQuery(query: CompaniesQuery): string {
  const out: [string, string][] = [];
  if (query.q) out.push(["q", query.q]);
  if (query.posted !== "any") out.push(["posted", query.posted]);
  for (const key of ["level", "workplace", "region", "type", "country", "size"] as const)
    if (query[key].length) out.push([key, [...query[key]].sort().join(",")]);
  if (query.role.length) out.push(["role", namesOfKinds(query.role).join(",")]);
  for (const key of ["pay", "visa", "startup"] as const) if (query[key]) out.push([key, "1"]);
  if (query.sort !== "jobs") out.push(["sort", query.sort]);
  if (query.page > 1) out.push(["page", String(query.page)]);
  return sortedParams(out);
}

// ---- GET /api/board/places: where the open jobs are, by the same words and filters (the Map page).

export type PlacesQuery = JobFilters & { q: string };

const PLACES_KEYS = {
  q: true,
  posted: true,
  level: true,
  workplace: true,
  region: true,
  pay: true,
  visa: true,
  type: true,
  startup: true,
  country: true,
  role: true,
} as const;

export function parsePlacesQuery(params: URLSearchParams): Parsed<PlacesQuery> {
  return parseWith(
    params,
    Object.keys(PLACES_KEYS),
    Schema.pick(PLACES_KEYS) as unknown as z.ZodType<PlacesQuery>,
    (query) => canonicalCompaniesQuery({ ...query, size: [], sort: "jobs", page: 1 }),
  );
}

// ---- GET /api/board/salaries: pay over the board's jobs, by the same words, place, region and level filters.

export type SalariesQuery = {
  q: string;
  where: string;
  region: Region[];
  level: Seniority[];
  // One currency's jobs ("" for the one most matching jobs use).
  currency: string;
  // Every role and country, for an account.
  full: boolean;
};

const SalariesSchema = z.object({
  q: text(MAX_Q).default(""),
  where: text(MAX_WHERE).default(""),
  region: list(REGIONS as unknown as [Region, ...Region[]]).default([]),
  level: list(SENIORITIES as unknown as [Seniority, ...Seniority[]]).default([]),
  currency: z
    .string()
    .transform((value) => value.trim().toUpperCase())
    .pipe(z.enum(PAY_CURRENCIES))
    .optional()
    .transform((value) => value ?? ""),
  full: flag.default(false),
});

export function parseSalariesQuery(params: URLSearchParams): Parsed<SalariesQuery> {
  return parseWith(
    params,
    ["q", "where", "region", "level", "currency", "full"],
    SalariesSchema as unknown as z.ZodType<SalariesQuery>,
    canonicalSalariesQuery,
  );
}

export function canonicalSalariesQuery(query: SalariesQuery): string {
  const out: [string, string][] = [];
  if (query.q) out.push(["q", query.q]);
  if (query.where) out.push(["where", query.where]);
  if (query.region.length) out.push(["region", [...query.region].sort().join(",")]);
  if (query.level.length) out.push(["level", [...query.level].sort().join(",")]);
  if (query.currency) out.push(["currency", query.currency]);
  if (query.full) out.push(["full", "1"]);
  return sortedParams(out);
}
