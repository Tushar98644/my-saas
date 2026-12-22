import { sentryEnabled, TRANSITION_CUT_SHORT } from "./config";

type Sdk = typeof import("./sentry-browser");
type Held = { error: Error; type: string };

const MAX_HELD = 10;

let loading: Promise<Sdk | null> | null = null;
let userId: string | null = null;
const held: Held[] = [];

function hold(error: unknown, type: string): void {
  // Other origins' "Script error." events and non-Error rejections would be dropped by Sentry anyway.
  if (!(error instanceof Error) || TRANSITION_CUT_SHORT.test(error.message)) return;
  if (held.length < MAX_HELD) held.push({ error, type });
  void loadSentry();
}

const onError = (event: ErrorEvent) => hold(event.error, "auto.browser.global_handlers.onerror");
const onRejection = (event: PromiseRejectionEvent) =>
  hold(event.reason, "auto.browser.global_handlers.onunhandledrejection");

// Uncaught errors from before the SDK is up are kept and sent once it is, so loading it late loses none.
export function holdEarlyErrors(): void {
  if (!sentryEnabled("browser")) return;
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
}

function release(Sentry: Sdk): void {
  window.removeEventListener("error", onError);
  window.removeEventListener("unhandledrejection", onRejection);
  for (const { error, type } of held.splice(0)) {
    Sentry.captureException(error, { mechanism: { handled: false, type } });
  }
}

// Only ever a dynamic import: a static one would put the SDK in every page's chunk.
function loadSentry(): Promise<Sdk | null> {
  if (!sentryEnabled("browser")) return Promise.resolve(null);
  loading ??= import("./sentry-browser").then(
    (Sentry) => {
      Sentry.init(Sentry.sentryOptions("browser"));
      Sentry.setUser(userId ? { id: userId } : null);
      release(Sentry);
      return Sentry;
    },
    () => {
      loading = null;
      return null;
    },
  );
  return loading;
}

// The account's internal id only, never the email; applied when the SDK loads if it isn't up yet.
export function setErrorUser(id: string | null): void {
  userId = id;
  void loading?.then((Sentry) => Sentry?.setUser(id ? { id } : null));
}

export function reportClientError(error: unknown): void {
  void loadSentry().then((Sentry) => Sentry?.captureException(error));
}
