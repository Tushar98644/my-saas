// Deletes the job files of the runs before the live one from R2, once nobody reads them any more (company-details.yml,
// hours after the daily export; src/features/jobs/lib/files/prune.ts). A later run, still being written, and the run
// the ready answers are of stay. Nothing is deleted while the live run is younger than an hour, or can't be read.
//   bun scripts/jobs/jobs-prune.ts     (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)
import { bucketName } from "@/features/jobs/lib/files/layout";
import { pruneBuckets, runBefore, runsInUse } from "@/features/jobs/lib/files/prune";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";
import { HOUR_MS } from "@/lib/time";

async function main() {
  const config = r2ConfigFromEnv("write");
  if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY.");
  const client = new R2Client(config, { usageBucket: bucketName("private") });
  const used = await runsInUse(client);
  if (!used?.answers || Date.now() - used.live.at < HOUR_MS) {
    console.log("job files: no run old enough to delete another for; nothing deleted.");
    return;
  }
  await pruneBuckets(
    client,
    (run) => !used.uses(run) && runBefore(run, used.live.version),
    (line) => console.log(`job files: ${used.live.version} is live; ${line}`),
  );
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error);
    process.exit(1);
  },
);
