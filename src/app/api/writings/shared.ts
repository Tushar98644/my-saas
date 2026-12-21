import type { AccountLimit } from "@/features/auth/lib/session";
import { tooManyWrites } from "@/lib/api/limits";
import { HOUR_MS } from "@/lib/time";

export const SIGN_IN = "Sign in to see your cover letters.";
export const NOT_FOUND = "That isn't in your list anymore.";
// Shown under an outreach message that didn't save, where reloading would lose it.
export const INVALID = "That couldn't be saved.";

export const WRITES: AccountLimit = { key: "writings:write:user:", max: 600, windowMs: HOUR_MS };
export const tooMany = tooManyWrites("changes");
