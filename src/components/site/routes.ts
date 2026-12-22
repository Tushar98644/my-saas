import type { BillingInterval, PaidPlanId } from "@/config/plans";

export const ROUTES = {
  home: "/",
  studio: "/studio",
  pricing: "/pricing",
  login: "/login",
  dashboard: "/dashboard",
  dashboardJobs: "/dashboard/jobs",
  dashboardResumes: "/dashboard/resumes",
  dashboardApplications: "/dashboard/applications",
  dashboardAccount: "/dashboard/account",
  account: "/account",
  upgrade: "/account?upgrade=1",
  privacy: "/privacy",
  terms: "/terms",
  refunds: "/refunds",
  acceptableUse: "/acceptable-use",
} as const;

export function upgradeHref(
  plan: PaidPlanId,
  interval: BillingInterval = "month",
  next?: string | null,
  // The first-month price was shown: the account page goes on to the checkout with it.
  firstMonth = false,
): string {
  const back = next ? `&next=${encodeURIComponent(next)}` : "";
  const first = firstMonth && interval === "month" ? "&first=1" : "";
  return `${ROUTES.upgrade}&plan=${plan}&interval=${interval}${first}${back}`;
}

export const LEGAL_LAST_UPDATED = "2026-12-18";
export const PRIVACY_LAST_UPDATED = "2026-12-19";
