import { SHARDS } from "@/lib/job-feed/company-page-files";
import { jobRun, privateFile } from "./read";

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
        privateFile(`company-pages/${shard + i}.br`).then((bytes) => [shard + i, bytes] as const),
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
