import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { billingLog } from "@/db/schema";
import { PAID } from "./log";

// billing_log read and written in the shapes of the three tables it replaced, for tests.

export async function eventRows() {
  return (await getDb())
    .select({ id: billingLog.key, type: billingLog.ref, receivedAt: billingLog.at })
    .from(billingLog)
    .where(eq(billingLog.kind, "event"))
    .orderBy(asc(billingLog.at), asc(billingLog.key));
}

export async function paidRows() {
  return (await getDb())
    .select({ emailHash: billingLog.key, createdAt: billingLog.at })
    .from(billingLog)
    .where(eq(billingLog.kind, PAID));
}
