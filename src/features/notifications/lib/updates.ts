import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { lockUser } from "@/db/locks";
import { users, userSettings } from "@/db/schema";
import { log } from "@/lib/log";
import { DAY_MS } from "@/lib/time";
import type { EmailUpdates, EmailUpdatesBody } from "./types";

// The one-tap opt-in for optional emails (weekly matches and rare campaigns like the January push). Nobody is in until they say yes; the account switch or any email's unsubscribe link takes them out.

// The dashboard card waits this long after sign-up unless matches are already on screen.
export const NEW_ACCOUNT_MS = 3 * DAY_MS;

export async function readEmailUpdates(
  userId: string,
  now = Date.now(),
): Promise<EmailUpdates | null> {
  const db = await getDb();
  const [row] = await db
    .select({
      createdAt: users.createdAt,
      optInAt: userSettings.marketingOptInAt,
      closedAt: userSettings.marketingPromptClosedAt,
    })
    .from(users)
    .leftJoin(userSettings, eq(userSettings.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);
  if (!row) return null;
  const optedIn = row.optInAt !== null;
  return {
    optedIn,
    promptOpen: !optedIn && row.closedAt === null,
    newAccount: now - row.createdAt < NEW_ACCOUNT_MS,
  };
}

// Under the account's lock; false when the account is gone.
export async function saveEmailUpdates(
  userId: string,
  change: EmailUpdatesBody,
  now = Date.now(),
): Promise<boolean> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    if (!(await lockUser(tx, userId))) return false;
    const set =
      "closePrompt" in change
        ? {
            marketingPromptClosedAt: sql`coalesce(${userSettings.marketingPromptClosedAt}, ${now}::bigint)`,
          }
        : change.optIn
          ? {
              marketingOptInAt: sql`coalesce(${userSettings.marketingOptInAt}, ${now}::bigint)`,
              marketingOptInSource: sql`coalesce(${userSettings.marketingOptInSource}, ${change.source})`,
              marketingPromptClosedAt: sql`coalesce(${userSettings.marketingPromptClosedAt}, ${now}::bigint)`,
            }
          : optedOut(now);
    const first =
      "closePrompt" in change
        ? { marketingPromptClosedAt: now }
        : change.optIn
          ? {
              marketingOptInAt: now,
              marketingOptInSource: change.source,
              marketingPromptClosedAt: now,
            }
          : { marketingPromptClosedAt: now };
    await tx
      .insert(userSettings)
      .values({ userId, ...first, updatedAt: now })
      .onConflictDoUpdate({ target: userSettings.userId, set: { ...set, updatedAt: now } });
    log.info("notifications.email_updates_saved", {
      change: "closePrompt" in change ? "close" : change.optIn ? `in_${change.source}` : "out",
    });
    return true;
  });
}

// Off, and the card never asks again.
function optedOut(now: number) {
  return {
    marketingOptInAt: null,
    marketingOptInSource: null,
    marketingPromptClosedAt: sql`coalesce(${userSettings.marketingPromptClosedAt}, ${now}::bigint)`,
  };
}

// The one-click unsubscribe; false when the account is gone.
export function stopEmailUpdates(userId: string, now = Date.now()): Promise<boolean> {
  return saveEmailUpdates(userId, { optIn: false }, now);
}
