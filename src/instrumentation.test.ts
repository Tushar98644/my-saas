import { afterEach, beforeEach, expect, it, vi } from "vitest";

const sentry = vi.hoisted(() => ({
  loaded: 0,
  init: vi.fn(),
  captureException: vi.fn(),
  captureRequestError: vi.fn(),
  flush: vi.fn(async () => true),
}));
vi.mock("@sentry/nextjs", () => {
  sentry.loaded += 1;
  return sentry;
});

const request = { path: "/api/x", method: "GET", headers: {} };
const context = {
  routerKind: "App Router",
  routePath: "/api/x",
  routeType: "route",
  revalidateReason: undefined,
} as const;

// The test runner listens for these too, and would fail the run.
let runners: NodeJS.UnhandledRejectionListener[] = [];

beforeEach(() => {
  runners = process.listeners("unhandledRejection");
  process.removeAllListeners("unhandledRejection");
  vi.resetModules();
  vi.clearAllMocks();
  sentry.loaded = 0;
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  vi.stubEnv("SENTRY_DSN", "https://key@o1.ingest.sentry.io/1");
  vi.stubEnv("SENTRY_TRACES_SAMPLE_RATE", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  process.removeAllListeners("unhandledRejection");
  for (const runner of runners) process.on("unhandledRejection", runner);
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("starts without the SDK; the first error brings it, set up once with the scrubber", async () => {
  const { register, onRequestError } = await import("./instrumentation");
  await register();
  expect(sentry.loaded).toBe(0);

  const error = new Error("boom");
  await onRequestError(error, request, context);
  await onRequestError(error, request, context);
  expect(sentry.init).toHaveBeenCalledTimes(1);
  expect(sentry.init.mock.calls[0]![0]).toMatchObject({
    sendDefaultPii: false,
    beforeSend: expect.any(Function),
  });
  expect(sentry.captureRequestError.mock.calls).toEqual([
    [error, request, context],
    [error, request, context],
  ]);
  expect(sentry.init.mock.invocationCallOrder[0]).toBeLessThan(
    sentry.captureRequestError.mock.invocationCallOrder[0]!,
  );
});

it("logs and reports a promise that fails outside a request, once", async () => {
  const { register } = await import("./instrumentation");
  await register();
  const reason = new Error("nobody caught this");
  process.emit("unhandledRejection", reason, Promise.resolve());
  await vi.waitFor(() => expect(sentry.captureException).toHaveBeenCalledTimes(1));
  expect(sentry.captureException.mock.calls[0]![0]).toBe(reason);
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining("nobody caught this"));
  const { integrations } = sentry.init.mock.calls[0]![0];
  expect(integrations([{ name: "OnUnhandledRejection" }, { name: "Dedupe" }])).toEqual([
    { name: "Dedupe" },
  ]);
});

it("loads it from the start only for tracing", async () => {
  vi.stubEnv("SENTRY_TRACES_SAMPLE_RATE", "0.05");
  await (await import("./instrumentation")).register();
  expect(sentry.init).toHaveBeenCalledTimes(1);
});
