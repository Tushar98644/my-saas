"use client";

import { useEffect, useRef, useState } from "react";
import { askBoard, askCompany } from "./ask";
import type { CompaniesQuery, CompaniesResponse, CompanyDetail, CompanyFounders } from "./types";

const dev = (fixture: boolean) => fixture && process.env.NODE_ENV !== "production";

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

// The companies list: newest answer wins, older requests are dropped. Only page 1 has the filters' counts, so another
// page keeps them, or asks for them when the list was opened on it. `query` null: the page's address is still being read. `initial` is the plain page's list.
export function useCompanies(
  fixture: boolean,
  query: CompaniesQuery | null,
  page = 1,
  initial: CompaniesResponse | null = null,
) {
  const [data, setData] = useState<CompaniesResponse | null>(initial);
  const first = useRef(initial !== null);
  const [failed, setFailed] = useState(false);
  // The question `data` answers: another one is loading while they differ.
  const [shown, setShown] = useState<string | null>(initial ? "" : null);
  const params = query && companiesParams(query, page);
  const counts = useRef({ of: "", facets: initial?.facets });
  useEffect(() => {
    if (params === null || !query) return;
    const have = first.current;
    first.current = false;
    if (have && !params) return;
    const controller = new AbortController();
    const timer = window.setTimeout(
      async () => {
        try {
          if (dev(fixture)) {
            const { devCompanies } = await import("./dev-fixture");
            if (controller.signal.aborted) return;
            setData(devCompanies(query.q, query.sort === "name" ? "name" : "jobs"));
            setShown(params);
            return;
          }
          const of = companiesParams(query);
          const ask = (asked: string) =>
            askBoard<CompaniesResponse>("companies", asked, controller.signal);
          const known = counts.current.of === of ? counts.current.facets : undefined;
          const [next, first] = await Promise.all([
            ask(params),
            page > 1 && !known ? ask(of) : null,
          ]);
          if (controller.signal.aborted) return;
          const facets = next.facets ?? first?.facets ?? known;
          counts.current = { of, facets };
          setFailed(false);
          setShown(params);
          setData({ ...next, facets });
        } catch (error) {
          if ((error as Error).name === "AbortError") return;
          setFailed(true);
          setShown(params);
        }
      },
      page > 1 ? 0 : 150,
    );
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
    // `params` says everything `query` does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixture, params, page]);
  return { data, failed, loading: params !== null && params !== shown };
}

// One company's summary; null while loading, "missing" when there is no such company.
export function useCompany(fixture: boolean, slug: string) {
  const [data, setData] = useState<CompanyDetail | "missing" | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        if (dev(fixture)) {
          const { devCompany } = await import("./dev-fixture");
          setData(devCompany(slug) ?? "missing");
          return;
        }
        setData((await askCompany<CompanyDetail>(slug, controller.signal)) ?? "missing");
      } catch (error) {
        if ((error as Error).name !== "AbortError") console.warn(error);
      }
    })();
    return () => controller.abort();
  }, [fixture, slug]);
  return data;
}

// A company's founders for a Pro account, read only when there are some; null for everyone else and while loading.
export function useFounders(fixture: boolean, slug: string, ask: boolean) {
  const [data, setData] = useState<{ slug: string; founders: CompanyFounders } | null>(null);
  useEffect(() => {
    if (!ask) return;
    const controller = new AbortController();
    void (async () => {
      try {
        if (dev(fixture)) {
          const { devFounders } = await import("./dev-fixture");
          setData({ slug, founders: devFounders() });
          return;
        }
        const res = await fetch(`/api/board/companies/${encodeURIComponent(slug)}/founders`, {
          signal: controller.signal,
        });
        if (res.ok) setData({ slug, ...((await res.json()) as { founders: CompanyFounders }) });
      } catch (error) {
        if ((error as Error).name !== "AbortError") console.warn(error);
      }
    })();
    return () => controller.abort();
  }, [fixture, slug, ask]);
  return ask && data?.slug === slug && !data.founders.locked ? data.founders.people : null;
}
