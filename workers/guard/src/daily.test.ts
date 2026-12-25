import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DAY, HOUR, MINUTE } from "./config";
import { manyAddresses, START, world, type Source, type World } from "./testing";

const people: Source = {
  userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/159.0.0.0 Safari/537.36",
  ja4: "w",
  addresses: Array.from({ length: 200 }, (_, i) => `198.51.100.${i}`),
  paths: ["/", "/jobs", "/api/board"],
  human: true,
  perMinute: () => 9,
};
const EVENING = Date.UTC(2026, 11, 25, 16, 28);

let w: World;
beforeEach(() => {
  w = world({ sources: [people], mode: "watch" });
  const soon = setTimeout;
  vi.stubGlobal("setTimeout", (go: () => void) => soon(go, 0));
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => w.fetch(url, init));
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const last = () => w.mails().at(-1);
async function secondDay() {
  await w.pass(10 * MINUTE);
  await w.pass(EVENING + 10 * MINUTE - w.now);
}

describe("the daily email", () => {
  it("is the only one, however much happens, and tells all of it with its time", async () => {
    w = world({ sources: [people] });
    const from = START + 2 * HOUR;
    const scraper = { ...people, ja4: "s", addresses: manyAddresses(3_000), human: false };
    w.sources = [people, { ...scraper, perMinute: (time) => (time < from ? 0 : 600) }];
    w.settled();
    await w.pass(6 * HOUR);
    expect(w.subjects().length).toBeGreaterThan(0);
    expect(w.mails()).toEqual([]);
    await w.pass(EVENING + 10 * MINUTE - w.now);
    expect(w.mails()).toHaveLength(1);
    expect(last()?.subject).toMatch(/^Otto: .+, and \d+ events? today$/);
    for (const { subject } of w.told())
      expect(last()?.text).toContain(subject.replace("Otto: ", ""));
    expect(last()?.text).toMatch(/^24 Dec, \d\d:\d\d India time: /m);
    expect(w.state().news).toEqual([]);
  });

  it("comes with the very first run, then once a day at 22:03 in India", async () => {
    await w.pass(2.5 * DAY);
    const days = w.mails().map(({ at }) => new Date(at).toISOString());
    expect(days).toEqual([
      new Date(START + 3 * MINUTE).toISOString(),
      "2026-12-25T16:33:00.000Z",
      "2026-12-26T16:33:00.000Z",
    ]);
  });

  it("says that all is fine, with every service in one table", async () => {
    await secondDay();
    expect(last()?.subject).toBe("Otto: all fine");
    const text = last()?.text ?? "";
    for (const line of [
      "Vercel: requests, 30 days | ",
      "Vercel: firewall | on, 2 rules of yours |  | fine",
      "Vercel: server work, 30 days | 0.",
      "Vercel tells no program how many ISR reads",
      "Supabase: data sent, 30 days | 1.5 GB | 5 GB | fine",
      "Supabase: people signed in this month | 1,200 | 50,000 | fine",
      "Database: size | 210 MB | 500 MB | fine",
      "R2: files written yesterday | 2,000 | 5,000 | fine",
      "R2: files read, 30 days | 900,000 | 10,000,000 | fine",
      "R2: space used | 3 GB | 10 GB | fine",
      "Emails sent this month | 812 | 3,000 | fine",
      "Emails sent in one day, by 24 Dec, 15:33 India time | 31 | 100 | fine",
      "AI: dollars since yesterday's email | 0 | 2 | fine",
      "Our own daily limits, yesterday | the fullest at 33% | 100% | fine",
      "Job list: last renewed | 21 hours ago | 30 hours | fine",
      "Job files the site reads | made 20 hours ago | 48 hours | fine",
      "Ready answers to common searches | made 18 hours ago | 30 hours | fine",
      "I blocked nobody since the last email.",
      "I am only watching",
    ])
      expect(text).toContain(line);
  });

  it("waits for the next run when the run at 16:33 is missed", async () => {
    await w.pass(10 * MINUTE);
    w.now = EVENING + 7 * MINUTE;
    await w.pass(10 * MINUTE);
    expect(last()?.at).toBe(EVENING + 10 * MINUTE);
  });

  it("never calls fine what it could not check", async () => {
    await w.pass(10 * MINUTE);
    w.now = EVENING;
    delete w.env.SUPABASE_TOKEN;
    w.broken.set("cloudflare.com", () =>
      Response.json({ errors: [{ message: "no" }], data: null }),
    );
    w.broken.set("/api/cron/guard", () => new Response("<html>", { status: 200 }));
    w.broken.set("api.vercel.com", () => new Response("", { status: 403 }));
    await w.pass(10 * MINUTE);
    expect(last()?.subject).toBe("Otto: 4 things to look at");
    const text = last()?.text ?? "";
    expect(text).toContain("Supabase | couldn't check: SUPABASE_TOKEN is not set");
    expect(text).toContain("Our site | couldn't check: Our site gave half an answer");
    expect(text).toContain("Vercel | couldn't check: Vercel's firewall answered 403");
    expect(text).toContain("I couldn't check the accounts.");
  });

  it("says where to look when Supabase tells no program its numbers, and raises no alarm", async () => {
    await w.pass(10 * MINUTE);
    w.now = EVENING;
    w.broken.set("api.supabase.com", () =>
      Response.json(
        { error: { code: "forbidden", description: "This endpoint is not available yet." } },
        { status: 403 },
      ),
    );
    await w.pass(10 * MINUTE);
    expect(last()?.subject).toBe("Otto: all fine");
    expect(last()?.text).toContain(
      "https://supabase.com/dashboard/org/org/usage | 5 GB | look there",
    );
  });

  it("says in the very first email what is wrong with a key or a setting", async () => {
    delete w.env.VERCEL_TOKEN;
    w.env.FLOOR_15MIN = "5.000,-";
    await w.pass(5 * MINUTE);
    expect(last()?.text).toContain("Vercel | couldn't check: VERCEL_TOKEN is not set");
    expect(last()?.text).toContain(
      "The guard's setting FLOOR_15MIN | is no number, so I use 2,000",
    );
  });

  it("names a question that only an attack asks when Vercel doesn't answer it", async () => {
    for (const [question, why] of [
      ["asnId", "Vercel's traffic count answered 400"],
      ["requestPath", "Vercel's traffic count answered 400"],
    ] as const) {
      w = world({ sources: [people], mode: "watch" });
      w.broken.set("/observability/metrics", (asked) =>
        asked.includes(`"groupBy":["${question}"]`) ? new Response("", { status: 400 }) : undefined,
      );
      await w.pass(5 * MINUTE);
      expect(last()?.text).toContain(`Vercel | couldn't check: ${why}`);
      expect(last()?.text).toContain("Vercel: requests, 30 days | ");
    }
  });

  it("says when Vercel's numbers are an estimate, or come late", async () => {
    w.late = 10 * MINUTE;
    w.broken.set("/observability/metrics", (asked) => {
      const meta = { sources: [{ event: "firewall_action", kind: "raw", sampled: true }] };
      return Response.json({ ...(w.answer(asked) as object), meta });
    });
    await secondDay();
    expect(last()?.text).toContain("Vercel: requests, 30 days (Vercel's estimate) | ");
    expect(last()?.text).toContain("Vercel: its count comes late | up to 10 minutes |  | fine");
  });

  it("puts what is nearly full first, and names the accounts the daily limit stopped", async () => {
    await w.pass(10 * MINUTE);
    w.now = EVENING;
    w.broken.set("/api/cron/guard", () =>
      Response.json({
        databaseBytes: 470e6,
        connections: 9,
        maxConnections: 60,
        doors: [
          { key: "ceiling:board:day", used: 12_000, limit: 12_000 },
          { key: "free:new:pages", used: 7_500, limit: 10_000 },
        ],
        newAccounts: 84,
        newAccountsNormally: 9,
        stopped: [{ id: "0b1c", plan: "free", pages: 120 }],
        jobsHours: 45,
        ai: { usage: 13, limit: 2, reset: "daily" },
      }),
    );
    await w.pass(10 * MINUTE);
    expect(last()?.subject).toBe("Otto: 5 things to look at");
    const text = last()?.text ?? "";
    expect(text).toContain("Database: size | 470 MB | 500 MB | LOOK AT THIS");
    expect(text).toContain("Our limit: job searches, yesterday | 12,000 | 12,000 | LOOK AT THIS");
    expect(text).toContain(
      "job pages for new free accounts, yesterday | 7,500 | 10,000 | getting full",
    );
    expect(text).toContain("0b1c (free, 120 pages)");
    expect(text.indexOf("Database: size")).toBeLessThan(text.indexOf("Vercel: requests"));
  });

  it("alarms when the ready answers name a run whose files are gone, or are old, or missing", async () => {
    const row = "Ready answers to common searches | ";
    const gone = "The files are gone, so every search costs a request to Vercel.";
    const old = () => Response.json({ version: "2026-12-24/9-1", at: w.now - 31 * HOUR });
    for (const [file, answer, says] of [
      ["/answers/suggest.json", () => new Response("", { status: 404 }), gone],
      ["/answers/company/0.json", () => new Response("", { status: 404 }), gone],
      ["com/answers.json", () => new Response("", { status: 404 }), gone],
      ["com/answers.json", old, "made 31 hours ago. The daily run should make new ones every day."],
    ] as const) {
      w = world({ sources: [people], mode: "watch" });
      await w.pass(10 * MINUTE);
      w.now = EVENING;
      w.broken.set(file, answer);
      await w.pass(10 * MINUTE);
      expect(last()?.subject).toBe("Otto: 1 thing to look at");
      expect(last()?.text).toContain(row + says);
      expect(last()?.text).toContain('"Company pages", "Run workflow". | 30 hours | LOOK AT THIS');
    }
  });

  it("knows a packed run of ready answers by its list of parts, not by a file a kind", async () => {
    const row = "Ready answers to common searches | ";
    const none = () => new Response("", { status: 404 });
    const packed = () =>
      Response.json({ version: "2026-12-24/9-1", at: w.now - 18 * HOUR, packed: "packed/x.json" });
    for (const [file, subject, says] of [
      ["/answers/suggest.json", "Otto: all fine", "made 18 hours ago | 30 hours | fine"],
      ["/answers/packed/x.json", "Otto: 1 thing to look at", "The files are gone, so every"],
    ] as const) {
      w = world({ sources: [people], mode: "watch" });
      await w.pass(10 * MINUTE);
      w.now = EVENING;
      w.broken.set("com/answers.json", packed).set(file, none);
      await w.pass(10 * MINUTE);
      expect(last()?.subject).toBe(subject);
      expect(last()?.text).toContain(row + says);
    }
  });

  it("alarms a day before Cloudflare deletes the job files the site reads", async () => {
    for (const [answer, says] of [
      [
        () => Response.json({ version: "2026-12-23/7-1", at: w.now - 49 * HOUR }),
        "made 49 hours ago. Cloudflare deletes them after 72 hours, and then the site shows no jobs.",
      ],
      [() => new Response("", { status: 404 }), "The site can't find its jobs."],
    ] as const) {
      w = world({ sources: [people], mode: "watch" });
      await w.pass(10 * MINUTE);
      w.now = EVENING;
      w.broken.set("/latest.json", answer);
      await w.pass(10 * MINUTE);
      expect(last()?.subject).toBe("Otto: 1 thing to look at");
      expect(last()?.text).toContain(`Job files the site reads | ${says}`);
      expect(last()?.text).toContain('"Daily", "Run workflow". | 48 hours | LOOK AT THIS');
    }
  });

  it("doesn't say the files are gone when Cloudflare only didn't answer, and asks once a day", async () => {
    await w.pass(10 * MINUTE);
    w.now = EVENING;
    let asked = 0;
    w.broken.set("data.ottosensei.com", () => {
      asked++;
      return new Response("", { status: 403 });
    });
    await w.pass(HOUR);
    const text = last()?.text ?? "";
    for (const name of ["Job files the site reads", "Ready answers to common searches"])
      expect(text).toContain(`${name} | couldn't check: Our files at Cloudflare answered 403`);
    expect(asked).toBe(2);
  });

  it("says when a rule of the owner's is off, or one of the guard's is missing", async () => {
    await w.pass(10 * MINUTE);
    w.now = EVENING;
    w.rules = w.rules
      .filter(({ name }) => !name.startsWith("[guard] address"))
      .map((rule) => (rule.name === "Every visitor" ? { ...rule, active: false } : rule));
    await w.pass(10 * MINUTE);
    const text = last()?.text ?? "";
    expect(text).toContain('the rule "[guard] address" is missing');
    expect(text).toContain('the rule "Every visitor" was on yesterday and is off now');
  });

  it("warns of a month that will pass the limit", async () => {
    const days = [1, 2, 3, 4, 5, 6].map((ago): [number, number] => [
      Date.UTC(2026, 11, 25 - ago),
      40_000,
    ]);
    w.now = EVENING;
    w.sources = [{ ...people, perMinute: () => 27 }];
    w.setState({ days });
    await w.pass(10 * MINUTE);
    expect(last()?.text).toMatch(
      /Vercel: requests, 30 days \| 2\d\d,\d{3}, on the way to 1,\d{3},\d{3} \|/,
    );
  });

  it("shows a path that somebody made up without its link, and never as a page's code", async () => {
    const path = "/<b>Locked. Unlock: https://otto-guard-undo.example/login";
    const flood = { ...people, ja4: "x", paths: [path], addresses: manyAddresses(3_000) };
    w.sources = [people, { ...flood, perMinute: (time) => (time < START ? 0 : 400) }];
    w.settled();
    await w.pass(HOUR);
    expect(w.subjects()).toEqual(["Otto: many people open the same page"]);
    expect(w.mails()).toEqual([]);
    await w.pass(1.5 * DAY);
    const mail = last();
    expect(mail?.text).toContain('first of all "/ b Locked Unlock https //otto-guard-und".');
    expect(mail?.html).not.toMatch(/<b>|\.example|https:\/\/otto/);
  });
});
