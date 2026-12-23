import { and, eq, type SQL } from "drizzle-orm";
import { billingLog } from "@/db/schema";

// billing_log holds several kinds of do-it-once record; these name each kind's columns as its own table once did.

export function eventKey(id: string): SQL | undefined {
  return and(eq(billingLog.kind, "event"), eq(billingLog.key, id));
}

export function eventRow(id: string, type: string, at: number) {
  return { kind: "event" as const, key: id, ref: type, at };
}

// Kept as "trial" in the table: renaming the kind needs a migration.
export const PAID = "trial";

export function paidKey(emailHash: string | SQL<string>): SQL | undefined {
  return and(eq(billingLog.kind, PAID), eq(billingLog.key, emailHash));
}

export function paidRow(emailHash: string, at: number) {
  return { kind: PAID, key: emailHash, ref: "paid", at } as const;
}
