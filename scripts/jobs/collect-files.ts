import { existsSync, readdirSync } from "node:fs";
import { bucketName } from "@/features/jobs/lib/files/layout";
import { heldBytes, r2Sink } from "@/features/jobs/lib/files/sink";
import { dropCollected, sendCollected } from "@/features/jobs/lib/read/collect-files";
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
  } else if (command === "drop" && target) {
    const merged = existsSync(target) ? readdirSync(target) : [];
    console.log(`Deleted ${await dropCollected(client, run, merged)} files.`);
  } else throw new Error("takes held, put FILE or drop DIR.");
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
