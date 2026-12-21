// Text as the job search reads it: folded words with single spaces. Its own module, so the browser can read typed
// words the same way without the rest of normalize.ts.
export function searchWords(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
