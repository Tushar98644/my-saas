import { jobType } from "../facts/job-type";
import { jobSeniority } from "../match/level";
import { SENIORITIES, type Seniority } from "../types";
import { employmentTypeOf, levelCode, readFlags, statedTypeOf, TYPE_BITS } from "./codes";
import type { PackJob } from "./packs";

// Workday's list gives no level, so one stored for its jobs is only an older rule's guess.
const FROM_WORKDAY = /^[^/]+\/[^/]+\/job\//;
const GUESSED: ReadonlySet<Seniority> = new Set(["intern", "lead", "director"]);

type Labelled = Pick<PackJob, "ext" | "title" | "level" | "flags" | "minYears">;

export function levelNow(job: Labelled): number {
  if (!job.title) return job.level;
  const internship = employmentTypeOf(job.flags) === "internship";
  const stored = SENIORITIES[job.level] ?? null;
  const guess =
    stored !== null &&
    FROM_WORKDAY.test(job.ext) &&
    (stored === "mid" || stored === "senior"
      ? job.minYears === 0
      : GUESSED.has(stored) || /\bassociate\b/i.test(job.title));
  // From 8 years on, an older rule also took the employer's own age.
  const senior = stored === "mid" && job.minYears >= 5 && job.minYears < 8;
  const board = guess ? null : senior ? "senior" : stored;
  return levelCode(jobSeniority(job.title, { board, internship }));
}

export function flagsNow({ title, flags }: Pick<PackJob, "title" | "flags">): number {
  if (!title) return flags;
  const employmentType = jobType(title, statedTypeOf(flags), "");
  return (flags & ~TYPE_BITS) | readFlags({ remote: false, evergreen: false, employmentType });
}

// Both from the job as it was: its level reads its old type.
export const labelsNow = (job: Labelled): Pick<PackJob, "level" | "flags"> => ({
  level: levelNow(job),
  flags: flagsNow(job),
});
