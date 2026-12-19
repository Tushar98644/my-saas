"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { queryFromAddress } from "./address";
import { sampleFit } from "./sample-resume";
import {
  EMPTY_QUERY,
  queryParams,
  type BoardJob,
  type BoardQuery,
  type BoardResponse,
} from "./types";

export type BoardState = {
  query: BoardQuery;
  data: BoardResponse | null;
  loading: boolean;
  failed: boolean;
  // The sample resume is on (the tour, or a visitor trying it): cards show fit and sort by it.
  sample: boolean;
  openId: string | null;
  // The query the shown jobs were last asked for (the search box's typing is not in it until searched).
  applied: BoardQuery;
  // The words as typed, when they found nothing and `applied` holds their corrected spelling.
  instead: string | null;
};

async function load(
  query: BoardQuery,
  signal: AbortSignal,
  fixture: boolean,
): Promise<BoardResponse> {
  if (fixture && process.env.NODE_ENV !== "production") {
    const { devBoard } = await import("./dev-fixture");
    await new Promise((r) => setTimeout(r, 120));
    return devBoard(query);
  }
  const params = queryParams(query);
  const res = await fetch(`/api/board${params ? `?${params}` : ""}`, { signal });
  if (!res.ok) throw new Error(`board ${res.status}`);
  return (await res.json()) as BoardResponse;
}

export function fitOrder(jobs: BoardJob[]): BoardJob[] {
  return [...jobs].sort((a, b) => sampleFit(b) - sampleFit(a));
}

// A search that found nothing and reads as misspelled: the corrected one and its jobs. Null when there is no better
// spelling, or the person asked for these words as they are (`exact`).
export async function corrected(
  query: BoardQuery,
  data: BoardResponse,
  exact: string | null,
  ask: (query: BoardQuery) => Promise<BoardResponse>,
): Promise<{ query: BoardQuery; data: BoardResponse } | null> {
  if (data.total > 0 || !data.didYouMean || query.q === exact) return null;
  const fixed = { ...query, q: data.didYouMean };
  const better = await ask(fixed);
  return better.total > 0 ? { query: fixed, data: better } : null;
}

// correct: a misspelled search with no jobs shows the corrected one's (BoardResponse.didYouMean) at once.
// address: the search is in the page's address, read once here; `initial` then is the plain page's jobs.
export function useBoard(
  initial: BoardResponse | null,
  fixture = false,
  start: Partial<BoardQuery> = {},
  { correct = false, address = false }: { correct?: boolean; address?: boolean } = {},
) {
  const [startQuery] = useState<BoardQuery>(() => ({ ...EMPTY_QUERY, ...start }));
  const [state, setState] = useState<BoardState>({
    query: startQuery,
    data: initial,
    loading: initial === null,
    failed: false,
    sample: false,
    openId: null,
    applied: startQuery,
    instead: null,
  });
  const abort = useRef<AbortController | null>(null);
  const queryRef = useRef<BoardQuery>(startQuery);
  const first = useRef(initial !== null);
  // Words the person asked for as they are, after a correction.
  const exact = useRef<string | null>(null);

  const run = useCallback(
    async (query: BoardQuery, clear = false) => {
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      queryRef.current = query;
      setState((s) => ({
        ...s,
        query,
        applied: query,
        // Another search's jobs never stand under this one's heading.
        data: clear ? null : s.data,
        loading: true,
        failed: false,
        instead: s.applied.q === query.q ? s.instead : null,
      }));
      try {
        const data = await load(query, controller.signal, fixture);
        const fix = correct
          ? await corrected(query, data, exact.current, (q) => load(q, controller.signal, fixture))
          : null;
        if (fix) {
          if (controller.signal.aborted) return null;
          // Words typed meanwhile stay in the box.
          const inBox = queryRef.current === query ? fix.query : queryRef.current;
          queryRef.current = inBox;
          setState((s) => ({
            ...s,
            query: inBox,
            applied: fix.query,
            data: fix.data,
            loading: false,
            instead: query.q,
          }));
          return fix.data;
        }
        if (!controller.signal.aborted) setState((s) => ({ ...s, data, loading: false }));
        return data;
      } catch (error) {
        if (!controller.signal.aborted) setState((s) => ({ ...s, loading: false, failed: true }));
        if ((error as Error).name !== "AbortError") console.warn(error);
        return null;
      }
    },
    [fixture, correct],
  );

  // Before the first paint, so a shared search never flashes the plain page's jobs.
  useLayoutEffect(() => {
    if (!address) return;
    const asked = queryFromAddress(window.location.search);
    if (!queryParams(asked)) return;
    first.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    void run(asked, true);
  }, [run, address]);
  useEffect(() => {
    if (first.current) return;
    void run(startQuery);
  }, [run, startQuery]);

  const setQuery = useCallback(
    (patch: Partial<BoardQuery>) => {
      const next = { ...queryRef.current, ...patch, page: patch.page ?? 1 };
      queryRef.current = next;
      return run(next);
    },
    [run],
  );

  // The words exactly as typed, without the correction.
  const setExact = useCallback(
    (q: string) => {
      exact.current = q;
      return setQuery({ q });
    },
    [setQuery],
  );

  // Typing into the search box changes the query without loading until the visitor searches.
  const draft = useCallback((patch: Partial<BoardQuery>) => {
    queryRef.current = { ...queryRef.current, ...patch };
    setState((s) => ({ ...s, query: queryRef.current }));
  }, []);

  const open = useCallback((openId: string | null) => setState((s) => ({ ...s, openId })), []);
  const useSample = useCallback((sample: boolean) => setState((s) => ({ ...s, sample })), []);

  return { state, setQuery, setExact, draft, open, useSample, run };
}

export type Board = ReturnType<typeof useBoard>;
