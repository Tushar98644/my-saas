"use client";

import { refusedWith } from "../data/ask";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { refreshMe } from "@/features/account/components/use-me";
import { isApiError } from "@/lib/api/account";
import { useAppQueryClient } from "@/lib/queries/client";
import { queryFromAddress } from "./address";
import { keepSearch, keptSearch, searchQuery, type Search } from "../data/queries";
import { EMPTY_QUERY, queryParams, type BoardQuery, type BoardResponse } from "../data/types";
import { lockOf, nextSearch, type PageViewer } from "./lock";
import { useViewer } from "./use-viewer";

const never = () => () => {};
export const useAddress = (read: () => string) => useSyncExternalStore(never, read, () => null);

type BoardState = {
  query: BoardQuery;
  data: BoardResponse | null;
  loading: boolean;
  failed: boolean;
  refused: string | null;
  // The tab's copy of a search, shown while the search is asked again.
  old: boolean;
  ready: boolean;
  openId: string | null;
  applied: BoardQuery;
  instead: string | null;
};

type Asked = {
  query: BoardQuery;
  exact: string | null;
  instead: string | null;
  keep: boolean;
  ready: boolean;
  refused: boolean;
};

// The address is read once here; `initial` then is the plain page's jobs.
export function useBoard(
  initial: BoardResponse | null,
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
    refused: false,
  });
  const [typed, setTyped] = useState<Partial<BoardQuery> | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const optionsFor = useCallback(
    (query: BoardQuery, exact: string | null) => searchQuery(query, correct && query.q !== exact),
    [correct],
  );
  const { user, pro, loading } = useViewer();
  const signedIn = user !== null;
  const viewer = useMemo<PageViewer>(() => ({ signedIn, pro, loading }), [signedIn, pro, loading]);
  const { question, holding, locked } = useMemo(
    () => lockOf(asked.query, viewer, asked.refused),
    [asked.query, asked.refused, viewer],
  );
  const options = optionsFor(question, asked.exact);
  // Only a search that stands in the address is kept for a reload, under its own key.
  const tabKey = address && queryParams(question) ? JSON.stringify(options.queryKey) : null;
  const answer = useQuery(
    {
      ...options,
      enabled: asked.ready,
      placeholderData: asked.keep ? keepPreviousData : undefined,
      initialData: (): Search | undefined =>
        initial && asked.query === first
          ? { query: first, data: initial, instead: null }
          : tabKey && !asked.keep
            ? keptSearch(tabKey)
            : undefined,
      // The tab's copy counts as old, so it is asked again behind what is shown.
      initialDataUpdatedAt: asked.keep ? undefined : 0,
    },
    client,
  );
  if (question.page > 1 && isApiError(answer.error) && [401, 403].includes(answer.error.status))
    setAsked((was) => ({ ...was, refused: true }));
  useEffect(() => {
    if (asked.refused) void refreshMe();
  }, [asked.refused]);

  const shown = answer.data ?? null;
  const settled = shown && !answer.isPlaceholderData ? shown : null;
  const applied = useMemo(
    () => (settled ? { ...settled.query, page: asked.query.page } : asked.query),
    [settled, asked.query],
  );
  const instead = settled?.instead ?? asked.instead;
  const { dataUpdatedAt } = answer;
  useEffect(() => {
    if (tabKey && settled && dataUpdatedAt) keepSearch(tabKey, settled, dataUpdatedAt);
  }, [tabKey, settled, dataUpdatedAt]);
  const query = useMemo(() => (typed ? { ...applied, ...typed } : applied), [applied, typed]);

  // What is on screen now, for two changes in the same moment.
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
      setAsked({ query, exact, instead, keep: true, ready: true, refused: false });
      const options = optionsFor(lockOf(query, viewer).question, exact);
      if (client.getQueryState(options.queryKey)?.status === "error")
        client.removeQueries({ queryKey: options.queryKey, exact: true });
      return client.ensureQueryData(options).then(
        (found) => found.data,
        () => null,
      );
    },
    [client, optionsFor, viewer],
  );

  const setQuery = useCallback(
    (patch: Partial<BoardQuery>) => ask(nextSearch(now.current.query, patch), now.current.exact),
    [ask],
  );

  const turn = useCallback(
    (page: number) => ask({ ...now.current.applied, page }, now.current.exact),
    [ask],
  );

  const near = useCallback(
    (page: number) => {
      const { applied, exact } = now.current;
      const { question } = lockOf({ ...applied, page }, viewer);
      if (question.page === page) void client.prefetchQuery(optionsFor(question, exact));
    },
    [client, optionsFor, viewer],
  );
  const after =
    settled && settled.data.page > 1 && settled.data.page < settled.data.pages
      ? settled.data.page + 1
      : null;
  useEffect(() => {
    if (after) near(after);
  }, [after, near]);

  const setExact = useCallback((q: string) => ask({ ...now.current.query, q, page: 1 }, q), [ask]);

  const draft = useCallback((patch: Partial<BoardQuery>) => {
    now.current = { ...now.current, query: { ...now.current.query, ...patch } };
    setTyped((was) => ({ ...was, ...patch }));
  }, []);

  const failed = answer.isError && !shown;
  const data = shown?.data ?? null;
  const page = locked || holding ? Math.min(asked.query.page, data?.pages || 1) : (data?.page ?? 1);
  const state: BoardState = {
    query,
    data,
    loading: !failed && (settled === null || holding),
    failed,
    refused: refusedWith(answer.error),
    old: settled !== null && dataUpdatedAt === 0 && answer.isFetching,
    ready: asked.ready,
    openId,
    applied,
    instead,
  };
  return {
    state,
    page,
    locked: page > 1 ? locked : null,
    turn,
    near,
    setQuery,
    setExact,
    draft,
    open: setOpenId,
  };
}
