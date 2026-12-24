import { sql } from "drizzle-orm";
import { DAY_MS } from "@/lib/time";
import type { AccountLimit } from "./session";

// What accounts that cost nothing may take together in a day: anybody can make a hundred, each with a full allowance
// of its own. They come after an account's own limit, and paid accounts are neither counted nor refused.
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

// Only the accounts of the last seven days, so that a crowd of new ones never shuts out the people already here.
export const newAccountsTotal = (key: string, max: number, now = Date.now()): AccountLimit =>
  together(
    `new:${key}`,
    max,
    sql`exists (select from "user" where "plan" = 'free' and "createdAt" > ${now - NEW_FOR_MS})`,
  );

// Every free account's, for those made long before they are used: far above the first, so only a crowd of them meets it.
export const freeAccountsTotal = (key: string, max: number): AccountLimit => together(key, max);

// Calls to a paid AI model. Free has a few a month each, and one account's tries, refused ones too, are a small part of
// everybody's. Pro never waits for them.
export const FREE_AI = { account: 15, together: 500 } as const;
export const freeAiLimits = (): readonly AccountLimit[] => [
  { key: "free-ai:user:", max: FREE_AI.account, windowMs: DAY_MS, when: FREE },
  together("ai", FREE_AI.together),
];

export const freeAiUsedUp = (wait: string) =>
  `Free accounts have used all of today's AI. Try again in ${wait}, or go on with Pro.`;
