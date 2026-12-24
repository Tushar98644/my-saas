import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, type Db, type Tx } from "@/db/client";
import { billingLog, users } from "@/db/schema";
import { normalizeEmail } from "@/features/auth/lib/policy";
import type { AccountBilling, SessionUser } from "@/features/auth/lib/types";
import { paidKey, paidRow } from "./log";

// The fingerprint outlives the account: a first-time offer goes to each person once.

export function emailFingerprint(email: string): string {
  return createHash("sha256").update(normalizeEmail(email)).digest("hex");
}

export async function recordPaid(db: Db | Tx, email: string, now = Date.now()): Promise<void> {
  await db
    .insert(billingLog)
    .values(paidRow(emailFingerprint(email), now))
    .onConflictDoNothing();
}

export type KnownBilling = AccountBilling & { paid?: readonly unknown[] };

const neverBilled = (row: AccountBilling) =>
  row.planStatus === null && row.billingSubscriptionId === null && row.billingCustomerId === null;

export async function neverPaid(
  user: Pick<SessionUser, "id" | "email" | "plan">,
  known?: KnownBilling,
): Promise<boolean> {
  if (user.plan !== "free") return false;
  if (known && !neverBilled(known)) return false;
  if (known?.paid) return known.paid.length === 0;
  const db = await getDb();
  const [row] = known
    ? [known]
    : await db
        .select({
          planStatus: users.planStatus,
          billingSubscriptionId: users.billingSubscriptionId,
          billingCustomerId: users.billingCustomerId,
        })
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1);
  if (!row || !neverBilled(row)) return false;
  const [seen] = await db
    .select({ at: billingLog.at })
    .from(billingLog)
    .where(paidKey(emailFingerprint(user.email)))
    .limit(1);
  return !seen;
}
