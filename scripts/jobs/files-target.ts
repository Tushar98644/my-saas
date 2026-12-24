import { readFile } from "node:fs/promises";
import path from "node:path";
import { bucketName } from "@/features/jobs/lib/files/layout";
import { localSink, r2Sink } from "@/features/jobs/lib/files/sink";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";
import { option } from "./args";

export function privateBucket() {
  const config = r2ConfigFromEnv("write");
  if (!config) throw new Error("set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY");
  return new R2Client(config, { usageBucket: bucketName("private") });
}

// With --dir a local run writes to that folder and reads its last files back from it.
export function filesTarget() {
  const dir = option("--dir");
  if (dir) {
    const read = (key: string) => readFile(path.join(dir, "private", key)).catch(() => null);
    return { sink: localSink(dir), read };
  }
  const client = privateBucket();
  return { sink: r2Sink(client), read: (key: string) => client.get(bucketName("private"), key) };
}
