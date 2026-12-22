import { after } from "next/server";
import { sentryEnabled, serverRuntime } from "./config";
import { sentryOptions } from "./options";
import { safeTags } from "./scrub";

type Sdk = typeof import("@sentry/nextjs");

type Fields = Record<string, string | number | boolean | null | undefined>;

const FLUSH_TIMEOUT_MS = 2_000;

let loading: Promise<Sdk> | null = null;

// Asked for by every error, set up by the first. Routes are bundled apart, each with its own copy of this file: init
// gives a second caller the client that is already there.
export function loadSentry(): Promise<Sdk> {
  loading ??= import("@sentry/nextjs").then(
    (Sentry) => {
      Sentry.init(sentryOptions(serverRuntime()));
      return Sentry;
    },
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

// Resolves once `capture` has run, never rejects; the report itself goes out behind the response.
export async function withSentry(capture: (Sentry: Sdk) => void): Promise<void> {
  const captured = loadSentry().then((Sentry) => {
    capture(Sentry);
    return Sentry;
  });
  const sent = captured.then((Sentry) => Sentry.flush(FLUSH_TIMEOUT_MS)).catch(() => false);
  try {
    // A function can be frozen the moment it responds; after() keeps it alive until the report is out.
    after(sent);
  } catch {}
  await captured.catch(() => {});
}

export function reportError(event: string, error: unknown, fields: Fields = {}): void {
  if (!sentryEnabled(serverRuntime())) return;
  const exception =
    error instanceof Error ? error : new Error(typeof error === "string" ? error : event);
  const tags = { ...safeTags(fields), "log.event": event };
  const user = typeof fields.userId === "string" ? { user: { id: fields.userId } } : {};
  void withSentry((Sentry) => Sentry.captureException(exception, { tags, ...user }));
}
