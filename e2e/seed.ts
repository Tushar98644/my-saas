import { openLocalDb } from "@/db/local";
import { exportJobFiles } from "@/features/jobs/lib/files/export";
import { buildPages } from "@/features/jobs/lib/files/pages";
import { localSink } from "@/features/jobs/lib/files/sink";
import { rebuildMatchIndex } from "@/features/jobs/lib/match/match-index";
import type { RawJob } from "@/features/jobs/lib/read/parsers";
import { refreshSkillWeights, saveJobs, syncBoards } from "@/features/jobs/lib/store/store";
import { BOARD_COMPANIES, BOARD_JOBS } from "./fixtures/board-jobs";

// Puts the job board's sample jobs in the e2e database, through the app's own save, and writes the job files the
// board reads: bun e2e/seed.ts, run by e2e/server.ts before next dev opens the folder (only one process may hold it).

if (!process.env.OTTO_PGLITE_DIR?.trim()) {
  throw new Error("Set OTTO_PGLITE_DIR: this never writes to the project's own .pglite/.");
}

const filesDir = process.env.JOB_FILES_DIR?.trim();
if (!filesDir) throw new Error("Set JOB_FILES_DIR: the job files go there.");
// The export reads the database, never the files it writes (scripts/jobs/jobs-export.ts).
delete process.env.JOBS_FROM_FILES;

const HOUR_MS = 60 * 60 * 1000;
const now = Date.now();
const db = await openLocalDb();

await syncBoards(
  db,
  BOARD_COMPANIES.map(({ token, name }) => ({ ats: "greenhouse", token, company: name })),
);
for (const { token, name } of BOARD_COMPANIES) {
  const jobs = BOARD_JOBS.filter((job) => job.company === name).map((job): RawJob => ({
    externalId: job.id,
    company: name,
    title: job.title,
    location: job.location,
    remote: job.remote ?? false,
    employmentType: "full_time",
    postedAt: now - job.hoursAgo * HOUR_MS,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/${token}/jobs/${job.id}`,
    text: job.text,
  }));
  await saveJobs(db, { source: "greenhouse", board: token }, jobs, now, { snapshot: true });
}
await refreshSkillWeights(db, now);
await rebuildMatchIndex(db, now);
await exportJobFiles(db, localSink(filesDir), { now, run: "e2e", pages: buildPages });
console.log(`Seeded ${BOARD_JOBS.length} sample jobs`);
process.exit(0);
