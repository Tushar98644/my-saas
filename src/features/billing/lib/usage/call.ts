import { createHash, randomUUID } from "node:crypto";
import { and, eq, gt, gte, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import {
  aiTokenBudget,
  isPaidPlan,
  planLimits,
  type Feature,
  type UsagePeriod,
  type UsageSnapshot,
} from "@/config/plans";
import { creditCents } from "@/config/topup";
import { getDb } from "@/db/client";
import { billingLog, meteredCalls, usage, users } from "@/db/schema";
import { insertFrom, part, selecting, together, type Part, type Parts } from "@/db/together";
import type { SessionUser } from "@/features/auth/lib/types";
import { creditUsable } from "@/features/billing/lib/credit";
import { RESULT_TTL_MS } from "@/lib/api/request-id";
import type { CreditNote } from "@/lib/api/types";
import { limitPart, type Limit } from "@/lib/limits/rate-limit";
import { MINUTE_MS } from "@/lib/time";
import {
  AI_TOKENS,
  publicPeriod,
  resolvePeriod,
  snapshotOf,
  type CountRow,
  type ResolvedPeriod,
} from "./usage";

// A paid-for AI call in three round trips: the account and its counts come with the sign-in, takeCall claims the run
// and takes its unit, and settleCall or undoCall closes it. Each write checks its own limit on the newest row, so two
// calls at once can't take the last unit, the last use of a pass or the same cents.

// Who pays, as the sign-in's statement read it (meter-rows.ts).
export type Payer = { user: SessionUser; counts: CountRow[]; creditCents: number; now: number };

export const PASS_USES = 3;
export const PASS_TTL_MS = 30 * MINUTE_MS;
// Longer than a metered route's maxDuration, so a run this old with no result has died.
export const RUN_MS = 90_000;

type Source = "pass" | "allowance" | { credit: string };

export type TakenUnit = {
  allowed: true;
  usage: UsageSnapshot;
  period: UsagePeriod;
  source: Source;
  credit: CreditNote | null;
};

export type RefusedUnit = {
  allowed: false;
  usage: UsageSnapshot;
  period: UsagePeriod;
  // The AI budget refused it, not the month's allowance.
  budget: boolean;
};

export type StoredRun = { result: unknown; demo: boolean; startedAt: number | null };

type TakeOptions = {
  // Replayable calls: the run's key, and when it is claimed. A `resume` only looks for its result.
  run?: { key: string; at: number; resume: boolean };
  // A follow-up rides on the unit an earlier call on the same subject took.
  pass?: string;
  // Whether credit may pay once the allowance or the AI budget is used up.
  credit?: boolean;
};

export type TakenCall =
  | { claimed: true; unit: TakenUnit | RefusedUnit }
  // Another run has the key (its row), or a call that couldn't pay found none.
  | { claimed: false; stored: StoredRun | null; unit: RefusedUnit | null };

export function budgetAllows({ user, counts, now }: Payer): boolean {
  const budget = aiTokenBudget(user.plan, resolvePeriod(user, now, { quiet: true }).kind);
  return budget === null || (counts.find((row) => row.feature === AI_TOKENS)?.count ?? 0) < budget;
}

const ofRun = (userId: string, key: string) =>
  and(eq(meteredCalls.userId, userId), eq(meteredCalls.kind, "result"), eq(meteredCalls.key, key));

export function passSubject(...parts: string[]): string {
  return createHash("sha256").update(parts.join("\u0000")).digest("base64url");
}

// A pass shares metered_calls with replayable results, keyed by its feature and subject.
const passKey = (feature: Feature, subject: string) => `${feature}:${subject}`;
const ofPass = (userId: string, feature: Feature, subject: string) =>
  and(
    eq(meteredCalls.userId, userId),
    eq(meteredCalls.kind, "pass"),
    eq(meteredCalls.key, passKey(feature, subject)),
  );

const none = (name: string) => sql`not exists (select from ${sql.identifier(name)})`;
const some = (name: string) => sql`exists (select from ${sql.identifier(name)})`;

// The pass first, then the month's allowance; past it, or past the AI budget, a paid plan's credit pays.
export async function takeCall(
  payer: Payer,
  feature: Feature,
  { run, pass, credit = true }: TakeOptions = {},
): Promise<TakenCall> {
  const { user, counts, now } = payer;
  const period = resolvePeriod(user, now);
  const limits = planLimits(user.plan, period.kind);
  const budgetAllowed = budgetAllows(payer);
  const price = credit && creditUsable(user) ? creditCents(feature) : null;
  const refused: RefusedUnit = {
    allowed: false,
    usage: snapshotOf(limits, counts),
    period: publicPeriod(period),
    budget: !budgetAllowed,
  };

  const { count = 0, bonus = 0 } = counts.find((row) => row.feature === feature) ?? {};
  const unitLeft = budgetAllowed && limits[feature] > 0 && count < limits[feature] + bonus;
  const passLeft = budgetAllowed && pass !== undefined;
  const creditLeft = price !== null && payer.creditCents >= price;
  // A call that can't pay claims nothing: it only gets a result already paid for.
  const claims = !run?.resume && (unitLeft || passLeft || creditLeft);
  if (!claims && !run) return { claimed: true, unit: refused };

  const db = await getDb();
  const stored = run && storedPart(user.id, run.key, run.at);
  if (stored && !claims) {
    const [held = null] = (await together(db, { stored })).stored;
    return { claimed: false, stored: held, unit: run.resume ? null : refused };
  }

  const mine = run ? some("claim") : sql`true`;
  const spendKey = randomUUID();
  const parts = {
    ...(run && stored && { stored, claim: claimPart(user.id, run.key, run.at) }),
    passed: part({ key: meteredCalls.key }, (columns) =>
      db
        .update(meteredCalls)
        .set({ usesLeft: sql`${meteredCalls.usesLeft} - 1` })
        .where(
          and(
            passLeft ? ofPass(user.id, feature, pass) : sql`false`,
            gt(meteredCalls.expiresAt, now),
            gt(meteredCalls.usesLeft, 0),
            mine,
          ),
        )
        .returning(columns),
    ),
    // Tried even when the counts read earlier say it is used up: a unit given back since goes before credit.
    taken: insertFrom(usage, {
      values: { subject: user.id, feature, period: period.key, count: 1 },
      from: sql`where ${budgetAllowed && limits[feature] > 0} and ${mine} and ${none("passed")}`,
      conflict: {
        on: [usage.subject, usage.feature, usage.period],
        set: { count: sql`${usage.count} + 1` },
        where: sql`${usage.count} < ${limits[feature]} + ${usage.bonus}`,
      },
      returning: { feature: usage.feature, count: usage.count, bonus: usage.bonus },
    }),
    paid: part({ balance: users.creditCents }, (columns) =>
      db
        .update(users)
        .set({ creditCents: sql`${users.creditCents} - ${price ?? 0}` })
        .where(
          and(
            eq(users.id, user.id),
            price === null ? sql`false` : gte(users.creditCents, price),
            mine,
            none("passed"),
            none("taken"),
          ),
        )
        .returning(columns),
    ),
    spent: insertFrom(billingLog, {
      values: {
        kind: "credit_spend",
        key: spendKey,
        userId: user.id,
        ref: feature,
        cents: price ?? 0,
        at: now,
      },
      from: sql`from "paid"`,
      returning: { key: billingLog.key },
    }),
  } satisfies Parts;
  const done = await together(db, parts);
  if (run && !done.claim?.length)
    return { claimed: false, stored: done.stored?.[0] ?? null, unit: null };

  const [unit] = done.taken;
  const [paid] = done.paid;
  if (!unit && !paid && done.passed.length === 0) return { claimed: true, unit: refused };
  return {
    claimed: true,
    unit: {
      allowed: true,
      usage: snapshotOf(
        limits,
        unit ? [...counts.filter((row) => row.feature !== feature), unit] : counts,
      ),
      period: publicPeriod(period),
      source: unit ? "allowance" : paid ? { credit: spendKey } : "pass",
      credit: paid && price !== null ? { cents: price, balanceCents: paid.balance } : null,
    },
  };
}

function storedPart(userId: string, key: string, at: number): Part<StoredRun> {
  const { result, demo, startedAt } = meteredCalls;
  return part({ result, demo, startedAt }, (columns) =>
    selecting
      .select(columns)
      .from(meteredCalls)
      .where(and(ofRun(userId, key), gt(meteredCalls.expiresAt, at)))
      .limit(1),
  );
}

// The slot for a run: free, out of date, or held by a run that died.
function claimPart(userId: string, key: string, at: number) {
  const run = { result: null, demo: false, startedAt: at, expiresAt: at + RESULT_TTL_MS };
  return insertFrom(meteredCalls, {
    values: { userId, kind: "result", key, ...run },
    from: sql``,
    conflict: {
      on: [meteredCalls.userId, meteredCalls.kind, meteredCalls.key],
      set: run,
      where: or(
        lte(meteredCalls.expiresAt, at),
        and(isNull(meteredCalls.result), lte(meteredCalls.startedAt, at - RUN_MS)),
      ),
    },
    returning: { key: meteredCalls.key },
  });
}

type Settled = {
  tokens: number;
  run?: { key: string; result: unknown; demo: boolean };
  // The subject whose follow-ups ride on this call; a new charged call starts a fresh pass rather than adding uses.
  opensPass?: string;
};

// The answer is ready: keeps it for a retry, opens its pass and adds what the AI used, in one statement.
export async function settleCall(
  { user, now }: Payer,
  feature: Feature,
  { tokens, run, opensPass }: Settled,
): Promise<void> {
  const db = await getDb();
  const passExpiresAt = now + PASS_TTL_MS;
  await runParts({
    ...tokensPart(user, tokens, now),
    ...(run && {
      saved: part({ key: meteredCalls.key }, (columns) =>
        db
          .update(meteredCalls)
          .set({ result: run.result, demo: run.demo, expiresAt: now + RESULT_TTL_MS })
          .where(ofRun(user.id, run.key))
          .returning(columns),
      ),
    }),
    ...(opensPass !== undefined && {
      opened: insertFrom(meteredCalls, {
        values: {
          userId: user.id,
          kind: "pass",
          key: passKey(feature, opensPass),
          usesLeft: PASS_USES,
          expiresAt: passExpiresAt,
        },
        from: sql``,
        conflict: {
          on: [meteredCalls.userId, meteredCalls.kind, meteredCalls.key],
          set: { usesLeft: PASS_USES, expiresAt: passExpiresAt },
        },
        returning: { key: meteredCalls.key },
      }),
    }),
  });
}

type Undone = {
  tokens: number;
  runKey?: string;
  // What pays for the call, and the pass it rode on.
  unit?: Pick<TakenUnit, "source">;
  pass?: string;
  // How often a failure that may still be billed gives its unit back; credit always comes back.
  cap?: Limit;
};

// No answer came: frees the run, adds what the AI used and gives the unit back, in one statement. False when the cap
// on give-backs kept it.
export async function undoCall(
  { user, now }: Payer,
  feature: Feature,
  { tokens, runKey, unit, pass, cap }: Undone,
): Promise<boolean> {
  const db = await getDb();
  const capped = cap && typeof unit?.source === "string" ? cap : null;
  const allowed = capped ? sql`(select "count" from "cap") <= ${capped.max}` : sql`true`;
  const done = await runParts({
    ...tokensPart(user, tokens, now),
    ...(runKey !== undefined && {
      dropped: part({ key: meteredCalls.key }, (columns) =>
        db
          .delete(meteredCalls)
          .where(and(ofRun(user.id, runKey), isNull(meteredCalls.result)))
          .returning(columns),
      ),
    }),
    ...(capped && { cap: limitPart(capped, now) }),
    ...(unit && backParts(user, feature, unit.source, pass, resolvePeriod(user, now), allowed)),
  });
  const taken = done.cap?.[0] as { count: number } | undefined;
  return !capped || (taken !== undefined && taken.count <= capped.max);
}

// The period is the one charged, so a refund just after a reset lands where the unit was taken.
function backParts(
  user: SessionUser,
  feature: Feature,
  source: Source,
  pass: string | undefined,
  { key: period }: ResolvedPeriod,
  allowed: SQL,
): Parts {
  if (source === "pass") {
    const back = sql`least(${meteredCalls.usesLeft} + 1, ${PASS_USES})`;
    return {
      back: part(
        { key: meteredCalls.key },
        ({ key }) =>
          sql`update ${meteredCalls} set uses_left = ${back} where ${and(ofPass(user.id, feature, pass ?? ""), allowed)} returning ${key}`,
      ),
    };
  }
  if (source === "allowance") {
    return {
      back: part(
        { feature: usage.feature },
        (columns) =>
          sql`update ${usage} set count = ${usage.count} - 1 where ${and(
            eq(usage.subject, user.id),
            eq(usage.feature, feature),
            eq(usage.period, period),
            gt(usage.count, 0),
            allowed,
          )} returning ${columns.feature}`,
      ),
    };
  }
  // Once: its spend row goes, and the cents with it. The account's row is locked first, as every credit write does.
  return {
    unspent: part(
      { cents: billingLog.cents },
      ({ cents }) =>
        sql`delete from ${billingLog} using (select 1 from ${users} where ${users.id} = ${user.id} for no key update) account where ${and(
          eq(billingLog.kind, "credit_spend"),
          eq(billingLog.key, source.credit),
          eq(billingLog.userId, user.id),
        )} returning ${cents}`,
    ),
    back: part(
      { id: users.id },
      ({ id }) =>
        sql`update ${users} set credit_cents = ${users.creditCents} + (select coalesce("cents", 0) from "unspent") where ${eq(users.id, user.id)} and ${some("unspent")} returning ${id}`,
    ),
  };
}

// `now` is when the call started, so a call ending just after a reset is charged where it began.
function tokensPart(user: SessionUser, tokens: number, now: number): Parts {
  if (tokens <= 0 || !isPaidPlan(user.plan)) return {};
  return {
    tokens: insertFrom(usage, {
      values: {
        subject: user.id,
        feature: AI_TOKENS,
        period: resolvePeriod(user, now, { quiet: true }).key,
        count: tokens,
      },
      from: sql``,
      conflict: {
        on: [usage.subject, usage.feature, usage.period],
        set: { count: sql`${usage.count} + ${tokens}` },
      },
      returning: { count: usage.count },
    }),
  };
}

async function runParts(parts: Parts): Promise<Record<string, unknown[]>> {
  return Object.keys(parts).length === 0 ? {} : together(await getDb(), parts);
}
