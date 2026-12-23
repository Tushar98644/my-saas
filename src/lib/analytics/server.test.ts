// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ANONYMOUS_ID, captureBatch, captureServerEvent } from "./server";

vi.mock("./config", () => ({
  posthogKey: () => "phc_test",
  posthogServerHost: () => "https://posthog.test",
}));

const NOW = Date.UTC(2026, 11, 23, 12);
const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;
let answers: (number | Error)[];
let sent: { url: string; body: { api_key: string; batch: Record<string, unknown>[] } }[];

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  answers = [];
  sent = [];
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    sent.push({ url, body: JSON.parse(init.body) });
    const answer = answers.shift() ?? 200;
    if (answer instanceof Error) throw answer;
    return new Response(null, { status: answer });
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const RENEWAL = { plan: "pro", interval: "month", usd: 19 } as const;
const settle = () => vi.advanceTimersByTimeAsync(0);

it("sends one event with its person, its time and a uuid of its own", async () => {
  captureServerEvent("user-1", "subscription_renewed", RENEWAL, { set: { plan: "pro" } });
  await settle();
  expect(sent).toEqual([
    {
      url: "https://posthog.test/batch/",
      body: {
        api_key: "phc_test",
        batch: [
          {
            event: "subscription_renewed",
            distinct_id: "user-1",
            timestamp: new Date(NOW).toISOString(),
            uuid: expect.stringMatching(UUID),
            properties: {
              ...RENEWAL,
              $set: { plan: "pro" },
              $lib: "otto-server",
              $is_server: true,
              $geoip_disable: true,
            },
          },
        ],
      },
    },
  ]);
});

it("makes no person for a visitor who isn't signed in", async () => {
  captureServerEvent(ANONYMOUS_ID, "company_alert_confirmed", { company: "acme" });
  await settle();
  expect(sent[0]!.body.batch[0]).toMatchObject({
    distinct_id: ANONYMOUS_ID,
    properties: { $process_person_profile: false },
  });
});

it.each([
  ["a server error", 503, 2],
  ["too many requests", 429, 2],
  ["no answer", new Error("timeout"), 2],
  ["a refusal", 400, 1],
])("after %s sends the very same event again only when that can help", async (_, answer, times) => {
  answers = [answer, answer, answer];
  captureServerEvent("user-1", "subscription_renewed", RENEWAL);
  await settle();
  expect(sent).toHaveLength(times);
  expect(sent.at(-1)).toEqual(sent[0]);
  expect(console.warn).toHaveBeenCalledTimes(1);
});

it("sends a beacon once, each event with its own uuid", async () => {
  answers = [503];
  const one = { event: "$pageview", distinctId: "x", properties: { $pathname: "/pricing" } };
  captureBatch([one, { ...one, age: 1_000 }]);
  await settle();
  expect(sent).toHaveLength(1);
  const [first, second] = sent[0]!.body.batch;
  expect(first!.uuid).not.toBe(second!.uuid);
  expect(second).toMatchObject({
    timestamp: new Date(NOW - 1_000).toISOString(),
    properties: { $pathname: "/pricing", $lib: "otto-web", $geoip_disable: true },
  });
});
