import type { captureRequestError } from "@sentry/nextjs";
import { sentryEnabled, serverRuntime, traceSampleRate } from "@/lib/observability/config";

// The Sentry SDK is about 0.3 s of CPU, so it loads with the first error.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && sentryEnabled("nodejs")) {
    // In place of the SDK's own listener, which would only be there after an error.
    process.on("unhandledRejection", (reason) => {
      void import("@/lib/log").then(({ log }) => log.error("process.unhandled_rejection", reason));
    });
    if (traceSampleRate()) await (await import("@/lib/observability/report")).loadSentry();
  }
}

export async function onRequestError(
  ...args: Parameters<typeof captureRequestError>
): Promise<void> {
  if (!sentryEnabled(serverRuntime())) return;
  const { withSentry } = await import("@/lib/observability/report");
  await withSentry((Sentry) => Sentry.captureRequestError(...args));
}
