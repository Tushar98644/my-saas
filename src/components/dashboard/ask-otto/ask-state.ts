import { isPaidPlan, type PlanId } from "@/config/plans";
import { isApiError, isBudgetReached } from "@/lib/api/account";
import type { AskAllowance } from "@/lib/ask/types";

// What the panel offers: the question box (with what's left, once known), Pro's prompt on Free, or a used-up month.
export type AskGate =
  | { kind: "open"; left: number | null; limit: number | null }
  | { kind: "pro"; limit: number }
  | { kind: "used"; limit: number };

export function askGate(plan: PlanId, ask: AskAllowance | null | undefined): AskGate {
  if (!ask) return { kind: "open", left: null, limit: null };
  const left = Math.max(0, ask.limit - ask.used);
  if (left > 0) return { kind: "open", left, limit: ask.limit };
  return isPaidPlan(plan) ? { kind: "used", limit: ask.limit } : { kind: "pro", limit: ask.limit };
}

export type AskFailure = "limit" | "budget" | "busy" | "refused" | "failed";

// The panel words its own errors in the reader's language, by the route's code.
export function askFailure(error: unknown): AskFailure {
  if (isBudgetReached(error)) return "budget";
  if (isApiError(error, "limit_reached")) return "limit";
  if (isApiError(error, "rate_limited")) return "busy";
  if (isApiError(error, "ai_refused")) return "refused";
  return "failed";
}
