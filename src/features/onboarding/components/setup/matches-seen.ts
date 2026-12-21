"use client";

import { useSyncExternalStore } from "react";
import { browserStorage, readItem } from "@/lib/browser-storage";

// The last first-run step ticks once the Jobs tab has shown this account its matches, on this device.
const keyOf = (userId: string) => `otto.matches-seen.${userId}`;
const listeners = new Set<() => void>();

export function markMatchesSeen(userId: string): void {
  if (readItem(keyOf(userId)) !== null) return;
  try {
    browserStorage()?.setItem(keyOf(userId), new Date().toISOString());
  } catch {
    return;
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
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
