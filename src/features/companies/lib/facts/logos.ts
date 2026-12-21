import { readJsonFile } from "@/features/jobs/lib/files/format";
import { DEFAULT_DATA_URL, jobFilesOn } from "@/features/jobs/lib/files/layout";
import { keptPublicFile } from "@/features/jobs/lib/files/read";
import { log } from "@/lib/log";
import { LOGO_INDEX, LOGOS_KEPT_MS, logoKey } from "./store";

// Which companies have a logo (store.ts LOGO_INDEX: slug -> the picture's version), kept 10 minutes per instance. The
// browser reads the pictures themselves from the public bucket, never through this site.

let known: { bytes: Buffer | null; index: Record<string, string> } = { bytes: null, index: {} };

export async function loadLogos(): Promise<void> {
  if (!jobFilesOn()) return;
  try {
    const bytes = await keptPublicFile(LOGO_INDEX, LOGOS_KEPT_MS);
    if (bytes !== known.bytes)
      known = { bytes, index: bytes ? readJsonFile<Record<string, string>>(bytes) : {} };
  } catch (error) {
    // Logos are an extra: the first letter stands in.
    log.warn("company_logos.read_failed", {}, error);
  }
}

// The slugs that have a logo; a new object whenever the list is read again.
export const logoIndex = (): Readonly<Record<string, string>> => known.index;

// The address of a company's logo, or null. Call loadLogos first (board/data.ts does).
export function logoOf(slug: string | null): string | null {
  if (!slug || !Object.hasOwn(known.index, slug)) return null;
  const base =
    process.env.COMPANY_LOGOS_URL?.trim() ||
    `${(process.env.JOBS_DATA_URL?.trim() || DEFAULT_DATA_URL).replace(/\/$/, "")}/company-logos`;
  return `${base}/${encodeURIComponent(logoKey(slug).slice("company-logos/".length))}?v=${known.index[slug]}`;
}
