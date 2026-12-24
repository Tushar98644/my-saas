"use client";

import { useSyncExternalStore } from "react";
import { MAX_JOB_PAGE } from "@/features/jobs/lib/types";

const listeners = new Set<() => void>();

function read(): number {
  const page = Number(new URLSearchParams(window.location.search).get("page"));
  return Number.isInteger(page) && page > 0 && page <= MAX_JOB_PAGE ? page : 1;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

export const usePageNumber = () => useSyncExternalStore(subscribe, read, () => 1);

export function setPageNumber(page: number, push = false) {
  const url = new URL(window.location.href);
  if (page > 1) url.searchParams.set("page", String(page));
  else url.searchParams.delete("page");
  if (url.href === window.location.href) return;
  window.history[push ? "pushState" : "replaceState"](null, "", url);
  for (const listener of listeners) listener();
}
