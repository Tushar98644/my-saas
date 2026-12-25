// Run scripts/site-build/lean-build.ts first: the pages link to its files.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { picturesOnCdn } from "@/lib/assets/pictures-version";
import { option } from "./args";

process.env.JOBS_FROM_FILES = "1";
picturesOnCdn();

const { LEAN_ASSET_MANIFEST } = await import("@/lean/assets");
const { decodeJson } = await import("@/features/jobs/lib/companies/company-page-files");
const { exportJobLists, jobFilesSource, LISTS_MANIFEST } =
  await import("@/features/jobs/lib/files/job-lists");
const { LIVE_PAGES } = await import("@/features/jobs/lib/files/layout");
const { filesTarget } = await import("./files-target");

async function main() {
  const started = Date.now();
  const max = option("--max") === undefined ? undefined : Number(option("--max"));
  if (max !== undefined && !(Number.isInteger(max) && max > 0))
    throw new Error("--max takes a whole number");
  const { sink, read } = filesTarget();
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
      `(${(stats.bytes / 1024 ** 2).toFixed(1)} MB), ${stats.files} page files written, ` +
      `${stats.gone} moved, ${stats.repeats} left out as repeats, in ${Math.round((Date.now() - started) / 1000)}s.`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`::error::job lists: ${message.slice(0, 300)}`);
  process.exit(1);
});

export {};
