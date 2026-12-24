"use client";

import { useQuery } from "@tanstack/react-query";
import { useAppQueryClient } from "@/lib/queries/client";
import { askBoard, askCity } from "../data/ask";
import { answerQuery, SHARED } from "../data/queries";
import {
  EMPTY_QUERY,
  queryParams,
  type BoardQuery,
  type BoardResponse,
  type PlaceCity,
  type PlacesResponse,
} from "../data/types";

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

export function usePlaces(
  query: BoardQuery | null,
  initial: PlacesResponse | null,
  whole: boolean,
) {
  const params = query ? mapParams(query) : "";
  const client = useAppQueryClient();
  const { data, isError } = useQuery(
    {
      ...answerQuery<PlacesResponse>("places", params),
      enabled: query !== null && (whole || !initial || params !== ""),
      placeholderData: (before: PlacesResponse | undefined) => before ?? initial ?? undefined,
    },
    client,
  );
  const alone = mapParams({ ...EMPTY_QUERY, q: query?.q ?? "" });
  const own = useQuery(
    {
      ...answerQuery<PlacesResponse>("places", alone),
      enabled: query !== null && params !== alone && !(initial && alone === ""),
      placeholderData: (before: PlacesResponse | undefined) => before,
    },
    client,
  ).data;
  const shown = data ?? (isError && !params ? initial : null);
  return {
    data: shown,
    facets: (own ?? (alone === "" ? initial : null) ?? shown)?.facets ?? null,
    failed: isError,
  };
}

export function useCitiesAround(where: string, q: string): PlaceCity[] | null {
  const params = mapParams({ ...EMPTY_QUERY, q });
  const { data } = useQuery(
    {
      queryKey: ["board", "around", where, params] as const,
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        (params ? null : await askCity<PlaceCity>(where, signal)) ??
        (await askBoard<PlacesResponse>("places", params, signal)).cities,
      ...SHARED,
      placeholderData: (before: PlaceCity[] | undefined) => before,
    },
    useAppQueryClient(),
  );
  return data ?? null;
}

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
