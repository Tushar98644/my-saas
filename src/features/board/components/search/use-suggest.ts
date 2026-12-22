"use client";

import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { SUGGEST_FILE } from "@/features/board/lib/ready";
import {
  countedSuggestions,
  unpackKeys,
  type SuggestFile,
} from "@/features/board/lib/suggest-match";
import { cityKey } from "@/features/jobs/lib/geo/city-key";
import { searchWords } from "@/features/jobs/lib/match/search-words";
import { useAppQueryClient } from "@/lib/queries/client";
import { apiJson, readyJson } from "../data/ask";
import { SHARED } from "../data/queries";
import {
  suggestUrl,
  type SuggestField,
  type SuggestItem,
  type SuggestResponse,
} from "../data/types";
import { useSettledValue } from "./use-settled";

// Names held here show at once; the API waits for a pause in the typing, as a cold server reads every job to answer.
const WAIT_MS = 400;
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

const wordsOf = (field: SuggestField, q: string) =>
  field === "what" ? searchWords(q) : cityKey(q);

const suggestQuery = (field: SuggestField, q: string) =>
  queryOptions({
    queryKey: ["board", "suggest", field, q] as const,
    queryFn: async ({ signal }) =>
      (await apiJson<SuggestResponse>(suggestUrl(field, q), signal)).items,
    ...SHARED,
  });

// Whether a shorter form of these words already found no name at all: names are found by how they start, so more letters
// find none either. Letters that fold into another word ("saint" to "st") are asked anew.
function foundNothing(client: QueryClient, field: SuggestField, q: string): boolean {
  const words = wordsOf(field, q);
  for (let end = MIN; end < q.length; end++) {
    const shorter = q.slice(0, end);
    if (
      client.getQueryData(suggestQuery(field, shorter).queryKey)?.length === 0 &&
      words.startsWith(wordsOf(field, shorter))
    )
      return true;
  }
  return false;
}

// What a search box offers for the words typed so far; an empty box gets the popular ones. While the next answer
// loads, the last one stays, so the list never blinks. A failed request offers nothing.
export function useSuggest(field: SuggestField, typed: string, on: boolean): SuggestItem[] {
  const client = useAppQueryClient();
  const q = typed.trim().toLowerCase();
  const ask = on && (q.length === 0 || q.length >= MIN);
  const names = useQuery({ ...namesQuery(), enabled: ask }, client);
  // Typed, but nothing a name could start with ("+++").
  const words = useMemo(() => wordsOf(field, q), [field, q]);
  const held = useMemo(() => {
    if (!names.data || (q && !words)) return NONE;
    return countedSuggestions(names.data[field], words, field === "what");
  }, [names.data, field, q, words]);

  const settled = useSettledValue(q, WAIT_MS);
  const enough = held.length >= ENOUGH;
  const nothing = q !== "" && (!words || foundNothing(client, field, q));
  const answer = useQuery(
    {
      ...suggestQuery(field, q),
      enabled: ask && names.isFetched && !enough && !nothing && settled === q,
    },
    client,
  );

  const next = enough
    ? held
    : (answer.data ?? (held.length ? held : answer.isError || nothing ? NONE : null));
  const [last, setLast] = useState<SuggestItem[]>(NONE);
  if (ask && next && next !== last) setLast(next);
  return ask ? (next ?? last) : NONE;
}
