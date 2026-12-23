import { takeSeed } from "./seeds";
import { dropSeeds } from "@/lib/api/seeds";
import type {
  ApiErrorBody,
  ApiErrorCode,
  ApiErrorReason,
  CreditNote,
  HumanCheck,
  MeResponse,
} from "./types";

// The fetch core and the account reads every page makes; client.ts adds the rest, so a marketing page loads only this.
export class ApiClientError extends Error {
  readonly code: ApiErrorCode | "network_error";
  readonly status: number;
  readonly reason?: ApiErrorReason;
  readonly check?: HumanCheck;

  constructor(
    code: ApiErrorCode | "network_error",
    message: string,
    status: number,
    reason?: ApiErrorReason,
    check?: HumanCheck,
  ) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    if (reason) this.reason = reason;
    if (check) this.check = check;
  }
}

export function isApiError(error: unknown, code?: ApiClientError["code"]): error is ApiClientError {
  return error instanceof ApiClientError && (code === undefined || error.code === code);
}

// Too many calls from everybody together: the message says to sign in, which waiting a minute wouldn't.
export function isBusy(error: unknown): error is ApiClientError {
  return isApiError(error, "rate_limited") && error.reason === "busy";
}

export function isBudgetReached(error: unknown): boolean {
  return isApiError(error, "limit_reached") && error.reason === "ai_budget";
}

// No place for another tailored copy: no plan has more, and nothing of the month was spent.
export function isCopiesFull(error: unknown): boolean {
  return isApiError(error, "limit_reached") && error.reason === "copies";
}

// POSTs that change none of the layout's answers (lib/api/seeds), so those stay standing.
const READ_ONLY_POSTS: ReadonlySet<string> = new Set([
  "/api/resumes",
  "/api/jobs/matches",
  "/api/recap",
  "/api/ask",
]);

function isWrite(path: string, init?: RequestInit): boolean {
  const method = init?.method?.toUpperCase() ?? "GET";
  return method !== "GET" && method !== "HEAD" && !(method === "POST" && READ_ONLY_POSTS.has(path));
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (isWrite(path, init)) dropSeeds();
  let res: Response;
  try {
    res = await fetch(path, { credentials: "same-origin", ...init });
  } catch {
    throw new ApiClientError("network_error", "Can't reach the server. Check your connection.", 0);
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {}
  if (!res.ok || (body as { ok?: unknown } | null)?.ok !== true) {
    const error = (body as ApiErrorBody | null)?.error;
    throw new ApiClientError(
      error?.code ?? "server_error",
      error?.message ?? "Something went wrong. Please try again.",
      res.status,
      error?.reason,
      error?.check,
    );
  }
  const spent = (body as { creditSpent?: CreditNote } | null)?.creditSpent;
  if (spent) noteCreditSpent(spent);
  return body as T;
}

// Any metered answer credit paid for says so, wherever it was asked from.
function noteCreditSpent(credit: CreditNote): void {
  void import("@/features/account/components/upgrade/credit-spent")
    .then(({ showCreditSpent }) => showCreditSpent(credit))
    .catch(() => {});
}

export const postJson = (body: unknown, method = "POST"): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export const accountApi = {
  // In the app, POST /api/start has it already.
  me: async () =>
    ((await takeSeed("me")) as MeResponse | null) ??
    request<MeResponse>("/api/me", { cache: "no-store" }),
};
