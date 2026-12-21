import { and, eq, gte, inArray, or, sql, type SQL } from "drizzle-orm";
import { billingLog, usage } from "@/db/schema";
import { part, selecting, type Parts, type RowsOf } from "@/db/together";
import type { AccountId, SignedIn } from "@/features/auth/lib/session";
import { DAY_MS } from "@/lib/time";
import type { Payer } from "./call";
import { COUNTED, cycleKey, monthKey, resolvePeriod } from "./usage";

// What an account's meters read, for the statement that signs it in. Its plan, so its period, comes back in the same
// answer: the rows are those of every period it could be in, and the right ones are picked here.

// No billing period, 3 months or a year, is longer.
const LONGEST_PERIOD_MS = 400 * DAY_MS;

export const countReads = (id: AccountId, now: number) => ({
  counts: part(
    { feature: usage.feature, count: usage.count, bonus: usage.bonus, period: usage.period },
    (row) =>
      selecting
        .select(row)
        .from(usage)
        .where(
          and(
            eq(usage.subject, id),
            inArray(usage.feature, COUNTED),
            // Months are "2026-12"; the rest sort after "cycle:", the trial's "trial" too.
            or(
              eq(usage.period, monthKey(now)),
              gte(usage.period, cycleKey(now - LONGEST_PERIOD_MS)),
            ),
          ),
        ),
  ),
});

export type CountReads = ReturnType<typeof countReads>;

// An account as its sign-in read it, or as a caller that knows it read the same rows.
type Read<P extends Parts> = Pick<SignedIn<P>, "user" | "creditCents" | "now" | "rows">;

export function payerOf({ user, creditCents, now, rows }: Read<CountReads>): Payer {
  const { key } = resolvePeriod(user, now, { quiet: true });
  const counts = rows.counts.flatMap(({ period, ...row }) => (period === key ? [row] : []));
  return { user, creditCents, now, counts };
}

// Credit bought lately, for creditOf's monthCents.
export const topupReads = (id: AccountId, now: number) => ({
  topups: part({ cents: billingLog.cents, at: billingLog.at }, (row) =>
    selecting
      .select(row)
      .from(billingLog)
      .where(
        and(
          eq(billingLog.userId, id),
          eq(billingLog.kind, "topup"),
          gte(billingLog.at, now - LONGEST_PERIOD_MS),
        ),
      ),
  ),
});

// The email's fingerprint (trial.ts emailFingerprint), worked out where only the statement knows the email.
const SIGNED_IN_FINGERPRINT = sql<string>`(select encode(sha256(convert_to("email", 'UTF8')), 'hex') from "user")`;

export const meterReads = (
  id: AccountId,
  now: number,
  fingerprint: string | SQL<string> = SIGNED_IN_FINGERPRINT,
) => ({
  ...countReads(id, now),
  ...topupReads(id, now),
  ...trialReads(fingerprint),
});

// Whether this email had a trial or paid before, under any account.
export const trialReads = (fingerprint: string | SQL<string> = SIGNED_IN_FINGERPRINT) => ({
  trials: part({ kind: billingLog.ref }, (row) =>
    selecting
      .select(row)
      .from(billingLog)
      .where(and(eq(billingLog.kind, "trial"), eq(billingLog.key, fingerprint)))
      .limit(1),
  ),
});

export type MeterRows = Omit<Payer, "user"> &
  Pick<RowsOf<ReturnType<typeof meterReads>>, "topups" | "trials">;

export const metersOf = (account: Read<ReturnType<typeof meterReads>>): MeterRows => {
  const { topups, trials } = account.rows;
  return { ...payerOf(account), topups, trials };
};
