// NEXT_PUBLIC_ names are written in full: Next only inlines literal reads.

export type SentryRuntime = "nodejs" | "edge" | "browser";

export function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function sentryDsn(runtime: SentryRuntime): string | undefined {
  const publicDsn = clean(process.env.NEXT_PUBLIC_SENTRY_DSN);
  if (runtime === "browser") return publicDsn;
  return clean(process.env.SENTRY_DSN) ?? publicDsn;
}

function devOptIn(): boolean {
  const flag = clean(process.env.NEXT_PUBLIC_SENTRY_DEV)?.toLowerCase();
  return flag === "1" || flag === "true";
}

export function sentryEnabled(runtime: SentryRuntime): boolean {
  if (!sentryDsn(runtime)) return false;
  if (process.env.NODE_ENV === "production") return true;
  return process.env.NODE_ENV === "development" && devOptIn();
}

// First-party, so ad blockers that drop requests to Sentry's own host still let reports through.
export const SENTRY_TUNNEL = "/api/relay";

// Server spans only, and off unless SENTRY_TRACES_SAMPLE_RATE asks for them: spans cost Vercel
// Active CPU on every page render, and the free plan allows about 8 CPU-minutes a day. The browser
// never traces. To turn tracing off, remove the variable rather than set it to "0": the Sentry SDK
// reads it itself when we leave the rate out, and 0 still builds an unsampled span per request.
export function traceSampleRate(): number | undefined {
  const rate = Number(clean(process.env.SENTRY_TRACES_SAMPLE_RATE));
  return Number.isFinite(rate) && rate > 0 ? Math.min(rate, 1) : undefined;
}

export function serverRuntime(): SentryRuntime {
  return process.env.NEXT_RUNTIME === "edge" ? "edge" : "nodejs";
}

// The blend from one page to the next ended early (another click, a hidden tab): the page itself is fine.
export const TRANSITION_CUT_SHORT = /view transition|transition was (aborted|skipped)/i;
