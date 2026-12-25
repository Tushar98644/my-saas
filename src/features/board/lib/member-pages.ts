import { readJsonFile } from "@/features/jobs/lib/files/format";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";
import { newestFiles, type FilePart, type RunFiles } from "@/features/jobs/lib/files/read";
import { log } from "@/lib/log";
import { MINUTE_MS } from "@/lib/time";
import type { BoardResponse } from "./board";
import { companyShard, READY_SIZES, stillFresh } from "./ready";

// In the private bucket: in a public file they were the whole list for anyone to take.

export const MEMBER_PAGES_TO = 10;
export const MEMBER_PAGES = { index: "board/pages.br", pages: "board/pages.bin" };
// companies: in the pages file, where each group of companies starts, then where the last one ends.
export type MemberPages = { at: number; searches: Record<string, number[]>; companies?: number[] };
export const hasMemberPages = (search: string) => new URLSearchParams(search).size <= 1;

// They are written up to an hour after the run's other files: until then they are looked for again.
const AGAIN_MS = 10 * MINUTE_MS;
export type CompanyJobs = { at: number; companies: Record<string, BoardResponse> };
export const companyJobsFile = (slug: string) =>
  `board/company/${companyShard(slug, READY_SIZES)}.br`;

let held: { version: string; at: number; index: MemberPages | null } | null = null;

async function pagesIndex(files: RunFiles, now: number): Promise<MemberPages | null> {
  if (held?.version !== files.version || (!held.index && now - held.at > AGAIN_MS)) {
    const bytes = await files.read(MEMBER_PAGES.index);
    held = { version: files.version, at: now, index: bytes && readJsonFile(bytes) };
  }
  return held.index;
}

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
    const index = await pagesIndex(files, now);
    const [from, to] = index?.searches[search]?.slice(page - 2, page) ?? [];
    if (!index || from === undefined || to === undefined || !stillFresh(index.at, search, now))
      return null;
    const bytes = await files.read(MEMBER_PAGES.pages, { from, length: to - from });
    return bytes && readJsonFile(bytes);
  } catch (error) {
    // A run's files may be written a second time: the list is then read again.
    held = null;
    log.warn("board.member_page_failed", {}, error);
    return null;
  }
}

// The run's own list says how many groups it has: this server's number may be another.
function companyPart(places: readonly number[], slug: string): FilePart | null {
  const group = companyShard(slug, { ...READY_SIZES, companies: places.length - 1 });
  const [from = 0, to = 0] = places.slice(group, group + 2);
  return to > from ? { from, length: to - from } : null;
}

async function companyPage(slug: string, now: number): Promise<BoardResponse | null> {
  if (!jobFilesOn()) return null;
  try {
    const files = await newestFiles();
    // A run that lists its companies' places keeps them in the pages file; an older one, in a file a group.
    const places = (await pagesIndex(files, now))?.companies;
    const part = places && companyPart(places, slug);
    if (part === null) return null;
    const bytes = await files.read(places ? MEMBER_PAGES.pages : companyJobsFile(slug), part);
    const file = bytes && readJsonFile<CompanyJobs>(bytes);
    if (!file || !stillFresh(file.at, "", now) || !Object.hasOwn(file.companies, slug)) return null;
    return file.companies[slug]!;
  } catch (error) {
    held = null;
    log.warn("board.company_jobs_failed", {}, error);
    return null;
  }
}
