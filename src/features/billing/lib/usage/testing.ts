import { eq } from "drizzle-orm";
import type { Feature } from "@/config/plans";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import type { SessionUser } from "@/features/auth/lib/types";
import { budgetAllows, settleCall, takeCall, undoCall, type Payer } from "./call";
import { periodCounts, publicPeriod, resolvePeriod } from "./usage";

// For tests: the metering calls for an account that no sign-in has just read.

export async function payerFor(user: SessionUser, now = Date.now()): Promise<Payer> {
  const db = await getDb();
  const { key } = resolvePeriod(user, now, { quiet: true });
  const [row] = await db
    .select({ creditCents: users.creditCents })
    .from(users)
    .where(eq(users.id, user.id));
  const counts = await periodCounts(db, user.id, key);
  return { user, now, counts, creditCents: row?.creditCents ?? 0 };
}

async function takeUnit(user: SessionUser, feature: Feature, now: number, credit: boolean) {
  const { unit } = await takeCall(await payerFor(user, now), feature, { credit });
  if (!unit) throw new Error("no unit");
  return unit;
}

export const consumeUsage = (user: SessionUser, feature: Feature, now = Date.now()) =>
  takeUnit(user, feature, now, false);

export async function refundUsage(
  user: SessionUser,
  feature: Feature,
  now = Date.now(),
): Promise<void> {
  const unit = { source: "allowance" } as const;
  await undoCall(await payerFor(user, now), feature, { tokens: 0, unit });
}

export async function takeUnitOrCredit(user: SessionUser, feature: Feature, now: number) {
  const unit = await takeUnit(user, feature, now, true);
  if (!unit.allowed) return unit;
  const giveBack = async () => undoCall(await payerFor(user, now), feature, { tokens: 0, unit });
  return { ...unit, giveBack };
}

export async function checkAiBudget(user: SessionUser, now = Date.now()) {
  const period = publicPeriod(resolvePeriod(user, now, { quiet: true }));
  return { allowed: budgetAllows(await payerFor(user, now)), period };
}

export async function recordAiTokens(user: SessionUser, tokens: number, now: number) {
  await settleCall(await payerFor(user, now), "fix", { tokens });
}
