import { count, gt } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { userSettings } from "@/db/schema";
import { HOUR_MS } from "@/lib/time";

// Sign-in codes share this Resend account (about 100 a day free), so optional emails stay low.

const OPTIONAL_EMAILS = {
  perDay: 20,
  windowMs: 20 * HOUR_MS,
} as const;

function optionalEmailsPerDay(): number {
  const raw = process.env.OPTIONAL_EMAILS_PER_DAY?.trim();
  const value = raw ? Number(raw) : Number.NaN;
  return Number.isInteger(value) && value >= 0 ? value : OPTIONAL_EMAILS.perDay;
}

export async function optionalEmailRoom(now: number, database?: Db): Promise<number> {
  const db = database ?? (await getDb());
  const since = now - OPTIONAL_EMAILS.windowMs;
  const [[sent], [updates]] = await Promise.all([
    db.select({ n: count() }).from(userSettings).where(gt(userSettings.noticeSentAt, since)),
    db.select({ n: count() }).from(userSettings).where(gt(userSettings.marketingEmailedAt, since)),
  ]);
  const used = (sent?.n ?? 0) + (updates?.n ?? 0);
  return Math.max(0, optionalEmailsPerDay() - used);
}
