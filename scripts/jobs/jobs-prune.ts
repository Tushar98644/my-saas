// Deletes the job files of the runs before the live one from R2, once nobody reads them any more (company-details.yml,
// hours after the daily export; src/features/jobs/lib/files/prune.ts). A later run, still being written, and the run
// the ready answers are of stay. Nothing is deleted while the live run is younger than an hour, or can't be read.
//   bun scripts/jobs/jobs-prune.ts     (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)
import { bucketName } from "@/features/jobs/lib/files/layout";
import { liveRun, pruneBuckets, runBefore } from "@/features/jobs/lib/files/prune";
import { NEWEST_ANSWERS, type NewestAnswers } from "@/features/board/lib/ready";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";
import { HOUR_MS } from "@/lib/time";

async function main() {
  const config = r2ConfigFromEnv("write");
  if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY.");
  const client = new R2Client(config, { usageBucket: bucketName("private") });
  const live = await liveRun(client);
  const bytes = await client.get(bucketName("public"), NEWEST_ANSWERS);
  const answers = bytes ? (JSON.parse(bytes.toString("utf8")) as NewestAnswers) : null;
  if (!live || !answers || Date.now() - live.at < HOUR_MS) {
    console.log("job files: no run old enough to delete another for; nothing deleted.");
    return;
  }
  await pruneBuckets(
    client,
    (run) => run !== answers.version && runBefore(run, live.version),
    (line) => console.log(`job files: ${live.version} is live; ${line}`),
  );
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error);
    process.exit(1);
  },
);
