import type { RefObject } from "react";
import type { OttoLines } from "@/components/mascot/lines";
import type { AccountGate } from "@/features/account/components/account-gate";
import { patchMe } from "@/features/account/components/use-me";
import { api, isApiError, isBudgetReached } from "@/lib/api/client";
import type { FixResponse } from "@/lib/api/types";
import { recallFix, rememberFix, type FixRequest } from "./fix-memory";
import { fixErrorMessage, type FixProblem } from "./fix-text";

// `halt`: the next line would fail the same way.
export type Asked = { response: FixResponse } | { problem: FixProblem; halt: boolean };

// The problem behind an error the account gate took: it opened sign-in or the upgrade prompt.
export function gateProblem(error: unknown): FixProblem {
  return isApiError(error, "limit_reached") || isApiError(error, "upgrade_required")
    ? { kind: "limit", budget: isBudgetReached(error) }
    : { kind: "signin" };
}

// One request per line. Null when the answer came after `wanted` turned false.
export async function askOtto(
  request: FixRequest,
  gate: RefObject<AccountGate>,
  otto: RefObject<OttoLines>,
  wanted: () => boolean = () => true,
): Promise<Asked | null> {
  const known = recallFix(request);
  if (known) return { response: known };
  try {
    const response = await api.fix({ ...request, answers: [...request.answers] });
    patchMe({ usage: response.usage });
    rememberFix(request, response);
    return wanted() ? { response } : null;
  } catch (error) {
    if (!wanted()) return null;
    if (gate.current.handleApiError(error, "fix")) {
      return { problem: gateProblem(error), halt: true };
    }
    return {
      problem: { kind: "error", message: fixErrorMessage(error, otto.current) },
      halt: isApiError(error, "rate_limited") || isApiError(error, "network_error"),
    };
  }
}
