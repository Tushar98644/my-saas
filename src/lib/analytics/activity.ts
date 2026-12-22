import { isNull, lt, or, sql } from "drizzle-orm";
import { userSettings } from "@/db/schema";
import { insertFrom, type Part } from "@/db/together";
import type { AccountId } from "@/features/auth/lib/session";
import { DAY_MS } from "@/lib/time";
import { isAutomatedAgent } from "./agents";
import { posthogKey } from "./config";
import type { DashboardSection, EmailLanding } from "./landing";
import { trackingRefusedByHeaders } from "./privacy";
import { trackDashboardView, trackEmailClick, trackReturn } from "./retention";

const DAY_PARTS = { year: "numeric", month: "2-digit", day: "2-digit" } as const;

// The date where the person is, as YYYY-MM-DD; an unknown zone falls back to UTC.
export function calendarDay(now: number, timeZone?: string): string {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat("en-US", { ...DAY_PARTS, timeZone: timeZone || "UTC" });
  } catch {
    format = new Intl.DateTimeFormat("en-US", { ...DAY_PARTS, timeZone: "UTC" });
  }
  const parts = Object.fromEntries(
    format.formatToParts(now).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

// What signedIn (features/auth/lib/session.ts) is asked, to mark the day in the statement that finds the account: no
// row unless it is the account's first app page on that day, and never a day moved backwards. It writes, so the
// session is checked before the statement and not beside it, which `limits` asks for. Nothing without a day.
type Marked = { previous: string | null };
export const markingDay = (day: string | null) => ({
  reads: (id: AccountId, now: number): { marked?: Part<Marked> } =>
    day === null
      ? {}
      : {
          marked: insertFrom(userSettings, {
            values: { userId: sql`${id}`, activeOn: day, updatedAt: now },
            from: sql`from "user"`,
            conflict: {
              on: [userSettings.userId],
              set: { activeOn: day },
              where: or(isNull(userSettings.activeOn), lt(userSettings.activeOn, day)),
            },
            // A sub-select sees the table as it was before this statement: no day yet means the first one.
            returning: {
              previous: sql<
                string | null
              >`(select a.active_on::text from ${userSettings} a where a.user_id = ${id})`,
            },
          }),
        },
  ...(day === null ? {} : { limits: async () => [] }),
});

export type AppView = { section: DashboardSection; email?: EmailLanding | null };

// `marked`: what the statement above gave back, for the day it asked about.
export function trackAppView(
  userId: string,
  { section, email }: AppView,
  day: string | null = null,
  marked: readonly Marked[] = [],
): void {
  trackDashboardView(userId, section);
  if (email) trackEmailClick(userId, email);
  const [mark] = marked;
  if (day && mark)
    trackReturn(userId, section, mark.previous === null ? null : daysBetween(mark.previous, day));
}

// Off without a key; and crawlers, speed tests, headless browsers and people who refuse to be counted aren't visits.
// PostHog can't tell without the agent.
export const isCounted = (req: Request): boolean =>
  Boolean(posthogKey()) &&
  !trackingRefusedByHeaders(req.headers) &&
  !isAutomatedAgent(req.headers.get("user-agent"));
