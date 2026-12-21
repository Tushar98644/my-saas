import { eq, sql, type SQL } from "drizzle-orm";
import type { Tx } from "./client";
import { users } from "./schema";
import { part, type Part } from "./together";

// Serializes capped writes (and account deletion) for one account until commit.

export async function lockUser(tx: Tx, userId: string): Promise<boolean> {
  const rows = await tx
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    // "no key update" still lets foreign-key checks from other tables share the row.
    .for("no key update");
  return rows.length > 0;
}

// The lists with a cap per account (public.account_room).
type CappedList = "applications" | "writings" | "saved_posts" | "saved_jobs";

// lockUser and a count in the same statement as the write they guard: how many the account has, and whether it has
// `same` already. No row: no such account.
export function roomPart(
  userId: string,
  list: CappedList,
  same: string | null = null,
): Part<{ held: number; mine: boolean }> {
  return part({ held: sql<number>`held`, mine: sql<boolean>`mine` }, (room) => {
    const from = sql`public.account_room(${userId}::uuid, ${list}::text, ${same}::text)`;
    return sql`select ${room.held}, ${room.mine} from ${from}`;
  });
}

// lockUser as a write's source: one row, or none once the account is gone.
export const fromAccount = (userId: string): SQL =>
  sql`from (select 1 from ${users} where ${users.id} = ${userId}::uuid for no key update) account`;
