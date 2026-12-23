import { readJsonFile } from "@/features/jobs/lib/files/format";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { newestFiles } from "@/features/jobs/lib/files/read";
import { log } from "@/lib/log";
import { MINUTE_MS } from "@/lib/time";
import type { boardPage } from "./board";
import { stillFresh } from "./ready";

// The next pages after the first, 2 to 10, of the whole list and of each single choice, worked out with the ready
// answers (docs/job-files.md "Members' pages") but kept in the private bucket: the API gives them once it knows who
// asks, and then needs none of the board's own files. Any other page is worked out when asked.

export const MEMBER_PAGES_TO = 10;
export const MEMBER_PAGES = { index: "board/pages.br", pages: "board/pages.bin" };
// Each search's pages in the file: the second one's first byte, then where each ends.
export type MemberPages = { at: number; searches: Record<string, number[]> };
export const hasMemberPages = (search: string) => new URLSearchParams(search).size <= 1;

// They are written up to an hour after the run's other files: until then they are looked for again.
const AGAIN_MS = 10 * MINUTE_MS;
let held: { version: string; at: number; index: MemberPages | null } | null = null;

// asked: a search in the API's own spelling. Null when its page isn't among them.
export async function memberPage(
  asked: string,
  now = Date.now(),
): Promise<Awaited<ReturnType<typeof boardPage>> | null> {
  const params = new URLSearchParams(asked);
  const page = Number(params.get("page") ?? 1);
  params.delete("page");
  const search = params.toString();
  if (!jobFilesOn() || page < 2 || page > MEMBER_PAGES_TO || !hasMemberPages(search)) return null;
  try {
    const files = await newestFiles();
    if (held?.version !== files.version || (!held.index && now - held.at > AGAIN_MS)) {
      const bytes = await files.read(MEMBER_PAGES.index);
      held = { version: files.version, at: now, index: bytes && readJsonFile(bytes) };
    }
    const { index } = held;
    const [from, to] = index?.searches[search]?.slice(page - 2, page) ?? [];
    if (!index || from === undefined || to === undefined || !stillFresh(index.at, search, now))
      return null;
    const bytes = await files.read(MEMBER_PAGES.pages, { from, length: to - from });
    return bytes && readJsonFile(bytes);
  } catch (error) {
    log.warn("board.member_page_failed", {}, error);
    return null;
  }
}
