import { doorOf, type PageDoor } from "@/features/board/lib/page-door";
import type { BoardQuery } from "../data/types";

// A search's first page is everyone's, the next ones need a free account and the rest Pro (doorOf). A page they may not
// see isn't even asked for: the first page is, and it stands blurred under the lock (page-lock.tsx).

// A new search keeps the words and filters before it, never the page: so a lock never outlives its search.
export const nextSearch = (now: BoardQuery, patch: Partial<BoardQuery>): BoardQuery => ({
  ...now,
  ...patch,
  page: patch.page ?? 1,
});

export type PageViewer = { signedIn: boolean; pro: boolean; loading: boolean };

// question: what to ask the server for. holding: whether the page is theirs isn't known yet. locked: what would open it.
// refused: the server said no to it, whatever the account read earlier says (signed out or Pro ended since).
export function lockOf<Query extends { page: number }>(
  query: Query,
  viewer: PageViewer,
  refused = false,
): { question: Query; holding: boolean; locked: PageDoor | null } {
  const door = doorOf(query.page);
  const opens = door === "account" ? viewer.signedIn : viewer.pro;
  if (!door || (opens && !refused)) return { question: query, holding: false, locked: null };
  const holding = viewer.loading && !refused;
  return { question: { ...query, page: 1 }, holding, locked: holding ? null : door };
}
