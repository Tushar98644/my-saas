import { useSyncExternalStore } from "react";
import { readItem, writeItem } from "@/lib/browser-storage";
import type { JobLayout } from "./job-filters";

// v2 (2026-12-16): everyone opens on the new cards once, whatever they picked before.
export const JOBS_LAYOUT_KEY = "otto-jobs-layout-v2";

// Matches open as cards, one at a time (owner, 2026-12-16); the person's own pick wins.
function preferredLayout(): JobLayout {
  const saved = readItem(JOBS_LAYOUT_KEY);
  if (saved === "cards" || saved === "map") return saved;
  return "cards";
}

// The pick is read once; it changes only through keepLayout, on this page.
const noChange = () => () => {};

export function usePreferredLayout(): JobLayout {
  return useSyncExternalStore(noChange, preferredLayout, () => "cards");
}

export function keepLayout(layout: JobLayout): void {
  writeItem(JOBS_LAYOUT_KEY, layout);
}
