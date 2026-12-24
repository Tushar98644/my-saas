import { TEXT_LIMITS } from "@/config/plans";
import type { Level, RoleFamily } from "../types";

export const POST_CHECK_LIMITS = {
  minSimilar: 30,
  days: 90,
  commonSkills: 12,
  minSkillShare: 10,
  titleChars: 200,
  postChars: TEXT_LIMITS.jobPostChars,
} as const;

export type YearsComparison = {
  naming: number;
  median: number | null;
  buckets: { upToOne: number; two: number; threeToFour: number; fivePlus: number };
  atLeastAsked: number | null;
};

export type SkillShare = { name: string; share: number; named: boolean };

export type PostCheck = {
  family: RoleFamily;
  level: Level;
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
