import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { users, userSettings } from "@/db/schema";
import { saveSettings } from "@/features/account/lib/settings";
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
    .select({ createdAt: users.createdAt, ...CHOICE_COLUMNS })
    .from(users)
    .leftJoin(userSettings, eq(userSettings.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);
  return row ? updatesOf(row, now) : null;
}

const CHOICE_COLUMNS = {
  optInAt: userSettings.marketingOptInAt,
  closedAt: userSettings.marketingPromptClosedAt,
};

export function updatesOf(
  row: { createdAt: number; optInAt: number | null; closedAt: number | null },
  now: number,
): EmailUpdates {
  const optedIn = row.optInAt !== null;
  return {
    optedIn,
    promptOpen: !optedIn && row.closedAt === null,
    newAccount: now - row.createdAt < NEW_ACCOUNT_MS,
  };
}

// The choice as it stands after the change; null when the account is gone.
export async function saveEmailUpdates(
  userId: string,
  change: EmailUpdatesBody,
  now = Date.now(),
): Promise<EmailUpdates | null> {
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
  const saved = await saveSettings(
    userId,
    { ...first, updatedAt: now },
    {
      ...CHOICE_COLUMNS,
      createdAt: sql<number>`(select u.created_at from ${users} u where u.id = ${userSettings.userId})`,
    },
    { change: { ...set, updatedAt: now } },
  );
  if (!saved) return null;
  log.info("notifications.email_updates_saved", {
    change: "closePrompt" in change ? "close" : change.optIn ? `in_${change.source}` : "out",
  });
  return updatesOf(saved, now);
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
export async function stopEmailUpdates(userId: string, now = Date.now()): Promise<boolean> {
  return (await saveEmailUpdates(userId, { optIn: false }, now)) !== null;
}
