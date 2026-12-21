"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAppQueryClient } from "@/lib/queries/client";
import { queryFromAddress } from "./address";
import { searchQuery, type Search } from "./queries";
import { sampleFit } from "./sample-resume";
import {
  EMPTY_QUERY,
  queryParams,
  type BoardJob,
  type BoardQuery,
  type BoardResponse,
} from "./types";

export type BoardState = {
  // What the search box and filters show, typing included.
  query: BoardQuery;
  // The jobs of `applied`, or while it loads the ones before.
  data: BoardResponse | null;
  loading: boolean;
  failed: boolean;
  // The page's address was read: until then `applied` is only the plain page's.
  ready: boolean;
  // The sample resume is on (the tour, or a visitor trying it): cards show fit and sort by it.
  sample: boolean;
  openId: string | null;
  // The query last asked for (the search box's typing is not in it until searched).
  applied: BoardQuery;
  // The words as typed, when they found nothing and `applied` holds their corrected spelling.
  instead: string | null;
};

export function fitOrder(jobs: BoardJob[]): BoardJob[] {
  return [...jobs].sort((a, b) => sampleFit(b) - sampleFit(a));
}

type Asked = {
  query: BoardQuery;
  // Words the person asked for as they are, after a correction.
  exact: string | null;
  // The correction these words came from, kept while its pages are turned and its filters changed.
  instead: string | null;
  // Whether the jobs before stay while these load: another search's never stand under a shared link's heading.
  keep: boolean;
  // False until the page's address was read.
  ready: boolean;
};

// correct: a misspelled search with no jobs shows the corrected one's (BoardResponse.didYouMean) at once.
// address: the search is in the page's address, read once here; `initial` then is the plain page's jobs.
export function useBoard(
  initial: BoardResponse | null,
  fixture = false,
  start: Partial<BoardQuery> = {},
  { correct = false, address = false }: { correct?: boolean; address?: boolean } = {},
) {
  const client = useAppQueryClient();
  const [first] = useState<BoardQuery>(() => ({ ...EMPTY_QUERY, ...start }));
  const [asked, setAsked] = useState<Asked>({
    query: first,
    exact: null,
    instead: null,
    keep: true,
    ready: !address,
  });
  const [typed, setTyped] = useState<Partial<BoardQuery> | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [sample, setSample] = useState(false);

  const optionsFor = useCallback(
    (query: BoardQuery, exact: string | null) =>
      searchQuery(query, correct && query.q !== exact, fixture),
    [correct, fixture],
  );
  const answer = useQuery(
    {
      ...optionsFor(asked.query, asked.exact),
      enabled: asked.ready,
      placeholderData: asked.keep ? keepPreviousData : undefined,
      initialData: (): Search | undefined =>
        initial && asked.query === first
          ? { query: first, data: initial, instead: null }
          : undefined,
    },
    client,
  );
  const shown = answer.data ?? null;
  const settled = shown && !answer.isPlaceholderData ? shown : null;
  const applied = settled?.query ?? asked.query;
  const instead = settled?.instead ?? asked.instead;
  const query = useMemo(() => (typed ? { ...applied, ...typed } : applied), [applied, typed]);

  // What is on screen now, for a change that builds on it, and at once for the next one in the same moment.
  const now = useRef({ query, applied, instead, exact: asked.exact });
  useLayoutEffect(() => {
    now.current = { query, applied, instead, exact: asked.exact };
  }, [query, applied, instead, asked.exact]);

  // Before the first paint, so a shared search never flashes the plain page's jobs.
  useLayoutEffect(() => {
    if (!address) return;
    const found = queryFromAddress(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setAsked((was) =>
      queryParams(found)
        ? { ...was, query: found, keep: false, ready: true }
        : { ...was, ready: true },
    );
  }, [address]);

  const ask = useCallback(
    async (query: BoardQuery, exact: string | null): Promise<BoardResponse | null> => {
      const was = now.current;
      const instead = was.applied.q === query.q ? was.instead : null;
      now.current = { query, applied: query, instead, exact };
      setTyped(null);
      setAsked({ query, exact, instead, keep: true, ready: true });
      const options = optionsFor(query, exact);
      // The same search again after a failure starts over.
      if (client.getQueryState(options.queryKey)?.status === "error")
        client.removeQueries({ queryKey: options.queryKey, exact: true });
      return client.ensureQueryData(options).then(
        (found) => found.data,
        () => null,
      );
    },
    [client, optionsFor],
  );

  const setQuery = useCallback(
    (patch: Partial<BoardQuery>) =>
      ask({ ...now.current.query, ...patch, page: patch.page ?? 1 }, now.current.exact),
    [ask],
  );

  // The words exactly as typed, without the correction.
  const setExact = useCallback((q: string) => ask({ ...now.current.query, q, page: 1 }, q), [ask]);

  // Typing into the search box changes the query without loading until the visitor searches.
  const draft = useCallback((patch: Partial<BoardQuery>) => {
    now.current = { ...now.current, query: { ...now.current.query, ...patch } };
    setTyped((was) => ({ ...was, ...patch }));
  }, []);

  const failed = answer.isError && !shown;
  const state: BoardState = {
    query,
    data: shown?.data ?? null,
    loading: !failed && settled === null,
    failed,
    ready: asked.ready,
    sample,
    openId,
    applied,
    instead,
  };
  return { state, setQuery, setExact, draft, open: setOpenId, useSample: setSample };
}

export type Board = ReturnType<typeof useBoard>;
