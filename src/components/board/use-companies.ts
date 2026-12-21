"use client";

import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { useAppQueryClient } from "@/lib/queries/client";
import { answerQuery, companyQuery, foundersQuery } from "./queries";
import type { CompaniesQuery, CompaniesResponse, CompanyDetail } from "./types";
import { useSettledValue } from "./use-settled";
import { useViewer } from "./use-viewer";

export const NO_FILTERS = {
  role: [],
  workplace: [],
  country: [],
  level: [],
  type: [],
  size: [],
  week: false,
  startup: false,
  pay: false,
  visa: false,
} satisfies Partial<CompaniesQuery>;
export const ALL_COMPANIES: CompaniesQuery = { q: "", sort: "jobs", ...NO_FILTERS };

const LISTS = ["role", "workplace", "country", "level", "type", "size"] as const;
const FLAGS = ["startup", "pay", "visa"] as const;

// The address the API and the page share, in the API's one canonical order.
export function companiesParams(query: CompaniesQuery, page = 1): string {
  const out: [string, string][] = [];
  const q = query.q.trim().toLowerCase();
  if (q) out.push(["q", q]);
  for (const key of LISTS) if (query[key].length) out.push([key, [...query[key]].sort().join(",")]);
  for (const key of FLAGS) if (query[key]) out.push([key, "1"]);
  if (query.week) out.push(["posted", "7d"]);
  if (query.sort !== "jobs") out.push(["sort", query.sort]);
  if (page > 1) out.push(["page", String(page)]);
  return new URLSearchParams(out.sort(([a], [b]) => (a < b ? -1 : 1))).toString();
}

// The page's address read back. The API refuses a value it doesn't know, so only known shapes pass.
export function companiesFrom(search: string): CompaniesQuery {
  const params = new URLSearchParams(search);
  const list = <T extends string>(key: string) =>
    (params.get(key) ?? "").split(",").filter((value) => /^[\w-]{1,20}$/.test(value)) as T[];
  const sort = params.get("sort");
  return {
    q: (params.get("q") ?? "").slice(0, 100),
    role: list("role"),
    workplace: list("workplace"),
    country: list("country"),
    level: list("level"),
    type: list("type"),
    size: list("size"),
    week: params.get("posted") === "7d",
    startup: params.get("startup") === "1",
    pay: params.get("pay") === "1",
    visa: params.get("visa") === "1",
    sort: sort === "new" || sort === "pay" || sort === "name" ? sort : "jobs",
  };
}

// The page of the list an address asks for.
export function companiesPageFrom(search: string): number {
  const page = Number(new URLSearchParams(search).get("page"));
  return Number.isInteger(page) && page > 0 && page <= 2_000 ? page : 1;
}

// Typing asks once it rests this long.
const WAIT_MS = 150;

const listQuery = (params: string, fixture: boolean) =>
  queryOptions({
    ...answerQuery<CompaniesResponse>("companies", params),
    ...(fixture && process.env.NODE_ENV !== "production"
      ? {
          queryFn: async (): Promise<CompaniesResponse> => {
            const { devCompanies } = await import("./dev-fixture");
            const query = companiesFrom(params);
            return devCompanies(query.q, query.sort === "name" ? "name" : "jobs");
          },
        }
      : {}),
  });

// The companies list. Only page 1 has the filters' counts, so another page reads them from there. `query` null: the
// page's address is still being read. `initial` is the plain page's list.
export function useCompanies(
  fixture: boolean,
  query: CompaniesQuery | null,
  page = 1,
  initial: CompaniesResponse | null = null,
) {
  const client = useAppQueryClient();
  const params = query && companiesParams(query, page);
  const settled = useSettledValue(params, page > 1 ? 0 : WAIT_MS);
  const asked = settled ?? "";
  const answer = useQuery(
    {
      ...listQuery(asked, fixture),
      enabled: settled !== null,
      placeholderData: keepPreviousData,
      initialData: () => (asked === "" && initial && !fixture ? initial : undefined),
    },
    client,
  );
  const first = useQuery(
    {
      ...listQuery(query ? companiesParams(query) : "", fixture),
      enabled: query !== null && page > 1,
      placeholderData: keepPreviousData,
    },
    client,
  );
  const list = answer.data;
  return {
    data: list ? { ...list, facets: list.facets ?? first.data?.facets } : null,
    failed: answer.isError && !list,
    loading:
      params !== null &&
      (params !== asked || (!answer.isError && (!list || answer.isPlaceholderData))),
  };
}

// One company's summary; null while loading, "missing" when there is no such company, "failed" when it didn't load.
export function useCompany(
  fixture: boolean,
  slug: string,
): CompanyDetail | "missing" | "failed" | null {
  const { data, isError } = useQuery(companyQuery(slug, fixture), useAppQueryClient());
  if (data === null) return "missing";
  return data ?? (isError ? "failed" : null);
}

// A company's founders for a Pro account, read only when there are some; null for everyone else and while loading.
export function useFounders(fixture: boolean, slug: string, some: boolean) {
  const { user, pro } = useViewer();
  const { data } = useQuery(
    { ...foundersQuery(user?.id ?? "", slug, fixture), enabled: pro && some },
    useAppQueryClient(),
  );
  return pro && some && data && !data.locked ? data.people : null;
}
