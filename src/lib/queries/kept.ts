"use client";

import type { QueryClient } from "@tanstack/react-query";
import { sessionHint, sessionHintOf } from "@/features/account/components/sign-in/session-hint";
import { readJsonItem, removeItem, writeItem } from "@/lib/browser-storage";
import { APPLICATIONS, ASKS_KEY, SAVED_JOBS, SAVED_POSTS, WORK_PROFILE, WRITINGS } from "./keys";

const KEY = "otto.app.1";
const KEPT_MS = 24 * 60 * 60_000;
const MAX_CHARS = 600_000;
const LISTS = new Set<unknown>(
  [APPLICATIONS, SAVED_JOBS, SAVED_POSTS, WORK_PROFILE, WRITINGS].map(([name]) => name),
);

type Entry = { key: readonly unknown[]; data: unknown; at: number };
type Kept = { userId: string; entries: Entry[] };

export function keepLists(client: QueryClient, userId: string): void {
  // Signed out or deleted since: nothing of the account may stay.
  if (sessionHint() !== sessionHintOf(userId)) return forgetKept();
  const entries = client
    .getQueryCache()
    .getAll()
    .filter(({ queryKey, state }) => LISTS.has(queryKey[0]) && queryKey[1] === userId && state.data)
    .map(({ queryKey, state }): Entry => ({
      key: queryKey,
      data: state.data,
      at: state.dataUpdatedAt,
    }));
  if (entries.length === 0) return;
  const text = JSON.stringify({ userId, entries } satisfies Kept);
  if (text.length > MAX_CHARS || !writeItem(KEY, text)) forgetKept();
}

export function recallLists(client: QueryClient, now = Date.now()): void {
  const kept = readJsonItem(KEY) as Kept | null;
  if (!kept || !Array.isArray(kept.entries)) return;
  if (sessionHintOf(kept.userId) !== sessionHint()) return forgetKept();
  for (const { key, data, at } of kept.entries)
    if (now - at < KEPT_MS && client.getQueryData(key) === undefined)
      client.setQueryData(key, data, { updatedAt: at });
}

export function forgetKept(): void {
  removeItem(KEY);
  removeItem(ASKS_KEY);
}
