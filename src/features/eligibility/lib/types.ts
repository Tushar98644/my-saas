import type { CheckStatus } from "@/features/resume/lib/checks/types";

export type EligibilityVerdict = "ok" | "check" | "blocked";

export type EligibilityRule =
  "location" | "authorization" | "sponsorship" | "time_zone" | "work_type";

export type ProfileGap = "country" | "time_zone" | "rights";

export type EligibilityFinding = {
  rule: EligibilityRule;
  verdict: EligibilityVerdict;
  note: string;
  quote: string;
  source: "post" | "location";
  gap?: ProfileGap;
};

export const VERDICT_STATUS: Record<EligibilityVerdict, CheckStatus> = {
  ok: "pass",
  check: "warn",
  blocked: "fail",
};
