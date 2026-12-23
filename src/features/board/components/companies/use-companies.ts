"use client";

import { isApiError } from "@/lib/api/client";
import { refusedWith } from "../data/ask";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { kindsNamed, namesOfKinds, type WorkKind } from "@/features/board/lib/kinds";
import { useAppQueryClient } from "@/lib/queries/client";
import { answerQuery, companyQuery, foundersQuery } from "../data/queries";
import type { CompaniesQuery, CompaniesResponse, CompanyDetail } from "../data/types";
import { useSettledValue } from "../search/use-settled";
import { useViewer } from "../search/use-viewer";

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
  for (const key of LISTS)
    if (query[key].length)
      out.push([
        key,
        (key === "role" ? namesOfKinds(query.role) : [...query[key]].sort()).join(","),
      ]);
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
    role: kindsNamed(list("role")) as WorkKind[],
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

// The companies list. The number beside each filter is its own, of the name searched for and whatever else is on
// (search/use-own-counts.ts): the counts of page 1 without filters. `query` null: the page's address is still being
// read. `initial` is the plain page's list.
export function useCompanies(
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
      ...answerQuery<CompaniesResponse>("companies", asked),
      enabled: settled !== null,
      placeholderData: keepPreviousData,
      initialData: () => (asked === "" && initial ? initial : undefined),
    },
    client,
  );
  const alone = useSettledValue(companiesParams({ ...ALL_COMPANIES, q: query?.q ?? "" }), WAIT_MS);
  const own = useQuery(
    {
      ...answerQuery<CompaniesResponse>("companies", alone),
      enabled: settled !== null && asked !== alone,
      placeholderData: keepPreviousData,
      initialData: () => (alone === "" && initial ? initial : undefined),
    },
    client,
  );
  const list = answer.data;
  return {
    data: list ? { ...list, facets: own.data?.facets ?? list.facets } : null,
    failed: answer.isError && !list,
    refused: refusedWith(answer.error),
    // The server wants an account, or Pro, for this page.
    closed: page > 1 && isApiError(answer.error) && [401, 403].includes(answer.error.status),
    loading:
      params !== null &&
      (params !== asked || (!answer.isError && (!list || answer.isPlaceholderData))),
  };
}

// One company's summary; null while loading, "missing" when there is no such company, "failed" when it didn't load.
export function useCompany(slug: string): CompanyDetail | "missing" | "failed" | null {
  const { data, isError } = useQuery(companyQuery(slug), useAppQueryClient());
  if (data === null) return "missing";
  return data ?? (isError ? "failed" : null);
}

// A company's founders for a Pro account, read only when there are some; null for everyone else and while loading.
export function useFounders(slug: string, some: boolean) {
  const { user, pro } = useViewer();
  const { data } = useQuery(
    { ...foundersQuery(user?.id ?? "", slug), enabled: pro && some },
    useAppQueryClient(),
  );
  return pro && some && data && !data.locked ? data.people : null;
}
