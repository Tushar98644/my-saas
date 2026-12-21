import type { FrameRows } from "@/app/[lang]/dashboard/account-rows";
import type { MeResponse } from "@/lib/api/types";
import { authMode } from "@/features/auth/lib/session";
import type { AccountBilling, SessionUser } from "@/features/auth/lib/types";
import { billingMode, trialAvailableFor } from "@/features/billing/lib";
import { creditOf, creditState } from "@/features/billing/lib/credit";
import { isDodoId } from "@/features/billing/lib/dodo-status";
import { getBillingRecord, type BillingRecord } from "@/features/billing/lib/entitlements";
import { billingOffer, creditOffered, trialOffered } from "@/features/billing/lib/intervals";
import { getUsageState } from "@/features/billing/lib/usage/usage";

export type MePayload = Omit<MeResponse, "ok">;

// Both send the user to Manage billing instead of a checkout, so only a Dodo customer can have them.
function billingHold(record: BillingRecord | null) {
  const portal = record !== null && isDodoId("cus", record.billingCustomerId);
  return {
    paymentIssue: portal && record.planStatus === "on_hold",
    cancelScheduled: portal && record.planStatus === "scheduled_cancel",
  };
}

const sum = (topups: { cents: number | null }[]) =>
  topups.reduce((total, { cents }) => total + (cents ?? 0), 0);

// GET /api/me's answer; the dashboard layout hands the same one to the browser with the page, from rows it `known`.
export async function mePayload(
  user: SessionUser | null,
  billing?: AccountBilling,
  known?: FrameRows,
): Promise<MePayload> {
  const mode = billingMode();
  const [state, trial, record, credit] = user
    ? await Promise.all([
        getUsageState(user, known?.now, known?.usage),
        trialAvailableFor(user, billing),
        mode !== "dodo"
          ? null
          : billing
            ? { plan: user.plan, ...billing }
            : getBillingRecord(user.id),
        !creditOffered()
          ? null
          : known
            ? creditOf(user, known.creditCents, sum(known.billing))
            : creditState(user),
      ])
    : [null, trialOffered(), null, null];
  return {
    user,
    usage: state?.usage ?? null,
    period: state?.period ?? null,
    aiBudget: state?.aiBudget ?? null,
    billing: {
      mode,
      offer: billingOffer(),
      trial,
      ...billingHold(record),
      ...(credit ? { credit } : {}),
    },
    auth: { mode: authMode() },
  };
}
