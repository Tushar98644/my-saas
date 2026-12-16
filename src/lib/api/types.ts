import { z } from "zod";
import {
  BILLING_INTERVALS,
  DRAFT_LIMITS,
  PAID_PLANS,
  SUMMARY_IMPROVE_CHARS,
  TEXT_LIMITS,
  type BillingInterval,
  type PaidPlanId,
  type Usage,
  type UsagePeriod,
  type UsageSnapshot,
} from "@/config/plans";
import { TOPUP_LIMITS } from "@/config/topup";
import { oneLine } from "@/lib/ai/text";
import { CONTENT_LANGS } from "@/lib/i18n/languages";
import type {
  AnswerResult,
  CoverLetterResult,
  FixResult,
  OutreachResult,
  TailorResult,
} from "@/lib/ai/types";
import type { Application } from "@/lib/applications/schema";
import type { AskAllowance } from "@/lib/ask/types";
import type { ApplicationThread } from "@/lib/applications/thread";
import type { ScreeningQuestion } from "@/lib/ats/types";
import type { AuthMode, SessionUser } from "@/lib/auth/types";
import type { CreditEntry } from "@/lib/billing/credit-types";
import type { PromoOffer } from "@/lib/billing/promo-code";
import type { BillingMode } from "@/lib/billing/types";
import type { ReferralClaimOutcome, ReferralSummary } from "@/lib/referrals/referrals";
import type { RecruiterReport } from "@/lib/checks/types";
import { type Resume } from "@/lib/resume/schema";
import { ResumeSchema } from "@/lib/resume/validation";

export type ApiErrorCode =
  | "bad_request"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "rate_limited"
  | "limit_reached"
  | "upgrade_required"
  | "too_large"
  | "unsupported_type"
  | "parse_failed"
  | "ai_unavailable"
  | "ai_refused"
  | "content_blocked"
  | "no_speech"
  | "billing_unavailable"
  | "plan_change_failed"
  | "email_unavailable"
  | "auth_unavailable"
  | "github_not_connected"
  | "server_error";

export type ApiErrorReason = "ai_budget";

export type ApiErrorBody = {
  ok: false;
  error: { code: ApiErrorCode; message: string; reason?: ApiErrorReason };
};

export type ImportResponse = {
  ok: true;
  resume: Resume;
  report: RecruiterReport;
  usedAI: boolean;
  basicReader?: boolean;
  readWell?: boolean;
};

export type CheckResponse = { ok: true; report: RecruiterReport };

export type TranscribeResponse = { ok: true; text: string };

export const FixRequestSchema = z.object({
  bullet: z.string().trim().min(1).max(TEXT_LIMITS.bulletChars),
  role: z.object({ title: z.string().max(200), company: z.string().max(200) }),
  answers: z
    .array(z.object({ question: z.string().max(300), answer: z.string().trim().max(500) }))
    .max(5)
    .default([]),
  // The resume's language, when the editor knows it.
  lang: z.enum(CONTENT_LANGS).optional().catch(undefined),
});
export type FixRequestBody = z.input<typeof FixRequestSchema>;
export type FixResponse = { ok: true; result: FixResult; usage: UsageSnapshot; demo: boolean };

export const TailorRequestSchema = z.object({
  resume: ResumeSchema,
  job: z.object({
    text: z.string().trim().min(80).max(TEXT_LIMITS.jobPostChars),
    title: z.string().trim().max(200).default(""),
    company: z.string().trim().max(200).default(""),
  }),
});
export type TailorRequestBody = z.input<typeof TailorRequestSchema>;
export type TailorResponse = {
  ok: true;
  result: TailorResult;
  usage: UsageSnapshot;
  demo: boolean;
};

// What the person liked about the job on its card (job-deck.tsx): the letter's "why this job" starts there.
export const JOB_LIKE_KINDS = ["role", "company", "place", "skills"] as const;
export type JobLikeKind = (typeof JOB_LIKE_KINDS)[number];
export const JobLikeSchema = z.object({
  kind: z.enum(JOB_LIKE_KINDS),
  text: z.string().trim().min(1).max(200),
});
export type JobLike = z.infer<typeof JobLikeSchema>;

export const LetterRequestSchema = TailorRequestSchema.extend({
  likes: z.array(JobLikeSchema).max(JOB_LIKE_KINDS.length).default([]),
});
export type LetterRequestBody = z.input<typeof LetterRequestSchema>;
export type LetterResponse = {
  ok: true;
  result: CoverLetterResult;
  usage: UsageSnapshot;
  demo: boolean;
};

export const AnswerRequestSchema = TailorRequestSchema.extend({
  question: z.string().overwrite(oneLine).min(8).max(500),
});
export type AnswerRequestBody = z.input<typeof AnswerRequestSchema>;
export type AnswerResponse = {
  ok: true;
  result: AnswerResult;
  usage: UsageSnapshot;
  demo: boolean;
};

// followUp: the person applied that many days ago, so the message follows up on the application.
export const OutreachRequestSchema = TailorRequestSchema.extend({
  followUp: z.object({ days: z.number().int().min(1).max(36_500) }).optional(),
  // After an interview; to is the interviewer's name, or empty to thank the company's team.
  thankYou: z.object({ to: z.string().trim().max(80).default("") }).optional(),
}).refine((body) => !(body.followUp && body.thankYou), "Pick a follow-up or a thank-you.");
export type OutreachRequestBody = z.input<typeof OutreachRequestSchema>;
export type OutreachResponse = {
  ok: true;
  result: OutreachResult;
  usage: UsageSnapshot;
  demo: boolean;
};

export const SummaryRequestSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("write"), resume: ResumeSchema }),
  z.object({
    mode: z.literal("improve"),
    summary: z.string().trim().min(SUMMARY_IMPROVE_CHARS.min).max(SUMMARY_IMPROVE_CHARS.max),
  }),
]);
export type SummaryRequestBody = z.input<typeof SummaryRequestSchema>;
export type SummaryOptionKind = "achievements" | "role" | "tightened";
export type SummaryOption = {
  kind: SummaryOptionKind;
  text: string;
  warnings: string[];
};
export type SummaryResult = { options: SummaryOption[] };
export type SummaryResponse = {
  ok: true;
  result: SummaryResult;
  usage: UsageSnapshot;
  demo: boolean;
};

export const JobRequestSchema = z.object({ url: z.string().max(2048) });
export type JobRequestBody = z.input<typeof JobRequestSchema>;
export type JobSource =
  "greenhouse" | "lever" | "ashby" | "workable" | "recruitee" | "personio" | "jsonld" | "page";
export type JobPosting = {
  url: string;
  source: JobSource;
  title: string;
  company: string;
  location: string;
  text: string;
  firstPostedAt: number | null;
  updatedAt: number | null;
  closesAt: number | null;
  questions?: ScreeningQuestion[];
};
export type JobResponse = { ok: true; posting: JobPosting };

// locale: the sign-in page's language, for a new account's code email; anything unknown is ignored.
export const RequestCodeSchema = z.object({
  email: z.email().max(254),
  locale: z.string().max(16).optional().catch(undefined),
});
export type RequestCodeResponse = { ok: true; devCode?: string };

export const GoogleSignInSchema = z.object({ next: z.string().max(512).optional() });
export type GoogleSignInResponse = { ok: true; url: string };

export const VerifyCodeSchema = z.object({
  email: z.email().max(254),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code."),
});
export type VerifyCodeResponse = { ok: true; user: SessionUser };

export type MeResponse = {
  ok: true;
  user: SessionUser | null;
  usage: UsageSnapshot | null;
  period: UsagePeriod | null;
  aiBudget?: Usage | null;
  // Signed in only: Ask Otto's questions used and allowed.
  ask?: AskAllowance;
  billing: {
    mode: BillingMode;
    offer: Record<PaidPlanId, BillingInterval[]>;
    trial?: boolean;
    paymentIssue?: boolean;
    cancelScheduled?: boolean;
    // Present only while prepaid credit is on sale.
    credit?: CreditInfo;
  };
  auth: { mode: AuthMode };
};

export type CreditInfo = { balanceCents: number; monthCents: number; usable: boolean };

// On a metered answer that credit paid for, as creditSpent.
export type CreditNote = { cents: number; balanceCents: number };

export const PutResumeSchema = ResumeSchema;
export type ResumesResponse = { ok: true; resumes: Resume[]; deletedIds: string[] };
// first: this save made the account's first resume of its own (not a sample or a tailored copy).
export type PutResumeResponse = { ok: true; deleted: boolean; first?: boolean };

export {
  BulkApplicationStatusSchema,
  CreateApplicationSchema,
  UpdateApplicationSchema,
} from "@/lib/applications/validation";
export type {
  Application,
  BulkApplicationStatusBody,
  CreateApplicationBody,
  UpdateApplicationBody,
} from "@/lib/applications/schema";
export type ApplicationsResponse = {
  ok: true;
  applications: Application[];
  nextCursor: string | null;
};
export type ApplicationResponse = { ok: true; application: Application };
export type { ApplicationThread } from "@/lib/applications/thread";
export type ApplicationThreadResponse = { ok: true; thread: ApplicationThread };
export type BulkApplicationsResponse = { ok: true; applications: Application[] };

export const DraftJobSchema = z.object({
  company: z.string().trim().max(200),
  title: z.string().trim().min(1).max(200),
  startDate: z.string().trim().max(50),
  endDate: z.string().trim().max(50),
  notes: z
    .array(z.string().trim().max(DRAFT_LIMITS.noteChars))
    .max(DRAFT_LIMITS.notesPerJob)
    .transform((notes) => notes.filter(Boolean))
    .refine((notes) => notes.length > 0, "Add at least one thing you did."),
});
export const DraftRequestSchema = z.object({
  targetRole: z.string().trim().min(1).max(200),
  jobs: z.array(DraftJobSchema).min(1).max(DRAFT_LIMITS.jobs),
});
export type DraftRequestBody = z.input<typeof DraftRequestSchema>;
export type DraftRequest = z.output<typeof DraftRequestSchema>;
export type DraftResponse = { ok: true; resume: Resume; usedAI: boolean };

export type EmptyOk = { ok: true };

export type UrlResponse = { ok: true; url: string };
export type PromoResponse = { ok: true; promo: PromoOffer | null };
export const CheckoutRequestSchema = z.object({
  plan: z.enum(PAID_PLANS).default("pro"),
  interval: z.enum(BILLING_INTERVALS).default("month"),
  // The page to go back to once the plan is active; the route keeps it only if it is a page on this site.
  next: z.string().max(512).optional(),
});
export type CheckoutRequestBody = z.input<typeof CheckoutRequestSchema>;

export const TopupRequestSchema = z.object({
  usd: z.number().int().min(TOPUP_LIMITS.minUsd).max(TOPUP_LIMITS.maxUsd),
  next: z.string().max(512).optional(),
});
export type TopupRequestBody = z.input<typeof TopupRequestSchema>;

export type CreditActivityResponse = {
  ok: true;
  credit: CreditInfo;
  activity: CreditEntry[];
};

export { FeedbackRequestSchema } from "@/lib/feedback/validation";
export type { FeedbackKind, FeedbackRequestBody } from "@/lib/feedback/types";

export type { ReferralClaimOutcome, ReferralSummary } from "@/lib/referrals/referrals";
export type ReferralSummaryResponse = { ok: true; referrals: ReferralSummary };
export type ReferralClaimResponse = { ok: true; outcome: ReferralClaimOutcome };

export { CreateShareSchema, UpdateShareSchema } from "@/lib/share/validation";
export type {
  CreateShareBody,
  SharedLink,
  ShareResponse,
  SharesResponse,
  UpdateShareBody,
} from "@/lib/share/types";

export { WorkProfileSchema } from "@/lib/eligibility/validation";
export type { WorkProfile, WorkProfileBody, WorkProfileResponse } from "@/lib/eligibility/profile";

export {
  JobMatchesRequestSchema,
  LookingForChoiceSchema,
  MatchActionSchema,
} from "@/lib/job-feed/validation";
export type {
  CitySearchResponse,
  CompanyJobsResponse,
  CompanySnapshot,
  JobMapResponse,
  JobMatchesRequestBody,
  JobMatchesResponse,
  LookingFor,
  LookingForChoice,
  LookingForResponse,
  OccupationOption,
  OccupationSearchResponse,
  JobPostResponse,
  MatchActionInput,
  MatchedJob,
  SavedJob,
  SavedJobResponse,
  SavedJobsResponse,
} from "@/lib/job-feed/types";

export {
  MarkNotificationsReadSchema,
  ReminderSettingsSchema,
} from "@/lib/notifications/validation";
export type {
  MarkNotificationsReadBody,
  MarkNotificationsReadResponse,
  Notification,
  NotificationsResponse,
  ReminderSettingsBody,
  ReminderSettingsResponse,
} from "@/lib/notifications/types";
