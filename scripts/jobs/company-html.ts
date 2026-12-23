// Writes every company page as a finished HTML file to R2 (src/features/jobs/lib/files/company-html.ts, docs/job-files.md
// "Finished company pages"), so a visit runs nothing on Vercel. The daily workflow runs it after the company pages are
// built; `bun scripts/site-build/lean-build.ts` must have run first (the pages link to its files).
//
//   bun scripts/jobs/company-html.ts                to R2 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)
//   bun scripts/jobs/company-html.ts --dir <folder> to a folder, with public/ and private/ in it
//   bun scripts/jobs/company-html.ts --from-files   the companies of the newest job files, not of the job database
//   bun scripts/jobs/company-html.ts --from-cache   the companies in COMPANY_PAGES_CACHE alone, with no database
//   bun scripts/jobs/company-html.ts --pages <n>    at most n pages this run (PAGES_A_DAY without it)
//
// Reads the shards from the job database (POSTGRES_URL or DATABASE_URL, or JOB_DB_DIR) through COMPANY_PAGES_CACHE,
// which the Company pages step has just filled, or with --from-files from the private bucket (R2_READ_ACCESS_KEY_ID,
// R2_READ_SECRET_ACCESS_KEY). COMPANY_ALERT_BOX=1 shows the job alert's email box.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { closeJobDb, jobDbConfigured, openJobDb } from "@/db/job-db";
import { LEAN_ASSET_MANIFEST, type LeanAssets } from "@/lean/assets";
import {
  founderCounts,
  localStore,
  r2Store,
  type FactStore,
} from "@/features/companies/lib/facts/store";
import { decodeJson } from "@/features/jobs/lib/companies/company-page-files";
import {
  cachedShardPages,
  loadShards,
  type ShardPages,
} from "@/features/jobs/lib/companies/company-page-shards";
import type { CompanyPageData } from "@/features/jobs/lib/companies/company-pages";
import { egressLine } from "@/features/jobs/lib/store/egress";
import { exportCompanyHtml, MANIFEST, shownPages } from "@/features/jobs/lib/files/company-html";
import { companyPagesFromFiles } from "@/features/jobs/lib/files/company-pages";
import { bucketName } from "@/features/jobs/lib/files/layout";
import { localSink, r2Sink, type FileSink } from "@/features/jobs/lib/files/sink";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";

function option(name: string): string | undefined {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
}

async function shardPages(): Promise<ShardPages[]> {
  if (process.argv.includes("--from-files"))
    return (await companyPagesFromFiles()).map(({ data }) =>
      decodeJson<ShardPages>(Buffer.from(data, "base64")),
    );
  const cacheDir = process.env.COMPANY_PAGES_CACHE?.trim() || null;
  if (process.argv.includes("--from-cache")) {
    if (!cacheDir) throw new Error("--from-cache needs COMPANY_PAGES_CACHE");
    return cachedShardPages(cacheDir);
  }
  if (!jobDbConfigured()) throw new Error("set POSTGRES_URL or JOB_DB_DIR");
  const shards = await loadShards(await openJobDb(2), {
    cacheDir,
  });
  await closeJobDb();
  return [...shards.values()].map(({ pages }) => pages);
}

async function target(): Promise<{
  sink: FileSink;
  previous: Uint8Array | null;
  facts: FactStore;
}> {
  const dir = option("--dir");
  if (dir) {
    const previous = await readFile(path.join(dir, "private", MANIFEST)).catch(() => null);
    return { sink: localSink(dir), previous, facts: localStore(dir) };
  }
  const config = r2ConfigFromEnv("write");
  if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY");
  const client = new R2Client(config, { usageBucket: bucketName("private") });
  return {
    sink: r2Sink(client),
    previous: await client.get(bucketName("private"), MANIFEST),
    facts: r2Store(client),
  };
}

async function main() {
  const started = Date.now();
  const limit = option("--pages") === undefined ? undefined : Number(option("--pages"));
  if (limit !== undefined && !(Number.isInteger(limit) && limit > 0))
    throw new Error("--pages takes a whole number");
  const assets = JSON.parse(
    await readFile(path.join(process.cwd(), "public", LEAN_ASSET_MANIFEST), "utf8"),
  ) as LeanAssets;
  const { sink, previous, facts } = await target();
  const founders = await founderCounts(facts);
  const companies = new Map<string, CompanyPageData>();
  for (const pages of await shardPages())
    for (const page of Object.values(pages)) companies.set(page.slug, page);
  const stats = await exportCompanyHtml(sink, {
    companies,
    assets,
    previous,
    alerts: process.env.COMPANY_ALERT_BOX?.trim() === "1",
    limit,
    shown: shownPages(),
    founders,
  });
  console.log(
    `company html: ${stats.written} of ${stats.pages} pages written (${(stats.bytes / 1024 ** 2).toFixed(1)} MB), ` +
      `${stats.waiting} changed ones wait for the next run, ${stats.on} of ${stats.companies} companies have one, ${stats.gone} gone pages, ` +
      `founders known for ${founders.size} companies, ` +
      `in ${Math.round((Date.now() - started) / 1000)}s; ${egressLine()}.`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`::error::company html: ${message.split("\nparams:")[0]?.slice(0, 300)}`);
  process.exit(1);
});
