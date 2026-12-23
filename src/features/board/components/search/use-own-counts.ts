"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAppQueryClient } from "@/lib/queries/client";
import { searchQuery, type Search } from "../data/queries";
import { queryParams, type BoardFacets, type BoardQuery, type BoardResponse } from "../data/types";
import { CLEAR_FILTERS } from "./filter-chips";

// The number beside each filter: how many jobs it has by itself, of the words and the place searched for. It stays as it
// is while other filters go on and off, as the list's heading already says how many jobs all of them leave together
// (owner, 2026-12-24). They are the counts of the same search without filters, mostly on the page already: it opened
// with them, or the words were searched for first. Until they come, the counts of the search as it is.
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
