"use client";

import { useSyncExternalStore } from "react";
import { browserStorage, readItem } from "@/lib/browser-storage";
import { createListeners } from "@/lib/listeners";

const keyOf = (userId: string) => `otto.matches-seen.${userId}`;
const { notify, subscribe } = createListeners({ storage: true });

export function markMatchesSeen(userId: string): void {
  if (readItem(keyOf(userId)) !== null) return;
  try {
    browserStorage()?.setItem(keyOf(userId), new Date().toISOString());
  } catch {
    return;
  }
  notify();
}

export function useMatchesSeen(userId: string | null): boolean {
  return useSyncExternalStore(
    subscribe,
    () => userId !== null && readItem(keyOf(userId)) !== null,
    () => false,
  );
}

export function matchesSeenBefore(userId: string): boolean {
  return readItem(keyOf(userId)) !== null;
}
