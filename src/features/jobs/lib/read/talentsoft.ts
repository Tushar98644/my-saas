import { readPages } from "./paged";
import { parseTalentsoft, talentsoftListUrl } from "./parsers/talentsoft";

// Talentsoft career sites (parsers/talentsoft.ts): about 10 jobs a page, read every other day (ingest.ts refreshAfter).
// The post is read live when someone opens the job (full-post.ts).
export const TALENTSOFT_LIMITS = {
  perBoard: 3_000,
  // The biggest site seen, SPIE's, has 1,274 jobs on 107 pages of about 3 s each.
  readMs: 12 * 60_000,
  saveMarginMs: 15_000,
} as const;

export const readTalentsoft = (
  token: string,
  company: string,
  get: { text: (url: URL) => Promise<string> },
  deadline: number,
) =>
  readPages(
    async (page) =>
      parseTalentsoft(await get.text(new URL(talentsoftListUrl(token, page))), company, token),
    TALENTSOFT_LIMITS,
    deadline,
  );
