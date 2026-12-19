// Writes every company page as a finished HTML file to R2 (src/lib/job-files/company-html.ts, docs/job-files.md
// "Finished company pages"), so a visit runs nothing on Vercel. The daily workflow runs it after the company pages are
// built; `bun scripts/lean-build.ts` must have run first (the pages link to its files).
//
//   bun scripts/company-html.ts                to R2 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)
//   bun scripts/company-html.ts --dir <folder> to a folder, with public/ and private/ in it
//
// Reads the shards from the job database (POSTGRES_URL or DATABASE_URL, or JOB_DB_DIR) through COMPANY_PAGES_CACHE,
// which the Company pages step has just filled. COMPANY_ALERT_BOX=1 shows the job alert's email box.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { closeJobDb, jobDbConfigured, openJobDb } from "@/db/job-db";
import { LEAN_ASSET_MANIFEST, type LeanAssets } from "@/lean/assets";
import { loadShards } from "@/lib/job-feed/company-page-shards";
import type { CompanyPageData } from "@/lib/job-feed/company-pages";
import { egressLine } from "@/lib/job-feed/egress";
import { exportCompanyHtml, MANIFEST } from "@/lib/job-files/company-html";
import { bucketName } from "@/lib/job-files/layout";
import { localSink, r2Sink, type FileSink } from "@/lib/job-files/sink";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";

async function target(): Promise<{ sink: FileSink; previous: Uint8Array | null }> {
  const at = process.argv.indexOf("--dir");
  const dir = at > 0 ? process.argv[at + 1] : undefined;
  if (dir) {
    const previous = await readFile(path.join(dir, "private", MANIFEST)).catch(() => null);
    return { sink: localSink(dir), previous };
  }
  const config = r2ConfigFromEnv("write");
  if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY");
  const client = new R2Client(config);
  return {
    sink: r2Sink(client),
    previous: await client.get(bucketName("private"), MANIFEST),
  };
}

async function main() {
  const started = Date.now();
  if (!jobDbConfigured()) throw new Error("set POSTGRES_URL or JOB_DB_DIR");
  const assets = JSON.parse(
    await readFile(path.join(process.cwd(), "public", LEAN_ASSET_MANIFEST), "utf8"),
  ) as LeanAssets;
  const { sink, previous } = await target();
  const shards = await loadShards(await openJobDb(2), {
    cacheDir: process.env.COMPANY_PAGES_CACHE?.trim() || null,
  });
  await closeJobDb();
  const companies = new Map<string, CompanyPageData>();
  for (const { pages } of shards.values())
    for (const page of Object.values(pages)) companies.set(page.slug, page);
  const stats = await exportCompanyHtml(sink, {
    companies,
    assets,
    previous,
    alerts: process.env.COMPANY_ALERT_BOX?.trim() === "1",
  });
  console.log(
    `company html: ${stats.written} of ${stats.pages} pages written (${(stats.bytes / 1024 ** 2).toFixed(1)} MB), ` +
      `${stats.waiting} changed ones wait for the next run, ${stats.companies} companies, ${stats.gone} gone pages, ` +
      `in ${Math.round((Date.now() - started) / 1000)}s; ${egressLine()}.`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`::error::company html: ${message.split("\nparams:")[0]?.slice(0, 300)}`);
  process.exit(1);
});
