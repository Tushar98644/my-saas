// Who may see a page of a search (owner, 2026-12-22): anyone the first, a free account up to this one, Pro the rest. The
// texts say 10 too (board.json, board-home.json, board-pricing.json, board-meta.json and the other languages).
export const FREE_PAGES = 10;

export type PageDoor = "account" | "pro";

export const doorOf = (page: number): PageDoor | null =>
  page <= 1 ? null : page <= FREE_PAGES ? "account" : "pro";
