"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { SUGGEST_FILE } from "@/features/board/lib/ready";
import {
  countedSuggestions,
  unpackKeys,
  type SuggestFile,
} from "@/features/board/lib/suggest-match";
import { cityKey } from "@/features/jobs/lib/geo/city-key";
import { searchWords } from "@/features/jobs/lib/feed/search-words";
import { useAppQueryClient } from "@/lib/queries/client";
import { apiJson, readyJson } from "./ask";
import { fixtures, sample, SHARED } from "./queries";
import { suggestUrl, type SuggestField, type SuggestItem, type SuggestResponse } from "./types";
import { useSettledValue } from "./use-settled";

const WAIT_MS = 150;
const MIN = 2;
// With fewer than this found among the names held here, the API, which knows every name, is asked as well.
const ENOUGH = 3;
const NONE: SuggestItem[] = [];

// The names with the most jobs: most typing in a search box is answered from them. Null in development, or late.
const NAMES_WAIT_MS = 2_000;
const namesQuery = () =>
  queryOptions({
    queryKey: ["board", "names"] as const,
    queryFn: async () => {
      if (process.env.NODE_ENV !== "production") return null;
      const file = await readyJson<SuggestFile>(SUGGEST_FILE, undefined, NAMES_WAIT_MS);
      return file && { what: unpackKeys(file.what), where: unpackKeys(file.where) };
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

const suggestQuery = (field: SuggestField, q: string, fixture: boolean) =>
  queryOptions({
    queryKey: ["board", "suggest", field, q, { fixture }] as const,
    queryFn: async ({ signal }) =>
      sample(fixture)
        ? (await fixtures()).devSuggest(field, q).items
        : (await apiJson<SuggestResponse>(suggestUrl(field, q), signal)).items,
    ...SHARED,
  });

// What a search box offers for the words typed so far; an empty box gets the popular ones. While the next answer
// loads, the last one stays, so the list never blinks. A failed request offers nothing.
export function useSuggest(
  field: SuggestField,
  typed: string,
  on: boolean,
  fixture: boolean,
): SuggestItem[] {
  const client = useAppQueryClient();
  const q = typed.trim().toLowerCase();
  const ask = on && (q.length === 0 || q.length >= MIN);
  const names = useQuery({ ...namesQuery(), enabled: ask && !fixture }, client);
  const held = useMemo(() => {
    const words = field === "what" ? searchWords(q) : cityKey(q);
    if (!names.data || fixture || (q && !words)) return NONE;
    return countedSuggestions(names.data[field], words, field === "what");
  }, [names.data, field, q, fixture]);

  const settled = useSettledValue(q, WAIT_MS);
  const enough = held.length >= ENOUGH;
  const known = fixture || names.isFetched;
  const answer = useQuery(
    {
      ...suggestQuery(field, q, fixture),
      enabled: ask && known && !enough && settled === q,
    },
    client,
  );

  const next = enough ? held : (answer.data ?? (held.length ? held : answer.isError ? NONE : null));
  const [last, setLast] = useState<SuggestItem[]>(NONE);
  if (ask && next && next !== last) setLast(next);
  return ask ? (next ?? last) : NONE;
}
