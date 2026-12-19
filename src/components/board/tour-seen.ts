import { queryFromAddress } from "./address";
import { queryParams } from "./types";

// Otto's welcome opens by itself until it gets an answer: a tour, a "no thanks" or Escape. After that a reload, the
// Back button or another visit never brings it up again; a page closed or reloaded before the answer does.
export const TOUR_SEEN_KEY = "otto.tour.board";

export function markTourSeen(): void {
  try {
    window.localStorage.setItem(TOUR_SEEN_KEY, "1");
  } catch {
    // No storage: welcomesNow() stays quiet in that browser too.
  }
}

// A first visit to the plain board. Someone who came for a job, a search or their saved jobs gets those instead.
export function welcomesNow(search: string): boolean {
  const params = new URLSearchParams(search);
  if (["job", "saved", "pro", "fixture"].some((name) => params.has(name))) return false;
  if (queryParams(queryFromAddress(search))) return false;
  try {
    return window.localStorage.getItem(TOUR_SEEN_KEY) === null;
  } catch {
    return false;
  }
}
