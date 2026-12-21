import { decodeJson, SHARDS } from "@/features/jobs/lib/companies/company-page-files";
import { jobFilesOn, LIVE_PAGES } from "./layout";
import { jobRun, privateObject, privateShard } from "./read";

// The company page shards of the newest run (export.ts writes them private: their lists hold apply links), as
// company-page-shards.ts exportCompanyPages reads rows from the database. Throws without the R2 read key, so a
// build never ships empty company pages by mistake.
export async function companyPagesFromFiles(): Promise<
  { shard: number; data: string; built_at: string }[]
> {
  const run = await jobRun();
  const out: { shard: number; data: string; built_at: string }[] = [];
  for (let shard = 0; shard < SHARDS; shard += 16) {
    const batch = await Promise.all(
      Array.from({ length: Math.min(16, SHARDS - shard) }, (_, i) =>
        privateShard(run, "company-pages", shard + i).then((bytes) => [shard + i, bytes] as const),
      ),
    );
    for (const [n, bytes] of batch) {
      if (bytes === null && n === 0 && out.length === 0)
        throw new Error("No company page files in R2 (or no R2 read key on this build)");
      if (bytes)
        out.push({
          shard: n,
          data: bytes.toString("base64"),
          built_at: new Date(run.meta.at).toISOString(),
        });
    }
  }
  return out;
}

// The companies whose finished page is up (company-html.ts writes the list after the pages): the only ones the site
// links to or lists for search engines. Null when there is no list yet, or no R2 read key: then every company counts.
const LIVE_KEPT_MS = 10 * 60_000;
let live: { at: number; slugs: Promise<ReadonlySet<string> | null> } | null = null;
export function liveCompanyPages(): Promise<ReadonlySet<string> | null> {
  if (!jobFilesOn()) return Promise.resolve(null);
  if (live && Date.now() - live.at < LIVE_KEPT_MS) return live.slugs;
  const slugs = privateObject(LIVE_PAGES).then(
    (bytes) => bytes && new Set(decodeJson<string[]>(bytes)),
  );
  // A failed read isn't kept.
  slugs.catch(() => (live = null));
  live = { at: Date.now(), slugs };
  return slugs;
}

export const forgetLivePages = () => {
  live = null;
};
