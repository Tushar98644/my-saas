import type { TemplateId } from "@/features/resume/lib/schema";

export type PlanId = "free" | "pro";
export type PaidPlanId = Exclude<PlanId, "free">;

export type Feature = "fix" | "tailor" | "letter" | "answer" | "import" | "draft";

export const FEATURES: readonly Feature[] = [
  "tailor",
  "letter",
  "answer",
  "fix",
  "import",
  "draft",
];

export const FEATURE_LABELS: Record<Feature, string> = {
  fix: "line fixes",
  tailor: "tailored versions",
  letter: "cover letters",
  answer: "form answers",
  import: "AI reads of an uploaded resume",
  draft: "Build with Otto drafts",
};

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
    limits: { tailor: 2, letter: 0, answer: 0, fix: 3, import: 0, draft: 0 },
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceUsd: 20,
    limits: { tailor: 150, letter: 50, answer: 50, fix: 500, import: 100, draft: 50 },
  },
} as const satisfies Record<PlanId, Plan>;

// Abuse guard on Pro, a month: heavy real use is ~3.1M.
export const AI_TOKEN_BUDGET = 5_000_000;

export const PLAN_ORDER: readonly PlanId[] = ["free", "pro"];
export const PAID_PLANS: readonly PaidPlanId[] = ["pro"];

export function isPaidPlan(plan: PlanId): plan is PaidPlanId {
  return plan !== "free";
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
// The first month at a lower price, then the monthly price: once per person, for those who never paid. The one switch
// is `on`. It stays off until the code exists in Dodo (docs/first-month.md): the checkout takes the code off, and is
// refused rather than opened at any other price.
export const FIRST_MONTH: { on: boolean; priceUsd: number; code: string } = {
  on: false,
  priceUsd: 15,
  code: "FIRSTMONTH",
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

export function aiTokenBudget(plan: PlanId): number | null {
  return isPaidPlan(plan) ? AI_TOKEN_BUDGET : null;
}

export function planIncludes(plan: PlanId, feature: Feature): boolean {
  return PLANS[plan].limits[feature] > 0;
}

export type ProTool = "resumes" | "formats" | "word" | "tracker" | "saved" | "jobs" | "eligibility";

// Resumes of their own, tailored copies apart.
export const RESUME_LIMITS: Record<PlanId, number> = { free: 1, pro: 25 };
// Tailored copies, on every plan: room for a whole month of Pro's (owner, 2026-12-23).
export const MAX_TAILORED_COPIES = 150;
// Copies a free account may add in 31 days beyond the ones Otto made for it (two months of Free's can fall in them):
// what a browser calls a tailored copy must not be a way past Free's one resume.
export const FREE_SPARE_COPIES = 4;
// Versions kept of one resume; a visitor has Free's number (owner, 2026-12-23).
export const SAVED_VERSIONS: Record<PlanId, number> = { free: 5, pro: 20 };
// Applications tracked, and jobs saved: so many on our site, and as many again with Otto for Chrome (owner, 2026-12-23).
export const TRACKER_LIMITS: Record<PlanId, number> = { free: 20, pro: 1_000 };
export const SAVED_JOB_LIMITS: Record<PlanId, number> = { free: 10, pro: 500 };
// These bound every read, so an account past its plan's number still fits: 50 resumes (the old Max number, for anyone
// who saved that much before Max ended) and the tailored copies.
export const MAX_RESUMES_PER_USER = 50 + MAX_TAILORED_COPIES;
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

export type ResumeSlot = "own" | "sample" | "tailored";

export function applicationLimit(plan: PlanId): number {
  return TRACKER_LIMITS[plan];
}

export type PerPlan = Record<PlanId, number>;
export type ToolLimit = PerPlan & { signedOut: number; together: number };
// The free tools our server works for, in uses a day: the same for each tool (owner, 2026-12-23), for one address signed
// out and for an account on each plan. `together` is everybody signed out. Tools that publish theirs give strangers 2 to
// 10 a day (Smallpdf 2, QuillBot 6, resume checkers 5 to 10). What runs in the browser has no limit, and AI has its own,
// by the month (PLANS).
const EACH_DAY = { signedOut: 5, free: 10, pro: 30 } as const;
export const FREE_TOOLS = {
  import: { ...EACH_DAY, together: 1_800 },
  // One visit takes 3: the checker, a match check, and the one the studio makes of the finished PDF.
  check: { ...EACH_DAY, together: 4_500 },
  // Each fetches another site's page, so nobody can use us as a crawler.
  job: { ...EACH_DAY, together: 3_000 },
  "job-post-checker": { ...EACH_DAY, together: 3_000 },
  // One for each upload, and one when its titles or skills change. Accounts have the Jobs page.
  "guest-jobs": { ...EACH_DAY, together: 4_500 },
} as const satisfies Record<string, ToolLimit>;
export type FreeTool = keyof typeof FREE_TOOLS;
// All our email leaves from one Resend account, 100 a day on its free plan: 60 codes, 10 confirmations of company alerts,
// 5 of those alerts, 20 optional ones (OPTIONAL_EMAILS_PER_DAY) and the guard's (docs/guard.md). Past the 60, Google sign-in is open.
// Past the first 20 a visitor passes a human check first (features/human-check), so that six addresses can't take them all.
export const EMAIL_LIMITS = {
  loginCodesPerHour: 5,
  loginCodesPerNetworkPerDay: 10,
  loginCodesPerDayTogether: 60,
  loginCodesUnchecked: 20,
} as const;

// Vercel rejects bodies over 4.5 MB before our code runs; leave room for multipart overhead.
export const UPLOAD_LIMITS = { maxBytes: 4 * 1024 * 1024, maxPages: 6 } as const;
export const TEXT_LIMITS = { resumeChars: 40_000, jobPostChars: 20_000, bulletChars: 600 } as const;
export const DRAFT_LIMITS = { jobs: 6, notesPerJob: 4, noteChars: 400 } as const;
export const SUMMARY_IMPROVE_CHARS = { min: 15, max: 3_000 } as const;

export type Usage = { used: number; limit: number };
export type UsageSnapshot = Record<Feature, Usage>;
export type UsagePeriod = { resetsAt: number; renews?: boolean };
