import { getDb } from "@/db/client";
import { closeJobDb, jobDbDir, openJobDb } from "@/db/job-db";
import "@/features/jobs/lib/job-titles/kind-model-file";
import { rebuildMatchIndex } from "@/features/jobs/lib/match/match-index";
import { refreshVisaRegisters } from "@/features/jobs/lib/facts/visa-registers";

async function main() {
  const db = jobDbDir()
    ? await openJobDb(1)
    : process.env.DATABASE_URL
      ? await getDb()
      : await (await import("@/db/local")).openLocalDb();
  const now = Date.now();
  console.log(await refreshVisaRegisters(db, now));
  console.log({ indexed: await rebuildMatchIndex(db, now, { full: true }) });
  await closeJobDb();
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
