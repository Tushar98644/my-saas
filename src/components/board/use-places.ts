"use client";

import { useEffect, useState } from "react";
import type { ReadyName } from "@/lib/board/ready";
import { askBoard } from "./ask";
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

function useAnswer<T>(name: ReadyName, params: string | null) {
  const [state, setState] = useState<{ params: string | null; data: T | null; failed: boolean }>({
    params: null,
    data: null,
    failed: false,
  });
  useEffect(() => {
    if (params === null) return;
    const controller = new AbortController();
    askBoard<T>(name, params, controller.signal).then(
      (data) => setState({ params, data, failed: false }),
      (error: Error) => {
        if (error.name !== "AbortError") setState((was) => ({ ...was, params, failed: true }));
      },
    );
    return () => controller.abort();
  }, [name, params]);
  return { ...state, current: state.params === params };
}

// Where the matching jobs are. The last answer stays on the map while the next one loads. `query` null: the page's
// address is still being read.
export function usePlaces(query: BoardQuery | null) {
  return useAnswer<PlacesResponse>("places", query && mapParams(query));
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
  const { data, current } = useAnswer<BoardResponse>("board", params);
  return current ? data : null;
}
