import { and, eq, gt, sql } from "drizzle-orm";
import { askLimit, isPaidPlan } from "@/config/plans";
import { getDb } from "@/db/client";
import { usage } from "@/db/schema";
import type { SessionUser } from "@/lib/auth/types";
import { publicPeriod, resolvePeriod } from "@/lib/usage";
import type { AskAllowance } from "./types";

// Counted in the usage table beside the plan's features, under its own name, so no feature list changes.
export const ASK_FEATURE = "ask";
// Free's questions never reset: one row for the account's whole life.
export const ASK_TOTAL_PERIOD = "total";

function askPeriod(user: SessionUser, now: number) {
  if (!isPaidPlan(user.plan))
    return { key: ASK_TOTAL_PERIOD, limit: askLimit(user.plan, "month"), shown: null };
  const period = resolvePeriod(user, now, { quiet: true });
  return { key: period.key, limit: askLimit(user.plan, period.kind), shown: publicPeriod(period) };
}

export async function askUsage(user: SessionUser, now = Date.now()): Promise<AskAllowance> {
  const { key, limit, shown } = askPeriod(user, now);
  const db = await getDb();
  const [row] = await db
    .select({ count: usage.count })
    .from(usage)
    .where(and(eq(usage.subject, user.id), eq(usage.feature, ASK_FEATURE), eq(usage.period, key)))
    .limit(1);
  return { used: Math.min(row?.count ?? 0, limit), limit, period: shown };
}

// Takes one question only below the limit, so two at once can't both take the last one.
export async function takeAskUnit(
  user: SessionUser,
  now = Date.now(),
): Promise<{ allowed: boolean; usage: AskAllowance }> {
  const { key, limit, shown } = askPeriod(user, now);
  const db = await getDb();
  const [taken] = await db
    .insert(usage)
    .values({ subject: user.id, feature: ASK_FEATURE, period: key, count: 1 })
    .onConflictDoUpdate({
      target: [usage.subject, usage.feature, usage.period],
      set: { count: sql`${usage.count} + 1` },
      setWhere: sql`${usage.count} < ${limit}`,
    })
    .returning({ count: usage.count });
  if (!taken) return { allowed: false, usage: { used: limit, limit, period: shown } };
  return { allowed: true, usage: { used: Math.min(taken.count, limit), limit, period: shown } };
}

// Pass takeAskUnit()'s now, so a refund just after a reset lands in the charged period.
export async function refundAskUnit(user: SessionUser, now: number): Promise<void> {
  const { key } = askPeriod(user, now);
  const db = await getDb();
  await db
    .update(usage)
    .set({ count: sql`${usage.count} - 1` })
    .where(
      and(
        eq(usage.subject, user.id),
        eq(usage.feature, ASK_FEATURE),
        eq(usage.period, key),
        gt(usage.count, 0),
      ),
    );
}
