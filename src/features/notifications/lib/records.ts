import { eq, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { userSettings } from "@/db/schema";
import { FOLLOW_UP_DAYS } from "@/features/applications/lib/follow-up";

// The days after applying that a new application's follow-up date is set for.
export async function followUpDaysOf(db: Db, userId: string): Promise<number> {
  const [row] = await db
    .select({ followUpDays: userSettings.followUpDays })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);
  return row?.followUpDays ?? FOLLOW_UP_DAYS.default;
}

export function followUpDaysSql(userId: string): SQL<number> {
  return sql<number>`coalesce((select ${userSettings.followUpDays} from ${userSettings} where ${userSettings.userId} = ${userId}), ${FOLLOW_UP_DAYS.default})`;
}
