import { readPages } from "./paged";
import { hrmosListUrl, parseHrmos } from "./parsers/hrmos";

// HRMOS careers pages (parsers/hrmos.ts): 100 jobs a page, read every other day (ingest.ts refreshAfter). The post is
// read live when someone opens the job (full-post.ts).
export const HRMOS_LIMITS = {
  // 50 pages at 1 s a request.
  perBoard: 5_000,
  readMs: 8 * 60_000,
  saveMarginMs: 15_000,
} as const;

export const readHrmos = (
  token: string,
  company: string,
  get: { text: (url: URL) => Promise<string> },
  deadline: number,
) =>
  readPages(
    async (page) => parseHrmos(await get.text(new URL(hrmosListUrl(token, page))), company),
    HRMOS_LIMITS,
    deadline,
  );
