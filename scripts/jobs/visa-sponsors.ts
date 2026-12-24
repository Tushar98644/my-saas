// Run after job-lists.ts, whose run puts the files these pages link to in place.
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Db } from "@/db/client";
import { picturesOnCdn } from "@/lib/assets/pictures-version";

process.env.JOBS_FROM_FILES = "1";
picturesOnCdn();

const { LEAN_ASSET_MANIFEST } = await import("@/lean/assets");
const { boardData } = await import("@/features/board/lib/data");
const { keepEveryRow } = await import("@/features/board/lib/board-file");
const { preparedFor } = await import("@/features/board/lib/search");
const { decodeJson } = await import("@/features/jobs/lib/companies/company-page-files");
const { LISTS_MANIFEST, openLists } = await import("@/features/jobs/lib/files/job-lists");
const { LIVE_PAGES } = await import("@/features/jobs/lib/files/layout");
const { jobRun } = await import("@/features/jobs/lib/files/read");
const { exportVisaSponsors, SPONSORS_MANIFEST, sponsorsHiring } =
  await import("@/features/jobs/lib/files/visa-sponsors");
const { filesTarget } = await import("./files-target");

async function main() {
  const now = Date.now();
  const run = await jobRun();
  if (!run.meta.registers) {
    console.log("::notice::visa sponsors: these job files don't say when the registers were read.");
    process.exit(0);
  }
  const { sink, read } = filesTarget();
  const [assets, previous, live, lists] = await Promise.all([
    readFile(path.join(process.cwd(), "public", LEAN_ASSET_MANIFEST), "utf8"),
    read(SPONSORS_MANIFEST),
    read(LIVE_PAGES),
    read(LISTS_MANIFEST),
  ]);
  keepEveryRow();
  // In files mode the board reads no database.
  const prep = preparedFor(await boardData({} as Db), now);
  const { sponsors, unsure } = await sponsorsHiring(run, prep, now);
  const stats = await exportVisaSponsors(sink, {
    sponsors,
    readAt: run.meta.registers.readAt,
    companyPages: new Set(live ? decodeJson<string[]>(live) : []),
    lists: new Set(openLists(lists)),
    assets: JSON.parse(assets),
    previous,
    now,
  });
  if (unsure.length > 0)
    console.log(`Two employers may go by one name, so no page: ${unsure.join(", ")}.`);
  console.log(
    `visa sponsors: ${stats.pages} companies with ${stats.jobs} jobs that could be sponsored, ` +
      `${stats.written} files written, ${stats.gone} gone, in ${Math.round((Date.now() - now) / 1000)}s.`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`::error::visa sponsors: ${message.slice(0, 300)}`);
  process.exit(1);
});

export {};
