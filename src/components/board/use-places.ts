"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAppQueryClient } from "@/lib/queries/client";
import { answerQuery } from "./queries";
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

// Where the matching jobs are. The last answer stays on the map while the next one loads. `query` null: the page's
// address is still being read.
export function usePlaces(query: BoardQuery | null) {
  const { data, isError } = useQuery(
    {
      ...answerQuery<PlacesResponse>("places", query ? mapParams(query) : ""),
      enabled: query !== null,
      placeholderData: keepPreviousData,
    },
    useAppQueryClient(),
  );
  return { data: data ?? null, failed: isError };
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
  return useQuery(answerQuery<BoardResponse>("board", params), useAppQueryClient()).data ?? null;
}
