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

type CappedList = "applications" | "writings" | "saved_posts" | "saved_jobs";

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

export const fromAccount = (userId: string): SQL =>
  sql`from (select 1 from ${users} where ${users.id} = ${userId}::uuid for no key update) account`;
