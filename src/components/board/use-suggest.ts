"use client";

import { useEffect, useState } from "react";
import { SUGGEST_FILE } from "@/lib/board/ready";
import {
  countedSuggestions,
  unpackKeys,
  type CountedEntry,
  type Key,
  type SuggestFile,
} from "@/lib/board/suggest-match";
import { cityKey } from "@/lib/geo/city-key";
import { searchWords } from "@/lib/job-feed/search-words";
import { publicFile } from "./ask";
import { suggestUrl, type SuggestField, type SuggestItem, type SuggestResponse } from "./types";

const WAIT_MS = 150;
const MIN = 2;
const kept = new Map<string, SuggestItem[]>();

// The names with the most jobs, held here after the box is first used (suggest-match.ts): most typing is answered
// from them at once. With fewer than this found, the API, which knows every name, is asked as well.
const ENOUGH = 3;
type Names = Record<SuggestField, Key<CountedEntry>[]>;
let names: Names | null = null;
let asked: Promise<void> | null = null;

function loadNames(): Promise<void> {
  asked ??= (async () => {
    if (process.env.NODE_ENV !== "production") return;
    const file = await publicFile<SuggestFile>(SUGGEST_FILE, undefined, 5_000);
    if (file) names = { what: unpackKeys(file.what), where: unpackKeys(file.where) };
  })();
  return asked;
}

function fromNames(field: SuggestField, q: string): SuggestItem[] {
  if (!names) return [];
  const typed = field === "what" ? searchWords(q) : cityKey(q);
  if (q && !typed) return [];
  return countedSuggestions(names[field], typed, field === "what");
}

async function load(
  field: SuggestField,
  q: string,
  fixture: boolean,
  signal: AbortSignal,
): Promise<SuggestItem[]> {
  if (fixture && process.env.NODE_ENV !== "production") {
    const { devSuggest } = await import("./dev-fixture");
    return devSuggest(field, q).items;
  }
  const res = await fetch(suggestUrl(field, q), { signal });
  if (!res.ok) throw new Error(`suggest ${res.status}`);
  return ((await res.json()) as SuggestResponse).items;
}

// What a search box offers for the words typed so far; an empty box gets the popular ones. While the next answer
// loads, the last one stays, so the list never blinks. A failed request offers nothing.
export function useSuggest(
  field: SuggestField,
  typed: string,
  on: boolean,
  fixture: boolean,
): SuggestItem[] {
  const q = typed.trim().toLowerCase();
  const key = `${fixture ? "f" : ""}${field}:${q}`;
  const [shown, setShown] = useState<SuggestItem[]>([]);
  const ask = on && (q.length === 0 || q.length >= MIN);

  useEffect(() => {
    if (!ask) return;
    const stop = new AbortController();
    const held = kept.get(key) ?? (fixture ? [] : fromNames(field, q));
    const ready = kept.has(key) || held.length >= ENOUGH ? held : null;
    const wait = window.setTimeout(
      async () => {
        if (ready || held.length > 0) setShown(held);
        if (ready) return;
        // An empty box waits for the names themselves: the popular ones are all in them.
        if (!fixture) {
          const loading = loadNames();
          if (!q) await loading;
          const now = q ? [] : fromNames(field, q);
          if (stop.signal.aborted) return;
          if (now.length >= ENOUGH) return setShown(now);
        }
        load(field, q, fixture, stop.signal).then(
          (items) => {
            kept.set(key, items);
            if (!stop.signal.aborted) setShown(items);
          },
          () => {
            if (!stop.signal.aborted) setShown([]);
          },
        );
      },
      ready || !q ? 0 : WAIT_MS,
    );
    return () => {
      window.clearTimeout(wait);
      stop.abort();
    };
  }, [ask, key, field, q, fixture]);

  return ask ? (kept.get(key) ?? shown) : [];
}
