import { fail, ok } from "@/lib/api/respond";
import type { ApiErrorCode } from "@/lib/api/types";
import { handleWebhook } from "@/features/billing/lib";
import { clientNetwork } from "@/lib/http";
import { burstLimit } from "@/lib/limits/burst-limit";
import { log } from "@/lib/log";
import { MINUTE_MS, retryAfterHeader } from "@/lib/time";

export const runtime = "nodejs";

const CALLS_PER_MINUTE = 120;

// Dodo calls this; the Standard Webhooks signature is the auth. Dodo only reads the status code.
export async function POST(req: Request) {
  // Before the body is read. Dodo sends one event at a time and tries a refused one again.
  const limit = burstLimit(`webhook:${clientNetwork(req)}`, CALLS_PER_MINUTE, MINUTE_MS);
  if (!limit.allowed)
    return fail("rate_limited", "too_many_events", 429, retryAfterHeader(limit.retryAfterMs));
  let rawBody: string;
  try {
    // The signature covers the exact bytes Dodo sent: read them before anything parses the body.
    rawBody = await req.text();
  } catch {
    return fail("bad_request", "unreadable_body", 400);
  }
  try {
    const { status, message } = await handleWebhook(rawBody, req.headers);
    return status < 400 ? ok({ message }, { status }) : fail(errorCode(status), message, status);
  } catch (error) {
    log.error("billing.webhook_crashed", error);
    return fail("server_error", "server_error", 500);
  }
}

function errorCode(status: number): ApiErrorCode {
  if (status === 401) return "unauthorized";
  if (status === 413) return "too_large";
  if (status === 503) return "billing_unavailable";
  return status < 500 ? "bad_request" : "server_error";
}
