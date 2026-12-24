import { useSyncExternalStore } from "react";
import { readItem, writeItem } from "@/lib/browser-storage";
import type { JobLayout } from "./job-filters";

const JOBS_LAYOUT_KEY = "otto-jobs-layout-v2";

function preferredLayout(): JobLayout {
  const saved = readItem(JOBS_LAYOUT_KEY);
  if (saved === "cards" || saved === "map") return saved;
  return "cards";
}

const noChange = () => () => {};

export function usePreferredLayout(): JobLayout {
  return useSyncExternalStore(noChange, preferredLayout, () => "cards");
}

export function keepLayout(layout: JobLayout): void {
  writeItem(JOBS_LAYOUT_KEY, layout);
}
