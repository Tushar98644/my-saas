"use client";

import { useEffect, useState } from "react";
import { suggestUrl, type SuggestField, type SuggestItem, type SuggestResponse } from "./types";

const WAIT_MS = 150;
const MIN = 2;
const kept = new Map<string, SuggestItem[]>();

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
    const ready = kept.get(key);
    const wait = window.setTimeout(
      () => {
        if (ready) return setShown(ready);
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
