import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Db } from "@/db/client";
import { exportJobFiles } from "@/features/jobs/lib/files/export";
import { resetJobFiles } from "@/features/jobs/lib/files/read";
import { localSink } from "@/features/jobs/lib/files/sink";

// Writes the stored jobs as job files and makes the app read them, as production does.
export async function serveJobFiles(
  db: Db,
  now: number,
  run = "test",
): Promise<() => Promise<void>> {
  delete process.env.JOBS_FROM_FILES;
  const dir = await mkdtemp(path.join(os.tmpdir(), "job-files-"));
  await exportJobFiles(db, localSink(dir), { now, run });
  process.env.JOBS_FROM_FILES = "1";
  process.env.JOB_FILES_DIR = dir;
  resetJobFiles();
  return async () => {
    delete process.env.JOBS_FROM_FILES;
    delete process.env.JOB_FILES_DIR;
    resetJobFiles();
    await rm(dir, { recursive: true, force: true });
  };
}
