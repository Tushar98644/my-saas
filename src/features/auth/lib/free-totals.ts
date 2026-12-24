import { sql } from "drizzle-orm";
import { DAY_MS } from "@/lib/time";
import type { AccountLimit } from "./session";

// Anybody can make a hundred free accounts, so together they have a daily limit as well.
export const FREE = sql`exists (select from "user" where "plan" = 'free')`;
const NEW_FOR_MS = 7 * DAY_MS;

const together = (key: string, max: number, when = FREE): AccountLimit => ({
  key: `free:${key}`,
  max,
  windowMs: DAY_MS,
  whole: true,
  shared: true,
  when,
});

// Only accounts of the last seven days, so a crowd of new ones never shuts out existing people.
export const newAccountsTotal = (key: string, max: number, now = Date.now()): AccountLimit =>
  together(
    `new:${key}`,
    max,
    sql`exists (select from "user" where "plan" = 'free' and "createdAt" > ${now - NEW_FOR_MS})`,
  );

export const freeAccountsTotal = (key: string, max: number): AccountLimit => together(key, max);

export const FREE_AI = { account: 15, together: 500 } as const;
export const freeAiLimits = (): readonly AccountLimit[] => [
  { key: "free-ai:user:", max: FREE_AI.account, windowMs: DAY_MS, when: FREE },
  together("ai", FREE_AI.together),
];

export const freeAiUsedUp = (wait: string) =>
  `Free accounts have used all of today's AI. Try again in ${wait}, or go on with Pro.`;
