import { CHROME_STORE_URL } from "@/features/extension/lib/store";

// The save that brings the count to this asks for a rating, once, with nothing offered for it.
export const RATE_AFTER_SAVES = 3;

// The listing's reviews page; none on Edge, which installs from its own store.
export function reviewsUrl(
  userAgent: string,
  storeUrl: string | null = CHROME_STORE_URL,
): string | null {
  if (!storeUrl || /\bEdg\//.test(userAgent)) return null;
  return `${storeUrl.replace(/\/+$/, "")}/reviews`;
}

export function asksForRating(saveCount: number, userAgent: string): boolean {
  return saveCount === RATE_AFTER_SAVES && reviewsUrl(userAgent) !== null;
}
