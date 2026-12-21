import type { AccountLimit } from "@/features/auth/lib/session";
import { HOUR_MS } from "@/lib/time";

// Reads get their own buckets, so looking at the account page never uses up the billing links.
const READ_LIMITS = { history: 60, credit: 60, invoice: 30, export: 5 } as const;

export const readLimit = (kind: keyof typeof READ_LIMITS): AccountLimit => ({
  key: `${kind}:user:`,
  max: READ_LIMITS[kind],
  windowMs: HOUR_MS,
});
