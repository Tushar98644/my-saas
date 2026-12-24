import { readPages } from "./paged";
import { hrmosListUrl, parseHrmos } from "./parsers/hrmos";

export const HRMOS_LIMITS = {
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
