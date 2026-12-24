import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { beaconEvent, BeaconSchema, KeptNotesSchema, type Beacon, type BeaconItem } from "./beacon";
import {
  flushBeacon,
  resetAnalyticsForTests,
  sendVitalsOnLeave,
  track,
  trackPageView,
} from "./client";
import { limitReached } from "./free-limit";
import { NOTES_KEY } from "./keys";
import { captureBatch } from "./server";

vi.mock("./config", () => ({
  posthogKey: () => "phc_test",
  posthogServerHost: () => "https://posthog.test",
}));

const START = Date.UTC(2026, 11, 22, 12);
const MINUTE = 60_000;
const kept = new Map<string, string>();
let page: EventTarget & { visibilityState: string; cookie: string };
let win: EventTarget;
let sent: { by: "beacon" | "fetch"; body: Beacon }[];

const types = (index: number) => sent[index]!.body.items.map(({ type }) => type);
const hide = () => {
  page.visibilityState = "hidden";
  page.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  vi.useFakeTimers({ now: START });
  kept.clear();
  sent = [];
  page = Object.assign(new EventTarget(), {
    visibilityState: "visible",
    cookie: "",
    referrer: "",
    documentElement: { scrollHeight: 4_000 },
  });
  const localStorage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
  const navigator = {
    sendBeacon: (_url: string, blob: Blob) => {
      expect(blob.type).toBe("application/json");
      const entry = { by: "beacon" as const, body: null as unknown as Beacon };
      sent.push(entry);
      void blob.text().then((text) => (entry.body = JSON.parse(text)));
      return true;
    },
  };
  win = Object.assign(new EventTarget(), {
    navigator,
    localStorage,
    location: {
      search: "",
      hostname: "otto.test",
      pathname: "/pricing",
      href: "https://otto.test/pricing",
    },
    innerHeight: 800,
    scrollY: 0,
    setTimeout: (run: () => void, ms: number) => setTimeout(run, ms),
  });
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", page);
  vi.stubGlobal("navigator", navigator);
  vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
    sent.push({ by: "fetch", body: JSON.parse(init.body) as Beacon });
    return Response.json({ identified: true });
  });
});

afterEach(() => {
  resetAnalyticsForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("what the browser sends", () => {
  it("is one call for a page: the view, its vitals and how long it was read, when it is hidden", async () => {
    trackPageView("/pricing", "/pricing");
    sendVitalsOnLeave("/pricing", { LCP: 900 });
    win.dispatchEvent(new Event("pointermove"));
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    expect(sent).toEqual([]);

    win.dispatchEvent(new Event("pagehide"));
    hide();
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.by).toBe("beacon");
    expect(types(0)).toEqual(["view", "leave", "vitals"]);
    expect(sent[0]!.body.items.map(({ age }) => age)).toEqual([2 * MINUTE, 0, 0]);
    expect(sent[0]!.body.items[1]).toMatchObject({ seconds: 120 });
    expect(BeaconSchema.safeParse(sent[0]!.body).success).toBe(true);
  });

  it("is nothing for a page only loaded and closed", async () => {
    trackPageView("/pricing", "/pricing");
    await vi.advanceTimersByTimeAsync(1_000);
    hide();
    win.dispatchEvent(new Event("pagehide"));
    expect(sent).toEqual([]);
  });

  it("goes at once for a named event only; a page of the app waits for its end too", async () => {
    trackPageView("/pricing", "/pricing");
    track("upgrade_clicked", {} as never);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(types(0)).toEqual(["view", "event"]);
    expect(sent[0]!.by).toBe("fetch");

    page.cookie = "otto_si=aaaaaaaa";
    trackPageView("/dashboard/jobs", "/dashboard/jobs");
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(sent).toHaveLength(1);
    hide();
    await vi.advanceTimersByTimeAsync(0);
    expect(types(1)).toEqual(["leave", "view", "leave"]);
    expect(sent[1]!.by).toBe("beacon");
  });

  it("is nothing for an app page POST /api/start counted: how it was left waits for the next one", async () => {
    page.cookie = "otto_si=aaaaaaaa";
    Object.assign(win, { ottoOpened: "/pricing" });
    trackPageView("/dashboard/jobs", "/dashboard/jobs");
    await vi.advanceTimersByTimeAsync(MINUTE);
    hide();
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual([]);
    const { items } = KeptNotesSchema.parse(JSON.parse(kept.get(NOTES_KEY)!));
    expect(items.map(({ type }) => type)).toEqual(["view", "leave"]);

    trackPageView("/map", "/map");
    await vi.advanceTimersByTimeAsync(MINUTE);
    hide();
    await vi.advanceTimersByTimeAsync(0);
    expect(types(0)).toEqual(["view", "leave"]);
  });

  it("is no call more for a job opened, a lock met or Get Pro pressed signed out", async () => {
    trackPageView("/", "/");
    for (let opened = 0; opened < 40; opened += 1) track("job_opened");
    track("upgrade_clicked", { signed_in: false, interval: "month" });
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(sent).toEqual([]);
    hide();
    await vi.advanceTimersByTimeAsync(0);
    expect(types(0)).toEqual(["view", ...Array<string>(10).fill("event"), "leave"]);
    expect(BeaconSchema.safeParse(sent[0]!.body).success).toBe(true);

    track("pro_sheet_opened", { reason: "apply_link" });
    win.dispatchEvent(new Event("pagehide"));
    expect(sent).toHaveLength(1);
    trackPageView("/login", "/login");
    hide();
    await vi.advanceTimersByTimeAsync(0);
    expect(types(1)).toEqual(["event", "view", "leave"]);
    expect(sent).toHaveLength(2);
  });

  it("is no call more for a wall met or a period picked, and each says which", async () => {
    trackPageView("/", "/");
    limitReached("pages_signed_out");
    limitReached("pages_signed_out");
    limitReached("fix");
    track("pro_period_picked", { interval: "3month", reason: "pages" });
    track("upgrade_clicked", { signed_in: false, interval: "3month" });
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(sent).toEqual([]);
    hide();
    await vi.advanceTimersByTimeAsync(0);
    const { items } = BeaconSchema.parse(sent[0]!.body);
    const events = items.flatMap((item) =>
      item.type === "event" ? [[item.event, item.props]] : [],
    );
    expect(events).toEqual([
      ["free_limit_reached", { limit: "pages_signed_out" }],
      ["free_limit_reached", { limit: "fix" }],
      ["pro_period_picked", { interval: "3month", reason: "pages" }],
      ["upgrade_clicked", { signed_in: false, interval: "3month" }],
    ]);
  });

  it("keeps a page read for longer than a visit's pause in the visit it began in", async () => {
    trackPageView("/pricing", "/pricing");
    track("upgrade_clicked", {} as never);
    await vi.advanceTimersByTimeAsync(2_000);
    trackPageView("/map", "/map");
    await vi.advanceTimersByTimeAsync(45 * MINUTE);
    flushBeacon();
    expect(sent[1]!.body.session).toBe(sent[0]!.body.session);
  });
});

describe("the time the server gives each item", () => {
  const stamps = async (...ages: (number | undefined)[]) => {
    const items = ages.map((age): BeaconItem => ({
      type: "leave",
      route: "/",
      seconds: 1,
      ...(age === undefined ? {} : { age }),
    }));
    let batch: { timestamp: string }[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: { body: string }) => {
      ({ batch } = JSON.parse(init.body) as { batch: typeof batch });
      return new Response();
    });
    const context = { distinctId: "x", anonymous: true, origin: "https://otto.test" };
    captureBatch(BeaconSchema.parse({ items }).items.map((item) => beaconEvent(item, context)));
    await vi.advanceTimersByTimeAsync(0);
    return batch.map(({ timestamp }) => START - Date.parse(timestamp));
  };

  it("is when it happened, never later than now or over 6 hours ago, and now for an old script", async () => {
    expect(await stamps(5 * MINUTE, -MINUTE, 1e15, undefined)).toEqual([
      5 * MINUTE,
      0,
      360 * MINUTE,
      0,
    ]);
  });
});
