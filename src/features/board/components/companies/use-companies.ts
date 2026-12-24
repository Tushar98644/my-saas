"use client";

import { useLimitReached } from "@/lib/analytics/free-limit";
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

// Must match the API's canonical order, or each ask costs a redirect.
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

// The API refuses a value it doesn't know, so only known shapes pass.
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

export function companiesPageFrom(search: string): number {
  const page = Number(new URLSearchParams(search).get("page"));
  return Number.isInteger(page) && page > 0 && page <= 2_000 ? page : 1;
}

const WAIT_MS = 150;

export function useCompanies(
  query: CompaniesQuery | null,
  page = 1,
  initial: CompaniesResponse | null = null,
) {
  const client = useAppQueryClient();
  const params = query && companiesParams(query, page);
  // Only typed words wait for a pause: the first words, a tick, a sort or a page turn are asked at once.
  const typed = query?.q ?? null;
  const words = useSettledValue(typed, WAIT_MS) ?? typed ?? "";
  const asked = query ? companiesParams({ ...query, q: words }, page) : "";
  const answer = useQuery(
    {
      ...answerQuery<CompaniesResponse>("companies", asked),
      enabled: query !== null,
      placeholderData: keepPreviousData,
      initialData: () => (asked === "" && initial ? initial : undefined),
    },
    client,
  );
  const alone = companiesParams({ ...ALL_COMPANIES, q: words });
  const own = useQuery(
    {
      ...answerQuery<CompaniesResponse>("companies", alone),
      enabled: query !== null && asked !== alone,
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
    closed: page > 1 && isApiError(answer.error) && [401, 403].includes(answer.error.status),
    loading:
      params !== null &&
      (params !== asked || (!answer.isError && (!list || answer.isPlaceholderData))),
  };
}

export function useCompany(slug: string): CompanyDetail | "missing" | "failed" | null {
  const { data, isError } = useQuery(companyQuery(slug), useAppQueryClient());
  if (data === null) return "missing";
  return data ?? (isError ? "failed" : null);
}

export function useFounders(slug: string, some: boolean) {
  const { user, pro, loading } = useViewer();
  useLimitReached(some && !loading && !pro && "founders");
  const { data } = useQuery(
    { ...foundersQuery(user?.id ?? "", slug), enabled: pro && some },
    useAppQueryClient(),
  );
  return pro && some && data && !data.locked ? data.people : null;
}
