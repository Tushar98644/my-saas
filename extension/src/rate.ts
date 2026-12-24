import { CHROME_STORE_URL } from "@/features/extension/lib/store";

// The third save asks for a rating, once, with nothing offered for it.
const RATE_AFTER_SAVES = 3;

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
