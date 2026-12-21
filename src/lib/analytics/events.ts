// Props are names, counts and flags only: never resume text, emails, names or file names.

import type { BillingInterval, PaidPlanId, PlanId } from "@/config/plans";
import type { ApplicationStatus } from "@/features/applications/lib/status";
import type { ResumeSource } from "@/features/resume/lib/schema";
import type { DashboardSection, EmailCampaign } from "./landing";

export type ImportSource =
  "pdf" | "docx" | "linkedin" | "jsonresume" | "draft" | "scratch" | "sample" | "example" | "paste";

type NoProps = Record<string, never>;

export type ClientEventProps = {
  landing_viewed: NoProps;
  resume_imported: { source: ImportSource };
  recruiter_view_seen: { checks: number; problems: number; warnings: number };
  screener_viewed: { must: number; must_proven: number; nice: number; nice_proven: number };
  pdf_downloaded: { page_size: "LETTER" | "A4" };
  docx_downloaded: NoProps;
  upgrade_clicked: NoProps;
  // Sign-in and sign-up are one flow, so this is anyone asking for a code or going to Google.
  signup_started: { method: "email" | "google" };
  // The save card on the recruiter view, shown only to a signed-out visitor; problems is report.counts.fail.
  guest_save_clicked: { problems: number };
  // The first matches under it for a signed-out visitor (count 0: none fit), then its sign-up button.
  guest_jobs_shown: { count: number };
  guest_jobs_save_clicked: NoProps;
  // The first-run funnel (retention.ts has the server's steps): sent on to Jobs, then the place confirmed there.
  jobs_opened: { from: "first_resume"; auto: boolean };
  jobs_place_set: { changed: boolean; remote: boolean };
  // "Tailor my resume" on a company page (src/lean/client/a.ts): the company's slug, cut to 40 characters; top is
  // the call to action under the title, job a job row's button.
  company_tailor_clicked: { company: string; place: "top" | "job" };
  // A company page's job row "See your match" link to the free match check, and its "Email me new <company> jobs" form
  // sent (src/lean/client/a.ts, company-alert.ts): the slug only, never the email.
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
  // Where the account first came from (signup-source.ts), when the browser kept it.
  signed_up: {
    landing_path?: string;
    referrer_host?: string;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    ref?: string;
  };
  // The first page this browser opens signed in, once its visitor id is linked to the account.
  signed_in: { plan: PlanId };
  checkout_started: { plan: PaidPlanId; interval: BillingInterval };
  // A launch code Dodo accepted onto a checkout; checkout_completed carries it once paid.
  promo_applied: { code: string; plan: PaidPlanId; interval: BillingInterval; trial: boolean };
  checkout_completed: { plan: "pro" | "max"; trial?: boolean; usd?: number; promo?: string };
  credit_checkout_started: { usd: number };
  credit_added: { usd: number };
  // From the Dodo webhook; usd is before tax for charges and as Dodo reports it for refunds and disputes.
  subscription_renewed: { plan: PaidPlanId; interval: BillingInterval; usd: number };
  // usd only when the change was charged.
  subscription_plan_changed: {
    from_plan: PaidPlanId;
    to_plan: PaidPlanId;
    interval: BillingInterval;
    usd?: number;
  };
  subscription_cancelled: { plan: PaidPlanId; at_period_end: boolean; trial: boolean };
  subscription_ended: { plan: PaidPlanId; status: SubscriptionEndStatus; trial: boolean };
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
  // PostHog's own person update, for a plan change no other event carries.
  $set: NoProps;
  ai_call: { task: string; model: string; latency_ms: number; outcome: AICallOutcome };
  line_fixed: { demo: boolean };
  tailor_run: { demo: boolean };
  letter_written: { demo: boolean };
  application_logged: { status: ApplicationStatus };
  resume_saved: { source: Exclude<ResumeSource, "sample">; first: boolean };
  jobs_viewed: { jobs: number; locked: boolean };
  dashboard_viewed: { section: DashboardSection };
  // The first app page of the person's calendar day; days_away is missing on their first day.
  returned: { section: DashboardSection; days_away?: number };
  email_clicked: { campaign: EmailCampaign; link?: string };
  job_saved: { source: JobSaveSource };
  application_status_changed: { from: ApplicationStatus; to: ApplicationStatus; count: number };
  tailored_copy_made: NoProps;
  extension_connected: NoProps;
  // A company alert's confirmation link pressed (double opt-in), sent as anonymous: the slug only.
  company_alert_confirmed: { company: string };
};

export type JobSaveSource = "jobs" | "extension";

export type BillingKind = "subscription" | "credit";
export type ChargeType = "new" | "renewal" | "plan_change" | "on_demand";
export type SubscriptionEndStatus = "cancelled" | "expired" | "on_hold" | "paused";

export type ClientEvent = keyof ClientEventProps;
export type ServerEvent = keyof ServerEventProps;

export type EventArgs<P> = P extends NoProps ? [props?: P] : [props: P];
