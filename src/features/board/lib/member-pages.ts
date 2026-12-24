import { readJsonFile } from "@/features/jobs/lib/files/format";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { newestFiles } from "@/features/jobs/lib/files/read";
import { log } from "@/lib/log";
import { MINUTE_MS } from "@/lib/time";
import type { BoardResponse } from "./board";
import { companyShard, READY_SIZES, stillFresh } from "./ready";

// The next pages after the first, 2 to 10, of the whole list and of each single choice, worked out with the ready
// answers (docs/job-files.md "Members' pages") but kept in the private bucket: the API gives them once it knows who
// asks, and then needs none of the board's own files. Any other page is worked out when asked. A company's first page
// lies there too: in a public file all of them together were the whole list for anyone to take (2026-12-24).

export const MEMBER_PAGES_TO = 10;
export const MEMBER_PAGES = { index: "board/pages.br", pages: "board/pages.bin" };
// Each search's pages in the file: the second one's first byte, then where each ends.
export type MemberPages = { at: number; searches: Record<string, number[]> };
export const hasMemberPages = (search: string) => new URLSearchParams(search).size <= 1;

// They are written up to an hour after the run's other files: until then they are looked for again.
const AGAIN_MS = 10 * MINUTE_MS;
// What /company/<slug> opens with: every open company's first page of jobs, about 80 companies a file.
export type CompanyJobs = { at: number; companies: Record<string, BoardResponse> };
export const companyJobsFile = (slug: string) =>
  `board/company/${companyShard(slug, READY_SIZES)}.br`;

let held: { version: string; at: number; index: MemberPages | null } | null = null;

// asked: a search in the API's own spelling. Null when its page isn't among them.
export async function memberPage(asked: string, now = Date.now()): Promise<BoardResponse | null> {
  const params = new URLSearchParams(asked);
  const page = Number(params.get("page") ?? 1);
  params.delete("page");
  const search = params.toString();
  const company = params.get("company");
  if (company && params.size === 1 && page === 1) return companyPage(company, now);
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

async function companyPage(slug: string, now: number): Promise<BoardResponse | null> {
  if (!jobFilesOn()) return null;
  try {
    const bytes = await (await newestFiles()).read(companyJobsFile(slug));
    const file = bytes && readJsonFile<CompanyJobs>(bytes);
    if (!file || !stillFresh(file.at, "", now) || !Object.hasOwn(file.companies, slug)) return null;
    return file.companies[slug]!;
  } catch (error) {
    log.warn("board.company_jobs_failed", {}, error);
    return null;
  }
}
