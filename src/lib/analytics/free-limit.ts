import { useEffect } from "react";
import { track } from "./client";
import type { FreeLimit } from "./events";

const met = new Set<FreeLimit>();

// Once a page load for each limit: a wall on every job opened would fill the page's one note.
export function limitReached(limit: FreeLimit): void {
  if (met.has(limit)) return;
  met.add(limit);
  track("free_limit_reached", { limit });
}

export function useLimitReached(limit: FreeLimit | false): void {
  useEffect(() => {
    if (limit) limitReached(limit);
  }, [limit]);
}
