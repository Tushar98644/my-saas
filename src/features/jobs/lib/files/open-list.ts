import { decodeJson } from "@/features/jobs/lib/companies/company-page-files";
import { log } from "@/lib/log";
import { jobFilesOn } from "./layout";
import { privateObject } from "./read";

// Same as in job-lists.ts, which would bring its page printing into a function.
const LISTS_MANIFEST = "job-lists/manifest.br";
export async function hasJobList(page: string): Promise<boolean> {
  if (!jobFilesOn()) return false;
  try {
    const bytes = await privateObject(LISTS_MANIFEST);
    if (!bytes) return false;
    const { pages } = decodeJson<{ pages: Record<string, string> }>(bytes);
    return Object.hasOwn(pages, page) && pages[page] !== "moved";
  } catch (error) {
    log.warn("job_lists.manifest_unread", {}, error);
    return false;
  }
}
