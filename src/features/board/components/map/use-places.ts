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
// address is still being read. `initial`: the answer for all jobs, from the page's own HTML, with the details of the
// first cities only; it stands until they are all wanted (`whole`), and when the rest don't come.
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
  // The number beside each filter is its own, whatever else is on (search/use-own-counts.ts).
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

// A city, and the others its page may point to, for one search's words; null while loading. All jobs' come from the
// city's own file, which has its jobs too, where the whole map's weigh 40 KB.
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
