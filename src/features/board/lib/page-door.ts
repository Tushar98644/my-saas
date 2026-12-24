// The texts say 120 too: board.json, board-home.json, board-pricing.json and board-meta.json.
export const FREE_PAGES = 120;

export type PageDoor = "account" | "pro";

export const doorOf = (page: number): PageDoor | null =>
  page <= 1 ? null : page <= FREE_PAGES ? "account" : "pro";
