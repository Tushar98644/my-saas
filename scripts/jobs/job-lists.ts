// Run scripts/site-build/lean-build.ts first: the pages link to its files.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { picturesOnCdn } from "@/lib/assets/pictures-version";

process.env.JOBS_FROM_FILES = "1";
picturesOnCdn();

const { LEAN_ASSET_MANIFEST } = await import("@/lean/assets");
const { decodeJson } = await import("@/features/jobs/lib/companies/company-page-files");
const { exportJobLists, jobFilesSource, LISTS_MANIFEST } =
  await import("@/features/jobs/lib/files/job-lists");
const { bucketName, LIVE_PAGES } = await import("@/features/jobs/lib/files/layout");
const { localSink, r2Sink } = await import("@/features/jobs/lib/files/sink");
const { R2Client, r2ConfigFromEnv } = await import("@/lib/r2/client");

function option(name: string): string | undefined {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
}

async function target() {
  const dir = option("--dir");
  if (dir) {
    const read = (key: string) => readFile(path.join(dir, "private", key)).catch(() => null);
    return { sink: localSink(dir), read };
  }
  const config = r2ConfigFromEnv("write");
  if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY");
  const client = new R2Client(config, { usageBucket: bucketName("private") });
  return { sink: r2Sink(client), read: (key: string) => client.get(bucketName("private"), key) };
}

async function main() {
  const started = Date.now();
  const max = option("--max") === undefined ? undefined : Number(option("--max"));
  if (max !== undefined && !(Number.isInteger(max) && max > 0))
    throw new Error("--max takes a whole number");
  const { sink, read } = await target();
  const [assets, previous, live] = await Promise.all([
    readFile(path.join(process.cwd(), "public", LEAN_ASSET_MANIFEST), "utf8"),
    read(LISTS_MANIFEST),
    read(LIVE_PAGES),
  ]);
  const stats = await exportJobLists(sink, {
    source: await jobFilesSource(started),
    companyPages: new Set(live ? decodeJson<string[]>(live) : []),
    assets: JSON.parse(assets),
    previous,
    now: started,
    max,
  });
  console.log(
    `job lists: ${stats.lists} lists over ${stats.jobs} jobs, ${stats.written} pages written ` +
      `(${(stats.bytes / 1024 ** 2).toFixed(1)} MB), ${stats.gone} moved, ${stats.repeats} left out as repeats, in ${Math.round((Date.now() - started) / 1000)}s.`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`::error::job lists: ${message.slice(0, 300)}`);
  process.exit(1);
});

export {};
