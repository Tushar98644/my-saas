"use client";

import { useEffect, useState } from "react";
import {
  EMPTY_QUERY,
  queryParams,
  type BoardQuery,
  type BoardResponse,
  type PlacesResponse,
} from "./types";

// The map's words and filters: the board's own, without a place, an order or a page.
export const mapParams = (query: BoardQuery): string =>
  queryParams({
    ...query,
    where: "",
    company: "",
    sort: "new",
    page: 1,
    companies: false,
    job: "",
  });

async function ask<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

function useAnswer<T>(url: string | null) {
  const [state, setState] = useState<{ url: string | null; data: T | null; failed: boolean }>({
    url: null,
    data: null,
    failed: false,
  });
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    ask<T>(url, controller.signal).then(
      (data) => setState({ url, data, failed: false }),
      (error: Error) => {
        if (error.name !== "AbortError") setState((was) => ({ ...was, url, failed: true }));
      },
    );
    return () => controller.abort();
  }, [url]);
  return { ...state, current: state.url === url };
}

// Where the matching jobs are. The last answer stays on the map while the next one loads. `query` null: the page's
// address is still being read.
export function usePlaces(query: BoardQuery | null) {
  const params = query && mapParams(query);
  return useAnswer<PlacesResponse>(
    params === null ? null : `/api/board/places${params ? `?${params}` : ""}`,
  );
}

// One city's companies and newest jobs, with the map's search and filters on; null while loading.
export function useCityJobs(where: string, query: BoardQuery): BoardResponse | null {
  const params = queryParams({
    ...EMPTY_QUERY,
    ...query,
    where,
    country: [],
    company: "",
    sort: "new",
    page: 1,
    companies: true,
    job: "",
  });
  const { data, current } = useAnswer<BoardResponse>(`/api/board?${params}`);
  return current ? data : null;
}
