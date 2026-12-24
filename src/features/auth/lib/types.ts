import type { BillingInterval, PlanId } from "@/config/plans";

export type SessionUser = {
  id: string;
  email: string;
  plan: PlanId;
  planInterval: BillingInterval | null;
  planRenewsAt: number | null;
  planPeriodStartsAt?: number | null;
  planPeriodEndsAt?: number | null;
};

export type AccountBilling = {
  planStatus: string | null;
  billingCustomerId: string | null;
  billingSubscriptionId: string | null;
};

export type AuthMode = "supabase" | "dev" | "off";
