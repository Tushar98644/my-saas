import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, count, eq, getTableColumns, gt, inArray, lte, max, min, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { extensionTokens, users } from "@/db/schema";
import { insertFrom, part, selecting, together, type Parts } from "@/db/together";
import {
  accountOf,
  readAccount,
  SIGNED_IN_ID,
  type AccountLimit,
  type Ask,
  type SignedIn,
} from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import { DAY_MS } from "@/lib/time";
import { EXTENSION_LIMITS, EXTENSION_TOKEN_PREFIX, type ExtensionConnection } from "./types";

const LIFETIME_MS = EXTENSION_LIMITS.tokenDays * DAY_MS;
const MAX_TOKEN_CHARS = 128;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

export type IssuedToken = { token: string; expiresAt: number };

// Under the account lock, so two connects at once can't pass the per-account cap.
export async function issueExtensionToken(
  userId: string,
  now = Date.now(),
): Promise<IssuedToken | null> {
  const token = `${EXTENSION_TOKEN_PREFIX}${randomBytes(32).toString("base64url")}`;
  const expiresAt = now + LIFETIME_MS;
  const room = sql`public.trim_extension_tokens(${userId}::uuid, ${EXTENSION_LIMITS.tokensPerUser - 1}::integer)`;
  const { issued } = await together(await getDb(), {
    issued: insertFrom(extensionTokens, {
      values: {
        id: randomUUID(),
        userId,
        tokenHash: hashToken(token),
        createdAt: now,
        lastUsedAt: now,
        expiresAt,
      },
      from: sql`from ${room} as account(found) where account.found`,
      returning: { id: extensionTokens.id },
    }),
  });
  return issued.length > 0 ? { token, expiresAt } : null;
}

export type TokenAuth = { tokenId: string; user: SessionUser };

export function bearerToken(req: Request): string | null {
  const header = req.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  const token = match?.[1] ?? "";
  return token.startsWith(EXTENSION_TOKEN_PREFIX) && token.length <= MAX_TOKEN_CHARS ? token : null;
}

// Sliding expiry: a browser that keeps using Otto stays connected; one left alone for 90 days doesn't. The account
// comes with whatever else the route asks for, and its limits are counted, all in the statement that checks the token.
export async function verifyExtensionToken<P extends Parts = Record<never, never>>(
  token: string,
  now = Date.now(),
  { limits = [], reads }: { limits?: readonly AccountLimit[]; reads?: Ask<P>["reads"] } = {},
): Promise<(TokenAuth & Omit<SignedIn<P>, "user">) | null> {
  const live = and(
    eq(extensionTokens.tokenHash, hashToken(token)),
    eq(extensionTokens.scope, "extension"),
    gt(extensionTokens.expiresAt, now),
  );
  const who = part(getTableColumns(users), (row) =>
    selecting
      .select(row)
      .from(extensionTokens)
      .innerJoin(users, eq(users.id, extensionTokens.userId))
      .where(live)
      .limit(1),
  );
  const { row, rows, refused, also } = await readAccount(
    who,
    SIGNED_IN_ID,
    { reads },
    limits,
    now,
    {
      token: part({ id: extensionTokens.id }, (columns) =>
        selecting.select(columns).from(extensionTokens).where(live).limit(1),
      ),
      slid: part(
        { id: extensionTokens.id },
        ({ id }) =>
          sql`update ${extensionTokens} set last_used_at = ${now}, expires_at = ${now + LIFETIME_MS} where ${and(
            live,
            lte(extensionTokens.lastUsedAt, now - EXTENSION_LIMITS.slideAfterMs),
          )} returning ${id}`,
      ),
    },
  );
  const tokenId = also.token[0]?.id;
  return row && tokenId ? { ...accountOf(row), tokenId, rows, refused, now } : null;
}

export async function revokeExtensionToken(userId: string, tokenId: string): Promise<void> {
  const db = await getDb();
  await db
    .delete(extensionTokens)
    .where(and(eq(extensionTokens.userId, userId), eq(extensionTokens.id, tokenId)));
}

export async function revokeExtensionTokens(userId: string): Promise<number> {
  const db = await getDb();
  const gone = await db
    .delete(extensionTokens)
    .where(eq(extensionTokens.userId, userId))
    .returning({ id: extensionTokens.id });
  return gone.length;
}

export async function extensionConnection(
  userId: string,
  now = Date.now(),
): Promise<ExtensionConnection | null> {
  const db = await getDb();
  const [row] = await db
    .select({
      connectedAt: min(extensionTokens.createdAt),
      lastUsedAt: max(extensionTokens.lastUsedAt),
      browsers: count(),
    })
    .from(extensionTokens)
    .where(and(eq(extensionTokens.userId, userId), gt(extensionTokens.expiresAt, now)));
  if (!row || row.browsers === 0 || row.connectedAt === null || row.lastUsedAt === null)
    return null;
  return {
    connectedAt: Number(row.connectedAt),
    lastUsedAt: Number(row.lastUsedAt),
    browsers: row.browsers,
  };
}

export async function deleteExpiredExtensionTokens(now: number, batch: number): Promise<number> {
  const db = await getDb();
  const expired = db
    .select({ id: extensionTokens.id })
    .from(extensionTokens)
    .where(lte(extensionTokens.expiresAt, now))
    .limit(batch);
  const gone = await db
    .delete(extensionTokens)
    .where(inArray(extensionTokens.id, expired))
    .returning({ id: extensionTokens.id });
  return gone.length;
}
