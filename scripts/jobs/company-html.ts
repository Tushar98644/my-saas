// Run scripts/site-build/lean-build.ts first: the pages link to its files.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { closeJobDb, jobDbConfigured, openJobDb } from "@/db/job-db";
import { LEAN_ASSET_MANIFEST, type LeanAssets } from "@/lean/assets";
import { loadLogos, logoIndex } from "@/features/companies/lib/facts/logos";
import {
  companyAbouts,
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
import { LISTS_MANIFEST, openLists } from "@/features/jobs/lib/files/job-lists";
import { bucketName } from "@/features/jobs/lib/files/layout";
import { localSink, r2Sink, type FileSink } from "@/features/jobs/lib/files/sink";
import { sponsorLines, SPONSORS_MANIFEST } from "@/features/jobs/lib/files/visa-sponsors";
import { picturesOnCdn } from "@/lib/assets/pictures-version";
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
  lists: Uint8Array | null;
  sponsors: Uint8Array | null;
  facts: FactStore;
}> {
  const dir = option("--dir");
  if (dir) {
    const held = (file: string) => readFile(path.join(dir, "private", file)).catch(() => null);
    const [previous, lists, sponsors] = await Promise.all([
      held(MANIFEST),
      held(LISTS_MANIFEST),
      held(SPONSORS_MANIFEST),
    ]);
    return { sink: localSink(dir), previous, lists, sponsors, facts: localStore(dir) };
  }
  const config = r2ConfigFromEnv("write");
  if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY");
  const client = new R2Client(config, { usageBucket: bucketName("private") });
  return {
    sink: r2Sink(client),
    previous: await client.get(bucketName("private"), MANIFEST),
    lists: await client.get(bucketName("private"), LISTS_MANIFEST),
    sponsors: await client.get(bucketName("private"), SPONSORS_MANIFEST),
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
  const { sink, previous, lists, sponsors, facts } = await target();
  const [founders, abouts] = await Promise.all([founderCounts(facts), companyAbouts(facts)]);
  const companies = new Map<string, CompanyPageData>();
  for (const pages of await shardPages())
    for (const page of Object.values(pages)) companies.set(page.slug, page);
  picturesOnCdn();
  process.env.JOBS_FROM_FILES = "1";
  await loadLogos();
  const logos = Object.keys(logoIndex()).length;
  if (logos === 0 && !option("--dir"))
    throw new Error("the list of logos can't be read; nothing was written.");
  const stats = await exportCompanyHtml(sink, {
    companies,
    assets,
    previous,
    alerts: process.env.COMPANY_ALERT_BOX?.trim() === "1",
    limit,
    shown: shownPages(),
    founders,
    abouts,
    lists: new Set(openLists(lists)),
    visa: sponsorLines(sponsors),
  });
  console.log(
    `company html: ${stats.written} of ${stats.pages} pages written (${(stats.bytes / 1024 ** 2).toFixed(1)} MB), ` +
      `${stats.waiting} changed ones wait for the next run, ${stats.on} of ${stats.companies} companies have one, ${stats.gone} gone pages, ` +
      `facts known for ${abouts.size} companies, founders for ${founders.size}, logos for ${logos}, ` +
      `in ${Math.round((Date.now() - started) / 1000)}s; ${egressLine()}.`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`::error::company html: ${message.split("\nparams:")[0]?.slice(0, 300)}`);
  process.exit(1);
});
