// The collectors' files between the Daily workflow's jobs, through the private R2 bucket
// (src/features/jobs/lib/read/collect-files.ts, docs/job-files.md "Collectors"). R2_ACCOUNT_ID, R2_ACCESS_KEY_ID,
// R2_SECRET_ACCESS_KEY, and GitHub's own GITHUB_RUN_ID and GITHUB_RUN_ATTEMPT.
//   bun scripts/jobs/collect-files.ts held        prints what both buckets hold, for every collector's R2_HELD_FILE
//   bun scripts/jobs/collect-files.ts put FILE    a collector's file up, if it wrote one; refused past 5 GB (sink.ts)
//   bun scripts/jobs/collect-files.ts get DIR     every collector's newest file of this run into DIR
//   bun scripts/jobs/collect-files.ts drop        deletes this run's files and older ones, once their jobs are saved
import { existsSync } from "node:fs";
import { bucketName } from "@/features/jobs/lib/files/layout";
import { heldBytes, r2Sink } from "@/features/jobs/lib/files/sink";
import {
  dropCollected,
  fetchCollected,
  sendCollected,
} from "@/features/jobs/lib/read/collect-files";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";

async function main() {
  const [command, target] = process.argv.slice(2);
  const config = r2ConfigFromEnv("write");
  if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY.");
  const client = new R2Client(config, { usageBucket: bucketName("private") });
  if (command === "held") return console.log(await heldBytes(client));

  const run = Number(process.env.GITHUB_RUN_ID);
  const attempt = Number(process.env.GITHUB_RUN_ATTEMPT ?? 1);
  if (!(run > 0 && attempt > 0)) throw new Error("set GITHUB_RUN_ID and GITHUB_RUN_ATTEMPT.");
  if (command === "put" && target) {
    if (!existsSync(target)) return console.log("::warning::Nothing was read: no file to send.");
    const bytes = await sendCollected(r2Sink(client), target, { run, attempt });
    console.log(`Sent ${(bytes / 1024 ** 2).toFixed(1)} MB.`);
  } else if (command === "get" && target) {
    const { files, failed } = await fetchCollected(client, run, target);
    console.log(`Fetched ${files.length} files: ${files.join(", ") || "none"}.`);
    if (failed.length > 0) throw new Error(`could not fetch ${failed.join(", ")}.`);
  } else if (command === "drop") {
    console.log(`Deleted ${await dropCollected(client, run)} files.`);
  } else throw new Error("takes held, put FILE, get DIR or drop.");
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(
      `::error::Collectors' files: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exit(1);
  },
);
