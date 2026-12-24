// Props are names, counts and flags only: never resume text, emails, names or file names.

import type { BillingInterval, Feature, PaidPlanId, PlanId, ProTool } from "@/config/plans";
import type { ApplicationStatus } from "@/features/applications/lib/status";
import type { ResumeSource } from "@/features/resume/lib/schema";
import type { DashboardSection, EmailCampaign } from "./landing";

export type ImportSource =
  "pdf" | "docx" | "linkedin" | "jsonresume" | "draft" | "scratch" | "sample" | "example" | "paste";

export type ProReason =
  | "nav"
  | "rail"
  | "matches"
  | "pages"
  | "fit"
  | "founders"
  | "saved_jobs"
  | "apply_link"
  | "descriptions"
  | "company_page"
  | "sign_in";

// What opened the offer a period was picked in: the board's sheet, its pricing page or the app's dialog.
export type OfferReason = ProReason | "pricing" | ProTool | Feature | "account";

// A feature's name is its allowance of the month, "fix" being the rewrites.
export type FreeLimit =
  | "pages_signed_out"
  | "pages_free"
  | "saved_jobs"
  | "fit"
  | "founders"
  | "description_signed_out"
  | Feature;

type NoProps = Record<string, never>;

export type ClientEventProps = {
  landing_viewed: NoProps;
  resume_imported: { source: ImportSource };
  recruiter_view_seen: { checks: number; problems: number; warnings: number };
  screener_viewed: { must: number; must_proven: number; nice: number; nice_proven: number };
  pdf_downloaded: { page_size: "LETTER" | "A4" };
  docx_downloaded: NoProps;
  upgrade_clicked: { signed_in: boolean; interval: BillingInterval };
  job_opened: NoProps;
  apply_link_wanted: { place: "job" | "company" | "list" };
  pro_sheet_opened: { reason: ProReason };
  pro_period_picked: { interval: BillingInterval; reason: OfferReason };
  description_limit_reached: NoProps;
  free_limit_reached: { limit: FreeLimit };
  signup_started: { method: "email" | "google" };
  guest_save_clicked: { problems: number };
  guest_jobs_shown: { count: number };
  guest_jobs_save_clicked: NoProps;
  jobs_opened: { from: "first_resume"; auto: boolean };
  jobs_place_set: { changed: boolean; remote: boolean };
  company_tailor_clicked: { company: string; place: "top" | "job" };
  company_match_clicked: { company: string };
  company_alert_requested: { company: string };
};

export type AICallOutcome =
  | "ok"
  | "fallback"
  | "refused"
  | "too_long"
  | "rate_limited"
  | "unavailable"
  | "invalid_output"
  | "error";

export type ServerEventProps = {
  signed_up: {
    landing_path?: string;
    referrer_host?: string;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    ref?: string;
  };
  signed_in: { plan: PlanId };
  checkout_started: { plan: PaidPlanId; interval: BillingInterval };
  promo_applied: { code: string; plan: PaidPlanId; interval: BillingInterval };
  checkout_completed: { plan: "pro" | "max"; usd?: number; promo?: string };
  credit_checkout_started: { usd: number };
  credit_added: { usd: number };
  subscription_renewed: { plan: PaidPlanId; interval: BillingInterval; usd: number };
  subscription_cancelled: { plan: PaidPlanId; at_period_end: boolean };
  subscription_ended: { plan: PaidPlanId; status: SubscriptionEndStatus };
  payment_failed: {
    kind: BillingKind;
    plan?: PaidPlanId;
    charge?: ChargeType;
    reason?: string;
    attempt?: number;
  };
  refund_issued: { kind: BillingKind; partial: boolean; usd?: number };
  dispute_opened: { kind: BillingKind };
  dispute_lost: { kind: BillingKind; usd?: number };
  $set: NoProps;
  ai_call: { task: string; model: string; latency_ms: number; outcome: AICallOutcome };
  line_fixed: { demo: boolean };
  tailor_run: { demo: boolean };
  letter_written: { demo: boolean };
  application_logged: { status: ApplicationStatus };
  resume_saved: { source: Exclude<ResumeSource, "sample">; first: boolean };
  jobs_viewed: { jobs: number; locked: boolean };
  dashboard_viewed: { section: DashboardSection };
  returned: { section: DashboardSection; days_away?: number };
  email_clicked: { campaign: EmailCampaign; link?: string };
  job_saved: { source: JobSaveSource };
  application_status_changed: { from: ApplicationStatus; to: ApplicationStatus; count: number };
  tailored_copy_made: NoProps;
  extension_connected: NoProps;
  company_alert_confirmed: { company: string };
};

export type JobSaveSource = "jobs" | "extension";

export type BillingKind = "subscription" | "credit";
export type ChargeType = "new" | "renewal" | "plan_change" | "on_demand";
export type SubscriptionEndStatus = "cancelled" | "expired" | "on_hold" | "paused";

export type ClientEvent = keyof ClientEventProps;
export type ServerEvent = keyof ServerEventProps;

export type EventArgs<P> = P extends NoProps ? [props?: P] : [props: P];
