"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAppQueryClient } from "@/lib/queries/client";
import { searchQuery, type Search } from "../data/queries";
import { queryParams, type BoardFacets, type BoardQuery, type BoardResponse } from "../data/types";
import { CLEAR_FILTERS } from "./filter-chips";

// Counted without the other filters; the list's heading says how many all of them leave.
export function useOwnCounts(
  { applied, data, ready }: { applied: BoardQuery; data: BoardResponse | null; ready: boolean },
  initial: BoardResponse | null,
): BoardFacets | null {
  const now: BoardQuery = { ...applied, sort: "new", page: 1, job: undefined };
  const alone: BoardQuery = { ...now, ...CLEAR_FILTERS };
  const filtered = queryParams(now) !== queryParams(alone);
  const { data: own } = useQuery(
    {
      ...searchQuery(alone, true),
      enabled: ready && filtered,
      placeholderData: keepPreviousData,
      initialData: (): Search | undefined =>
        initial && queryParams(alone) === ""
          ? { query: alone, data: initial, instead: null }
          : undefined,
    },
    useAppQueryClient(),
  );
  return (filtered ? own?.data.facets : null) ?? data?.facets ?? null;
}
