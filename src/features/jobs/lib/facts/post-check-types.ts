import { TEXT_LIMITS } from "@/config/plans";
import type { Level, RoleFamily } from "../types";

// The job post checker's limits: the page, its FAQ and the route all read these (docs/job-sources.md, public output).
export const POST_CHECK_LIMITS = {
  // Fewer similar open posts than this, and no number is shown.
  minSimilar: 30,
  // Compared with similar jobs posted in this many days.
  days: 90,
  commonSkills: 12,
  // A skill in fewer similar posts than this share (in percent) isn't common.
  minSkillShare: 10,
  titleChars: 200,
  postChars: TEXT_LIMITS.jobPostChars,
  checksPerHour: 30,
} as const;

// Shares are whole percents of the similar posts.
export type YearsComparison = {
  naming: number;
  // Among the posts that name a minimum; null when too few do.
  median: number | null;
  buckets: { upToOne: number; two: number; threeToFour: number; fivePlus: number };
  // The share asking as many years as this post or more; null when it names none.
  atLeastAsked: number | null;
};

export type SkillShare = { name: string; share: number; named: boolean };

export type PostCheck = {
  family: RoleFamily;
  level: Level;
  // Null below the minimum sample, with no years or skills either.
  similar: number | null;
  years: YearsComparison | null;
  skills: SkillShare[];
};

export type PostReading = {
  family: RoleFamily | null;
  level: Level;
  asked: number | null;
  skills: number;
};

export type JobPostCheckResponse = { ok: true; read: PostReading; check: PostCheck | null };
