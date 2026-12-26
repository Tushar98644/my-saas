"use client";

import { refusedWith } from "../data/ask";
import { keepPreviousData, skipToken, useQuery } from "@tanstack/react-query";
import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { useAppQueryClient } from "@/lib/queries/client";
import {
  bestQuery,
  fitAboutKey,
  fitQuery,
  hadResume,
  showsFit,
  type FitAbout,
} from "../data/queries";
import { queryParams, type BoardBestResponse, type BoardFit, type BoardQuery } from "../data/types";

// As many as a page of jobs has; the API takes no more.
const MAX_IDS = 20;

export type FitState = {
  fits: ReadonlyMap<string, BoardFit>;
  hasResume: boolean | null;
  locked: boolean;
};

export function useFit(
  ids: readonly string[] | null,
  userId: string | null,
  company?: string,
): FitState {
  const client = useAppQueryClient();
  const about = useQuery<FitAbout>(
    { queryKey: fitAboutKey(userId ?? ""), queryFn: skipToken },
    client,
  ).data;
  const key = ids && ids.slice(0, MAX_IDS).join(",");
  // Before any effect asks who is looking (use-me.ts), so the first question is one for both.
  useLayoutEffect(() => showsFit(key, company), [key, company]);
  const { data } = useQuery(
    {
      ...fitQuery(userId ?? "", key ?? ""),
      enabled: userId !== null && !!key && about?.hasResume !== false,
    },
    client,
  );
  const had = useMemo(() => userId !== null && hadResume(userId), [userId]);
  return useMemo(
    () => ({
      fits: new Map(userId ? data?.fits.map((fit) => [fit.id, fit]) : []),
      hasResume: userId === null ? null : ((about ?? data)?.hasResume ?? (had || null)),
      locked: userId !== null && !!(about ?? data)?.locked,
    }),
    [userId, data, about, had],
  );
}

export type Best = {
  data: BoardBestResponse | null;
  loading: boolean;
  failed: boolean;
  refused: string | null;
  load: (page: number) => void;
  clear: () => void;
};

export function useBest(userId: string | null, applied: BoardQuery, ready: boolean): Best {
  const client = useAppQueryClient();
  const [page, setPage] = useState<number | null>(null);
  const on = userId !== null && page !== null;
  const search = queryParams({ ...applied, page: 1, sort: "new", job: undefined });
  const answer = useQuery(
    {
      ...bestQuery(userId ?? "", page ?? 1, search),
      enabled: on && ready,
      placeholderData: keepPreviousData,
    },
    client,
  );
  const load = useCallback(
    (next: number) => {
      if (!userId) return;
      const { queryKey } = bestQuery(userId, next, search);
      if (client.getQueryState(queryKey)?.status === "error")
        void client.resetQueries({ queryKey, exact: true });
      setPage(next);
    },
    [client, userId, search],
  );
  const clear = useCallback(() => setPage(null), []);
  const data = on ? (answer.data ?? null) : null;
  const failed = on && answer.isError && !data;
  return {
    data,
    failed,
    refused: refusedWith(answer.error),
    loading: on && !failed && (!ready || data === null || answer.isPlaceholderData),
    load,
    clear,
  };
}
