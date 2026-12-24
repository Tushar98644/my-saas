import { readPages } from "./paged";
import { parseTalentsoft, talentsoftListUrl } from "./parsers/talentsoft";

export const TALENTSOFT_LIMITS = {
  perBoard: 3_000,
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
