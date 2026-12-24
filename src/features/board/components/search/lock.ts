import { doorOf, type PageDoor } from "@/features/board/lib/page-door";
import type { BoardQuery } from "../data/types";

// A page they may not see isn't even asked for: the first one stands blurred under the lock.

// Never the page, so a lock never outlives its search.
export const nextSearch = (now: BoardQuery, patch: Partial<BoardQuery>): BoardQuery => ({
  ...now,
  ...patch,
  page: patch.page ?? 1,
});

export type PageViewer = { signedIn: boolean; pro: boolean; loading: boolean };

// holding: not known yet whether the page is theirs. refused: the server said no to it.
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
