import type { TemplateId } from "@/lib/resume/schema";

export type PlanId = "free" | "pro";
export type PaidPlanId = Exclude<PlanId, "free">;

export type Feature = "fix" | "tailor" | "letter" | "import" | "draft";

export const FEATURES: readonly Feature[] = ["tailor", "letter", "fix", "import", "draft"];

export const FEATURE_LABELS: Record<Feature, string> = {
  fix: "line fixes",
  tailor: "tailored versions",
  letter: "cover letters and answers",
  import: "AI reads of an uploaded resume",
  draft: "Build with Otto drafts",
};

export const BLOCKING_FEATURES: readonly Feature[] = ["tailor", "letter", "fix", "draft"];

type Plan = {
  id: PlanId;
  name: string;
  priceUsd: number;
  limits: Record<Feature, number>;
};

export const PLANS = {
  free: {
    id: "free",
    name: "Free",
    priceUsd: 0,
    limits: { tailor: 2, letter: 0, fix: 3, import: 0, draft: 0 },
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceUsd: 20,
    limits: { tailor: 150, letter: 150, fix: 750, import: 100, draft: 50 },
  },
} as const satisfies Record<PlanId, Plan>;

export const PRO_TRIAL = {
  plan: "pro",
  interval: "month",
  days: 7,
  priceUsd: 1,
  limits: { tailor: 10, letter: 15, fix: 50, import: 5, draft: 3 },
} as const satisfies {
  plan: PaidPlanId;
  interval: BillingInterval;
  days: number;
  priceUsd: number;
  limits: Record<Feature, number>;
};

// Abuse guard: heavy real use is ~3.1M a month on Pro.
export const AI_TOKEN_BUDGETS = { pro: 5_000_000, trial: 500_000 } as const;

export const PLAN_ORDER: readonly PlanId[] = ["free", "pro"];
export const PAID_PLANS: readonly PaidPlanId[] = ["pro"];

export function isPaidPlan(plan: PlanId): plan is PaidPlanId {
  return plan !== "free";
}

export function isTrialing(account: { plan: PlanId; trialEndsAt?: number | null }): boolean {
  return isPaidPlan(account.plan) && account.trialEndsAt != null;
}

export function nextPlan(plan: PlanId): PaidPlanId | null {
  return plan === "free" ? "pro" : null;
}

// Pro is sold in three lengths, each renewing until cancelled. 1 week took the place of 2 weeks (owner, 2026-12-20).
// Dodo charges what each product says: change prices here and in Dodo together.
export type BillingInterval = "week" | "month" | "3month";
export const BILLING_INTERVALS = [
  "week",
  "month",
  "3month",
] as const satisfies readonly BillingInterval[];
export const DEFAULT_INTERVAL: BillingInterval = "month";
export const PRICES_USD: Record<PaidPlanId, Record<BillingInterval, number>> = {
  pro: { week: 6, month: PLANS.pro.priceUsd, "3month": 40 },
};
// Lowest price anyone can start Pro at, for "from $6" lines.
export const PRO_FROM_USD = Math.min(...Object.values(PRICES_USD.pro));

// What older rows and Dodo products may still say: Max and yearly were sold until 2026-12-18, 2 weeks until 2026-12-20.
// Each reads as Pro; a yearly period reads as the longest length sold now and 2 weeks as the shortest.
export type StoredPlan = PlanId | "max";
export type StoredInterval = BillingInterval | "2week" | "year";
export function asPlan(stored: StoredPlan): PlanId;
export function asPlan(stored: StoredPlan | null | undefined): PlanId | null;
export function asPlan(stored: StoredPlan | null | undefined): PlanId | null {
  if (stored == null) return null;
  return stored === "free" ? "free" : "pro";
}
export function asInterval(stored: StoredInterval | null | undefined): BillingInterval | null {
  if (stored == null) return null;
  if (stored === "2week") return "week";
  return stored === "year" ? "3month" : stored;
}

// A users row as stored, read as what is sold now.
export function soldPlan<T extends { plan: StoredPlan }>(
  row: T,
): Omit<T, "plan"> & { plan: PlanId } {
  return { ...row, plan: asPlan(row.plan) };
}

export function soldAccount<T extends { plan: StoredPlan; planInterval: StoredInterval | null }>(
  row: T,
): Omit<T, "plan" | "planInterval"> & { plan: PlanId; planInterval: BillingInterval | null } {
  return { ...row, plan: asPlan(row.plan), planInterval: asInterval(row.planInterval) };
}

// From Rezi's own pricing page, checked 2026-11-08.
export const PRO_PRICE_COMPARISON = { name: "Rezi Pro", priceUsd: 29 } as const;

export type AllowancePeriod = "month" | "trial";

export function planLimits(plan: PlanId, period: AllowancePeriod): Record<Feature, number> {
  if (!isPaidPlan(plan)) return PLANS.free.limits;
  return period === "trial" ? PRO_TRIAL.limits : PLANS[plan].limits;
}

export function aiTokenBudget(plan: PlanId, period: AllowancePeriod): number | null {
  if (!isPaidPlan(plan)) return null;
  return period === "trial" ? AI_TOKEN_BUDGETS.trial : AI_TOKEN_BUDGETS[plan];
}

export function planIncludes(plan: PlanId, feature: Feature): boolean {
  return PLANS[plan].limits[feature] > 0;
}

export type ProTool = "resumes" | "formats" | "word" | "tracker" | "jobs" | "eligibility";

// Tailored copies count as resumes; the trial is a Pro plan, so it has Pro's numbers.
export const RESUME_LIMITS: Record<PlanId, number> = { free: 1, pro: 25 };
// Free tracks as much as Pro: tracking is how a new account sees Otto work.
export const TRACKER_LIMITS: Record<PlanId, number> = { free: 1_000, pro: 1_000 };
// These bound every read and response, so an account past its plan's number still fits:
// they stay at the old Max numbers for anyone who saved that much before Max ended.
export const MAX_RESUMES_PER_USER = 50;
export const MAX_APPLICATIONS_PER_USER = 2_000;
export const FREE_JOB_MATCHES = 5;
export const FREE_TEMPLATES = ["classic", "compact"] as const satisfies readonly TemplateId[];

export function hasProTools(plan: PlanId): boolean {
  return isPaidPlan(plan);
}

// Past its number an account keeps everything and can change it; only adding one more is refused.
export function resumeLimit(plan: PlanId): number {
  return RESUME_LIMITS[plan];
}

// On Free a tailored copy doesn't take the one resume: the tailor allowance already meters how many are made.
export function tailoredHasOwnSlot(plan: PlanId): boolean {
  return !isPaidPlan(plan);
}

export type ResumeSlot = "own" | "sample" | "tailored";

// Samples have a count of their own on every plan, tailored copies on Free; the rest count against resumeLimit.
export function resumeSlot(plan: PlanId, source: string | null | undefined): ResumeSlot {
  if (source === "sample") return "sample";
  return source === "tailored" && tailoredHasOwnSlot(plan) ? "tailored" : "own";
}

export function applicationLimit(plan: PlanId): number {
  return TRACKER_LIMITS[plan];
}

export const ANON_LIMITS = {
  uploadsPerDay: 30,
  checksPerDay: 30,
} as const;
export const IP_LIMITS = {
  uploadsPerDay: 120,
  checksPerDay: 120,
  loginCodesPerHour: 10,
} as const;
export const EMAIL_LIMITS = { loginCodesPerHour: 5 } as const;

// Vercel rejects bodies over 4.5 MB before our code runs; leave room for multipart overhead.
export const UPLOAD_LIMITS = { maxBytes: 4 * 1024 * 1024, maxPages: 6 } as const;
export const TEXT_LIMITS = { resumeChars: 40_000, jobPostChars: 20_000, bulletChars: 600 } as const;
export const DRAFT_LIMITS = { jobs: 6, notesPerJob: 4, noteChars: 400 } as const;
export const SUMMARY_IMPROVE_CHARS = { min: 15, max: 3_000 } as const;

export type Usage = { used: number; limit: number };
export type UsageSnapshot = Record<Feature, Usage>;
export type UsagePeriod = { kind: AllowancePeriod; resetsAt: number; renews?: boolean };
