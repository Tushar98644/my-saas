import { and, eq, inArray } from "drizzle-orm";
import { isPaidPlan } from "@/config/plans";
import { billingLog } from "@/db/schema";
import { part, selecting, type FieldRow } from "@/db/together";
import type { AccountId } from "@/features/auth/lib/session";
import type { CreditInfo } from "@/lib/api/types";
import type { SessionUser } from "@/features/auth/lib/types";
import { resolvePeriod } from "@/features/billing/lib/usage/usage";
import type { CreditEntry } from "./credit-types";
import { creditOffered } from "./intervals";

const { kind, key, userId: owner, ref, cents: amount, at } = billingLog;

export function creditUsable(user: Pick<SessionUser, "plan">): boolean {
  return creditOffered() && isPaidPlan(user.plan);
}

export function creditOf(
  user: SessionUser,
  balanceCents: number,
  topups: readonly { cents: number | null; at: number }[],
  now: number,
): CreditInfo {
  const since = resolvePeriod(user, now, { quiet: true }).startsAt ?? now;
  const monthCents = topups.reduce(
    (total, { cents, at }) => (at >= since ? total + (cents ?? 0) : total),
    0,
  );
  return { balanceCents, monthCents, usable: creditUsable(user) };
}

const EXPORT_ROWS = 20_000;

export type CreditExport = {
  balanceCents: number;
  entries: { at: number; kind: CreditEntry["kind"]; cents: number; what: string }[];
};

const LEDGER_COLUMNS = { kind, key, ref, cents: amount, at };

export const ledgerPart = (id: AccountId) =>
  part(LEDGER_COLUMNS, (row) =>
    selecting
      .select(row)
      .from(billingLog)
      .where(and(eq(owner, id), inArray(kind, ["topup", "topup_back", "credit_spend"])))
      .orderBy(at)
      .limit(EXPORT_ROWS),
  );

export function creditExport(
  balanceCents: number,
  rows: readonly FieldRow<typeof LEDGER_COLUMNS>[],
): CreditExport | null {
  if (balanceCents === 0 && rows.length === 0) return null;
  const entries = rows.map((row): CreditExport["entries"][number] => ({
    at: row.at,
    kind: row.kind === "topup" ? "added" : row.kind === "topup_back" ? "taken_back" : "spent",
    cents: row.cents ?? 0,
    what: row.kind === "topup" ? row.key : row.ref,
  }));
  return { balanceCents, entries };
}
