import { sql, type SQL } from "drizzle-orm";
import { userSettings } from "@/db/schema";
import { FOLLOW_UP_DAYS } from "@/features/applications/lib/follow-up";
import { DAY_MS } from "@/lib/time";

export function followUpDaysSql(userId: string): SQL<number> {
  return sql<number>`coalesce((select ${userSettings.followUpDays} from ${userSettings} where ${userSettings.userId} = ${userId}), ${FOLLOW_UP_DAYS.default})`;
}

export function firstFollowUpSql(userId: string, appliedAt: number, now: number): SQL<number> {
  return sql<number>`greatest(${appliedAt}::bigint + ${followUpDaysSql(userId)} * ${DAY_MS}::bigint, ${now + DAY_MS}::bigint)`;
}
