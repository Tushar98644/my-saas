import { writeItem } from "@/lib/browser-storage";
import { queryFromAddress } from "../search/address";
import { queryParams } from "../data/types";

// Otto's welcome opens by itself until it gets an answer: a tour, a "no thanks" or Escape. After that a reload, the
// Back button or another visit never brings it up again; a page closed or reloaded before the answer does.
export const TOUR_SEEN_KEY = "otto.tour.board";

// No storage: welcomesNow() stays quiet in that browser too.
export const markTourSeen = () => void writeItem(TOUR_SEEN_KEY, "1");

// A first visit to the plain board. Someone who came for a job, a search or their saved jobs gets those instead.
export function welcomesNow(search: string): boolean {
  const params = new URLSearchParams(search);
  if (["job", "saved", "pro"].some((name) => params.has(name))) return false;
  if (queryParams(queryFromAddress(search))) return false;
  // Storage that throws can't remember an answer either: no welcome, or it would come back on every visit.
  try {
    return window.localStorage.getItem(TOUR_SEEN_KEY) === null;
  } catch {
    return false;
  }
}
