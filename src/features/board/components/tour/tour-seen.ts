import { writeItem } from "@/lib/browser-storage";
import { queryFromAddress } from "../search/address";
import { queryParams } from "../data/types";

export const TOUR_SEEN_KEY = "otto.tour.board";

export const markTourSeen = () => void writeItem(TOUR_SEEN_KEY, "1");

export function welcomesNow(search: string): boolean {
  const params = new URLSearchParams(search);
  if (["job", "saved", "pro"].some((name) => params.has(name))) return false;
  if (queryParams(queryFromAddress(search))) return false;
  // Storage that throws can't remember an answer: no welcome, or it would come back on every visit.
  try {
    return window.localStorage.getItem(TOUR_SEEN_KEY) === null;
  } catch {
    return false;
  }
}
