import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { part, selecting, together } from "@/db/together";
import type { MeResponse } from "@/lib/api/types";
import { authMode } from "@/features/auth/lib/session";
import type { AccountBilling, SessionUser } from "@/features/auth/lib/types";
import { billingMode, trialAvailableFor } from "@/features/billing/lib";
import { creditOf } from "@/features/billing/lib/credit";
import { isDodoId } from "@/features/billing/lib/dodo-status";
import { firstMonthOpen, firstMonthShown } from "@/features/billing/lib/first-month";
import { getBillingRecord, type BillingRecord } from "@/features/billing/lib/entitlements";
import { billingOffer, creditOffered, trialOffered } from "@/features/billing/lib/intervals";
import { emailFingerprint } from "@/features/billing/lib/trial";
import { meterReads, metersOf, type MeterRows } from "@/features/billing/lib/usage/meter-rows";
import { usageStateOf } from "@/features/billing/lib/usage/usage";

export type MePayload = Omit<MeResponse, "ok">;

// Both send the user to Manage billing instead of a checkout, so only a Dodo customer can have them.
function billingHold(record: BillingRecord | null) {
  const portal = record !== null && isDodoId("cus", record.billingCustomerId);
  return {
    paymentIssue: portal && record.planStatus === "on_hold",
    cancelScheduled: portal && record.planStatus === "scheduled_cancel",
  };
}

async function readMeters(user: SessionUser, now = Date.now()): Promise<MeterRows> {
  const rows = await together(await getDb(), {
    account: part({ creditCents: users.creditCents }, (row) =>
      selecting.select(row).from(users).where(eq(users.id, user.id)),
    ),
    ...meterReads(user.id, now, emailFingerprint(user.email)),
  });
  const creditCents = rows.account[0]?.creditCents ?? 0;
  return metersOf({ user, creditCents, now, rows });
}

// GET /api/me's answer; the dashboard layout hands the same one to the browser with the page, from the rows it `known`.
export async function mePayload(
  user: SessionUser | null,
  billing?: AccountBilling,
  known?: MeterRows,
): Promise<MePayload> {
  const mode = billingMode();
  const meters = user && (known ?? (await readMeters(user)));
  const trials = meters?.trials;
  const history = billing && { ...billing, trials };
  const [trial, firstMonth, record] = user
    ? await Promise.all([
        trialAvailableFor(user, history),
        firstMonthOpen(user, history),
        mode === "dodo" ? getBillingRecord(user, billing) : null,
      ])
    : [trialOffered(), firstMonthShown(), null];
  const state = user && meters ? usageStateOf(user, meters.now, meters.counts) : null;
  const credit =
    user && meters && creditOffered()
      ? creditOf(user, meters.creditCents, meters.topups, meters.now)
      : null;
  return {
    user,
    usage: state?.usage ?? null,
    period: state?.period ?? null,
    aiBudget: state?.aiBudget ?? null,
    billing: {
      mode,
      offer: billingOffer(),
      trial,
      ...(firstMonth ? { firstMonth } : {}),
      ...billingHold(record),
      ...(credit ? { credit } : {}),
    },
    auth: { mode: authMode() },
  };
}
