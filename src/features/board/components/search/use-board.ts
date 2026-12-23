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
import { searchQuery, type Search } from "../data/queries";
import { EMPTY_QUERY, queryParams, type BoardQuery, type BoardResponse } from "../data/types";
import { lockOf, nextSearch, type PageViewer } from "./lock";
import { useViewer } from "./use-viewer";

// What a page kept as one static file reads from its address, once it is shown; null until then.
const never = () => () => {};
export const useAddress = (read: () => string) => useSyncExternalStore(never, read, () => null);

type BoardState = {
  // What the search box and filters show, typing included.
  query: BoardQuery;
  // The jobs of `applied`, or while it loads the ones before.
  data: BoardResponse | null;
  loading: boolean;
  failed: boolean;
  // Why, when the server said so (ask.ts refusedWith).
  refused: string | null;
  // The page's address was read: until then `applied` is only the plain page's.
  ready: boolean;
  openId: string | null;
  // The query last asked for (the search box's typing is not in it until searched).
  applied: BoardQuery;
  // The words as typed, when they found nothing and `applied` holds their corrected spelling.
  instead: string | null;
};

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
  // The server said no to this page: they signed out, or Pro ended, since the account was read.
  refused: boolean;
};

// correct: a misspelled search with no jobs shows the corrected one's (BoardResponse.didYouMean) at once.
// address: the search is in the page's address, read once here; `initial` then is the plain page's jobs.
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
  const answer = useQuery(
    {
      ...optionsFor(question, asked.exact),
      enabled: asked.ready,
      placeholderData: asked.keep ? keepPreviousData : undefined,
      initialData: (): Search | undefined =>
        initial && asked.query === first
          ? { query: first, data: initial, instead: null }
          : undefined,
    },
    client,
  );
  if (question.page > 1 && isApiError(answer.error) && [401, 403].includes(answer.error.status))
    setAsked((was) => ({ ...was, refused: true }));
  // The page still shows the account as it was: it is read again.
  useEffect(() => {
    if (asked.refused) void refreshMe();
  }, [asked.refused]);

  const shown = answer.data ?? null;
  const settled = shown && !answer.isPlaceholderData ? shown : null;
  // With the page they asked for, so the address, a sign-in and a checkout come back to a locked one.
  const applied = useMemo(
    () => (settled ? { ...settled.query, page: asked.query.page } : asked.query),
    [settled, asked.query],
  );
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
      setAsked({ query, exact, instead, keep: true, ready: true, refused: false });
      const options = optionsFor(lockOf(query, viewer).question, exact);
      // The same search again after a failure starts over.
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

  // Another page of the jobs on screen: words typed but not searched yet stay out of it.
  const turn = useCallback(
    (page: number) => ask({ ...now.current.applied, page }, now.current.exact),
    [ask],
  );

  // Asks for a page ahead of the click that opens it, when it is theirs to see.
  const near = useCallback(
    (page: number) => {
      const { applied, exact } = now.current;
      const { question } = lockOf({ ...applied, page }, viewer);
      if (question.page === page) void client.prefetchQuery(optionsFor(question, exact));
    },
    [client, optionsFor, viewer],
  );
  // Whoever has turned a page mostly turns the next, which is then there already.
  const after =
    settled && settled.data.page > 1 && settled.data.page < settled.data.pages
      ? settled.data.page + 1
      : null;
  useEffect(() => {
    if (after) near(after);
  }, [after, near]);

  // The words exactly as typed, without the correction.
  const setExact = useCallback((q: string) => ask({ ...now.current.query, q, page: 1 }, q), [ask]);

  // Typing into the search box changes the query without loading until the visitor searches.
  const draft = useCallback((patch: Partial<BoardQuery>) => {
    now.current = { ...now.current, query: { ...now.current.query, ...patch } };
    setTyped((was) => ({ ...was, ...patch }));
  }, []);

  const failed = answer.isError && !shown;
  const data = shown?.data ?? null;
  // The page they are on: a locked one is never past the search's last.
  const page = locked || holding ? Math.min(asked.query.page, data?.pages || 1) : (data?.page ?? 1);
  const state: BoardState = {
    query,
    data,
    loading: !failed && (settled === null || holding),
    failed,
    refused: refusedWith(answer.error),
    ready: asked.ready,
    openId,
    applied,
    instead,
  };
  return {
    state,
    page,
    // What would open the page they asked for; `data` is then the first one's, to stand blurred under the lock.
    locked: page > 1 ? locked : null,
    turn,
    near,
    setQuery,
    setExact,
    draft,
    open: setOpenId,
  };
}
