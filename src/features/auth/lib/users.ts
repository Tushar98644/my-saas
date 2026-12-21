import { eq, getTableColumns, sql } from "drizzle-orm";
import { asInterval, asPlan } from "@/config/plans";
import { getDb } from "@/db/client";
import { users, type UserRow } from "@/db/schema";
import { captureServerEvent } from "@/lib/analytics/server";
import {
  readSignupSource,
  signupSourceColumns,
  signupSourceFields,
} from "@/lib/analytics/signup-source-server";
import { normalizeEmail } from "@/features/auth/lib/policy";
import type { SessionUser } from "@/features/auth/lib/types";
import { log } from "@/lib/log";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Postgres errors on a non-uuid instead of finding nothing, and outside ids may be anything.
export function isUserId(value: string): boolean {
  return UUID.test(value);
}

export async function findUserById(id: string): Promise<UserRow | null> {
  if (!isUserId(id)) return null;
  const db = await getDb();
  const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return row ?? null;
}

export type AuthIdentity = { id: string; email: string };

// `known` is this id's row (or null for none) when the caller has already read it; without it one upsert finds,
// moves or makes the row.
export async function ensureUser(
  identity: AuthIdentity,
  now = Date.now(),
  known?: UserRow | null,
): Promise<UserRow> {
  const email = normalizeEmail(identity.email);
  if (known?.email === email) return known;
  // Only a new row takes the signup source; an existing one keeps what it had (the conflict sets email only).
  const source = known ? null : await readSignupSource();
  const db = await getDb();
  const [saved] = await db
    .insert(users)
    .values({
      id: identity.id,
      email,
      plan: "free",
      ...signupSourceColumns(source),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: users.id,
      set: {
        email,
        updatedAt: sql`case when ${users.email} = ${email} then ${users.updatedAt} else ${now}::bigint end`,
      },
    })
    // A row the insert made has no xmax; one the conflict updated does.
    .returning({ ...getTableColumns(users), created: sql<boolean>`(xmax = 0)` });
  if (!saved) throw new Error("ensureUser: upsert returned no row");
  const { created, ...row } = saved;
  if (created) {
    const fields = signupSourceFields(source);
    captureServerEvent(row.id, "signed_up", fields);
    log.info("user.signed_up", { ...fields, sourced: source !== null });
  }
  return row;
}

// Everything the account owns goes with its row (on delete cascade), in one statement. Billing and the auth user
// aren't touched here: DELETE /api/account handles both, in order.
export async function deleteUserData(userId: string): Promise<void> {
  if (!isUserId(userId)) return;
  const db = await getDb();
  await db.delete(users).where(eq(users.id, userId));
}

export function toSessionUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    email: row.email,
    plan: asPlan(row.plan),
    planInterval: asInterval(row.planInterval),
    planRenewsAt: row.planRenewsAt,
    trialEndsAt: row.trialEndsAt,
    planPeriodStartsAt: row.planPeriodStartsAt,
    planPeriodEndsAt: row.planPeriodEndsAt,
  };
}
