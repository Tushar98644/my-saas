// The last few searches, kept on this device only.
export type RecentSearch = { q: string; where: string };
const KEY = "board-recent";
const MAX = 5;

export function recentSearches(): RecentSearch[] {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(kept)) return [];
    return kept.filter(
      (r): r is RecentSearch => typeof r?.q === "string" && typeof r?.where === "string",
    );
  } catch {
    return [];
  }
}

const same = (a: RecentSearch, b: RecentSearch) =>
  a.q.toLowerCase() === b.q.toLowerCase() && a.where.toLowerCase() === b.where.toLowerCase();

export function rememberSearch(q: string, where: string) {
  const search = { q: q.trim(), where: where.trim() };
  if (!search.q && !search.where) return;
  try {
    const next = [search, ...recentSearches().filter((r) => !same(r, search))].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
}

export function forgetSearches() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
}
