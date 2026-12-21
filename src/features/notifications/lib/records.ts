import { sql, type SQL } from "drizzle-orm";
import { userSettings } from "@/db/schema";
import { FOLLOW_UP_DAYS } from "@/features/applications/lib/follow-up";
import { DAY_MS } from "@/lib/time";

// The days after applying that a new application's follow-up date is set for.
export function followUpDaysSql(userId: string): SQL<number> {
  return sql<number>`coalesce((select ${userSettings.followUpDays} from ${userSettings} where ${userSettings.userId} = ${userId}), ${FOLLOW_UP_DAYS.default})`;
}

// When a new application is first followed up: those days after it was sent, and never before tomorrow.
export function firstFollowUpSql(userId: string, appliedAt: number, now: number): SQL<number> {
  return sql<number>`greatest(${appliedAt}::bigint + ${followUpDaysSql(userId)} * ${DAY_MS}::bigint, ${now + DAY_MS}::bigint)`;
}
