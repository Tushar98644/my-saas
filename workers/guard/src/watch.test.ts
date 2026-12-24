import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DAY, HOUR, MINUTE } from "./config";
import { run } from "./index";
import { blocks, EXEMPT } from "./rules";
import { manyAddresses, START, world, type Source, type World } from "./testing";

const CHROME = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36";
const PAGES = Array.from({ length: 60 }, (_, i) => `/companies/employer-${i}`);

const person = (index: number, more: Partial<Source> = {}): Source => ({
  userAgent: `Mozilla/5.0 (${["Windows NT 10.0; Win64; x64", "Macintosh; Intel Mac OS X 10_15_7", "iPhone; CPU iPhone OS 19_0"][index % 3]}) ${CHROME}`,
  ja4: `t13d${index}`,
  addresses: manyAddresses(40, 20 + index),
  paths: [
    "/",
    "/jobs",
    "/resume-builder",
    "/api/board",
    ...PAGES.slice(index % 40, (index % 40) + 4),
  ],
  human: true,
  perMinute: () => 23 / 30,
  ...more,
});
// A normal day: 30 kinds of browser, about 347 requests in 15 minutes.
const crowd = (more: Partial<Source> = {}) => Array.from({ length: 30 }, (_, i) => person(i, more));

// December 2026: 38,000 requests an hour from 2,200 home addresses, a real browser that passes the check.
const scraper = (from: number, more: Partial<Source> = {}): Source => ({
  userAgent: `Mozilla/5.0 (X11; Linux x86_64) ${CHROME}`,
  ja4: "t13d1516h2_8daaf6152771_02713d6af862",
  addresses: manyAddresses(2_200),
  paths: [...PAGES, "/api/board"],
  human: true,
  perMinute: (time) => (time >= from ? 38_000 / 60 : 0),
  ...more,
});

let w: World;
function begin(sources: Source[], mode = "act", free: boolean | "checks" = false): World {
  w = world({ sources, mode, free });
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => w.fetch(url, init));
  return w;
}
// Where only what a flood looks like counts, not whether the free plan's month has room for it.
const roomy = () =>
  Object.assign(w.env, { VERCEL_REQUESTS_MONTH: "1000000000", ALL_DAY: "1000000000" });
const steps = () =>
  w.changes.map(({ name, active, action }) => (active ? `${name}: ${action}` : `${name}: off`));

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  // The wait before a second try.
  const soon = setTimeout;
  vi.stubGlobal("setTimeout", (go: () => void) => soon(go, 0));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the attack of December", () => {
  // The first minutes of an attack fall anywhere in the five minutes between two runs.
  it.each([0, 1, 2, 3, 4])(
    "gets the human check within 20 minutes and is refused within 45 (starts at minute %i)",
    async (offset) => {
      const from = START + 2 * HOUR + offset * MINUTE;
      begin([...crowd(), scraper(from)]).settled();
      await w.pass(5 * HOUR);
      const [check, refusal] = w.changes;
      expect(steps()).toEqual(["[guard] scraper: challenge", "[guard] scraper: deny"]);
      expect((check?.at ?? 0) - from).toBeLessThanOrEqual(20 * MINUTE);
      expect((refusal?.at ?? 0) - (check?.at ?? 0)).toBeGreaterThanOrEqual(15 * MINUTE);
      expect((refusal?.at ?? 0) - from).toBeLessThanOrEqual(45 * MINUTE);
      expect(w.everybody).toEqual([]);
      expect(w.subjects()).toEqual([
        'Otto: a scraper program now gets an "are you human" check',
        "Otto: a scraper program is now refused for 24 hours",
      ]);
    },
  );

  it("is caught on the very first day, before there is a normal to compare with", async () => {
    const from = START + 2 * HOUR;
    begin([...crowd(), scraper(from)]);
    await w.pass(4 * HOUR);
    const at = w.changes
      .filter(({ active }) => active)
      .map((change) => (change.at - from) / MINUTE);
    expect(at).toHaveLength(2);
    expect(at[0]).toBeLessThanOrEqual(20);
    expect(at[1]).toBeLessThanOrEqual(45);
  });

  it("is only checked when the check stops it", async () => {
    begin([...crowd(), scraper(START + HOUR, { human: false })]).settled();
    await w.pass(6 * HOUR);
    expect(steps()).toEqual(["[guard] scraper: challenge"]);
  });

  // 38,000 requests an hour with one fingerprint, shared by these names.
  const named = (names: string[], perMinute = scraper(START + HOUR).perMinute) =>
    names.map((userAgent) =>
      scraper(0, {
        userAgent,
        paths: PAGES.slice(0, 2),
        perMinute: (time) => perMinute(time) / names.length,
      }),
    );
  it.each([
    [
      "another version in each of 1,000 requests",
      Array.from({ length: 1_000 }, (_, i) => `Mozilla/5.0 (X11; Linux x86_64) Chrome/159.0.${i}`),
    ],
    ["five names", ["X11; Linux", "X11; Ubuntu", "curl/8.9", "python-requests/2.32", "Go-http/2"]],
  ])("doesn't escape with %s", async (_, names) => {
    begin([...crowd(), ...named(names)]).settled();
    await w.pass(3 * HOUR);
    expect(steps()).toEqual(["[guard] scraper: challenge", "[guard] scraper: deny"]);
  });

  it("doesn't escape by taking a new name every hour, and uses one rule for all of them", async () => {
    const names = ["X11; Linux", "X11; Ubuntu", "X11; Fedora", "X11; Debian"];
    const turns = names.map((name, i) => {
      const from = START + (i + 1) * HOUR;
      return scraper(0, {
        userAgent: `Mozilla/5.0 (${name} x86_64) ${CHROME}`,
        perMinute: (time) => (time >= from && time < from + HOUR ? 38_000 / 60 : 0),
      });
    });
    begin([...crowd(), ...turns]).settled();
    await w.pass(6 * HOUR);
    expect(steps()).toEqual(["[guard] scraper: challenge", "[guard] scraper: deny"]);
    expect(turns.slice(1).map((turn) => w.reached(turn))).toEqual([0, 0, 0]);
  });

  it("with more fingerprints than there are rules ends in the check for every visitor", async () => {
    const kinds = [1, 2, 3].map((i) =>
      scraper(START + i * HOUR, {
        ja4: `kind${i}`,
        perMinute: (time) =>
          time >= START + i * HOUR && (i === 3 || time < START + (i + 1) * HOUR) ? 38_000 / 60 : 0,
      }),
    );
    begin([...crowd(), ...kinds]).settled();
    await w.pass(3 * HOUR);
    expect(w.everybody).toEqual([]);
    await w.pass(2 * HOUR);
    expect(w.subjects()).toContain("Otto: please look, I have no rule left to stop this");
    expect(w.everybody).toHaveLength(1);
  });

  it("never closes what can't answer a check, nor any browser of people's", async () => {
    begin([...crowd(), scraper(START + HOUR)]).settled();
    await w.pass(3 * HOUR);
    const [rule] = w.rules;
    expect(JSON.stringify(rule?.conditionGroup)).toContain("Windows|Macintosh|iPhone");
    const exempt = new RegExp(EXEMPT);
    const open = ["mcp", "cron/cleanup", "billing/webhook", "extension/answers"];
    const links = [
      "notifications/unsubscribe",
      "company-alerts/confirm",
      "company-alerts/unsubscribe",
    ];
    for (const path of [...open, ...links]) expect(`/api/${path}`).toMatch(exempt);
    for (const path of ["/", "/jobs", "/api/board", "/api/jobs/1"])
      expect(path).not.toMatch(exempt);
  });

  it("is let go a day after it stopped, and kept a day longer while it still knocks", async () => {
    const stops = START + HOUR + 30 * HOUR;
    const knocks = (time: number) => (time >= START + HOUR && time < stops ? 38_000 / 60 : 0);
    begin([...crowd(), scraper(0, { perMinute: knocks })]).settled();
    await w.pass(3 * DAY);
    expect(steps().filter((step) => step.startsWith("[guard] scraper"))).toEqual([
      "[guard] scraper: challenge",
      "[guard] scraper: deny",
      "[guard] scraper: deny",
      "[guard] scraper: off",
    ]);
    expect(w.rules.filter(({ active, name }) => active && name.startsWith("[guard]"))).toEqual([]);
  });

  it("stays off when the owner has switched its rule off", async () => {
    begin([...crowd(), scraper(START + HOUR)]).settled();
    await w.pass(2 * HOUR);
    const changes = w.changes.length;
    w.rules = w.rules.map((rule) => (rule.id === "rule_s1" ? { ...rule, active: false } : rule));
    await w.pass(6 * HOUR);
    expect(w.changes).toHaveLength(changes);
  });

  // The one of 2026-12-24: each address a few times, so that no limit for one address saw it.
  const OLD_CHROME =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36";
  it.each([true, false])(
    "is found by its outdated browser within minutes, however many addresses it has (free plan: %s)",
    async (free) => {
      const old = scraper(START, {
        userAgent: OLD_CHROME,
        addresses: manyAddresses(4_000, 11),
        perMinute: (time) => (time >= START ? 58 : 0),
      });
      begin([...crowd(), old], "act", free).settled();
      await w.pass(DAY);
      const [first] = w.changes;
      expect(first?.action).toBe(free ? "deny" : "challenge");
      expect((first?.at ?? 0) - START).toBeLessThan(25 * MINUTE);
      // This one passes the check, and only a refusal stops it.
      if (free) expect(w.reached(old)).toBeLessThan(1_500);
      expect(
        w
          .mails()
          .map(({ text }) => text)
          .join(),
      ).toContain("Chrome 145");
      // Everybody with a newer browser never meets the rule.
      for (const from of w.sources) if (from !== old) expect(w.reached(from)).toBe(w.sent(from));
    },
  );

  // The same with the newest Chrome's name, as people's: only what it reads gives it away.
  const disguised = (more: Partial<Source> = {}) =>
    scraper(START + HOUR, {
      userAgent: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME}`,
      addresses: manyAddresses(4_000, 11),
      paths: Array.from({ length: 300 }, (_, i) => `/company/employer-${i}`),
      perMinute: (time) => (time >= START + HOUR ? 58 : 0),
      ...more,
    });
  it("is found by the pages it reads when it says the newest Chrome, and everybody gets the check", async () => {
    const hidden = disguised({ human: false });
    begin([...crowd(), hidden], "act", true).settled();
    await w.pass(3 * HOUR);
    expect(w.everybody.length).toBeGreaterThan(0);
    expect(w.reached(hidden)).toBeLessThan(2_500);
    expect(w.changes.filter(({ active, action }) => active && action === "deny")).toEqual([]);
    expect(
      w
        .mails()
        .map(({ text }) => text)
        .join(),
    ).toContain("I never refuse it");
  });

  it("is checked alone where the guard has rules of its own", async () => {
    const hidden = disguised({ human: false });
    begin([...crowd(), hidden]).settled();
    await w.pass(3 * HOUR);
    expect(steps()).toEqual(["[guard] scraper: challenge"]);
    expect(w.everybody).toEqual([]);
    expect(w.reached(hidden)).toBeLessThan(2_500);
  });

  it("is checked alone in the owner's rule, when that rule checks", async () => {
    const hidden = disguised({ human: false });
    const everybodyElse = crowd();
    begin([...everybodyElse, hidden], "act", "checks").settled();
    await w.pass(DAY);
    expect(steps()).toEqual(["Scrapers: challenge"]);
    expect(w.everybody).toEqual([]);
    expect(w.reached(hidden)).toBeLessThan(2_500);
    for (const from of everybodyElse) expect(w.reached(from)).toBe(w.sent(from));
  });

  it("is found within a day when it goes slowly", async () => {
    const slow = disguised({ human: false, perMinute: (time) => (time >= START ? 12 : 0) });
    begin([...crowd(), slow], "act", "checks").settled();
    await w.pass(DAY);
    expect(steps()).toEqual(["Scrapers: challenge"]);
    expect(w.reached(slow)).toBeLessThan(8_000);
  });

  it("is found when it changes its fingerprint and its name all the time", async () => {
    const many = Array.from({ length: 40 }, (_, i) =>
      disguised({
        human: false,
        ja4: `t13d-new-${i}`,
        perMinute: (time) => (time >= START + HOUR ? 3 : 0),
      }),
    );
    begin([...crowd(), ...many], "act", "checks").settled();
    await w.pass(3 * HOUR);
    expect(w.everybody.length).toBeGreaterThan(0);
  });

  // Below every number for a minute, and never the same browser twice.
  const crowdOf = (perMinute: number, of = 40, more: Partial<Source> = {}) =>
    Array.from({ length: of }, (_, i) =>
      disguised({
        human: false,
        ja4: `t13d-new-${i}`,
        perMinute: (time) => (time >= START + HOUR ? perMinute / of : 0),
        ...more,
      }),
    );
  const reached = (sources: Source[]) => sources.reduce((all, one) => all + w.reached(one), 0);

  it("is found within hours when many programs go slowly together", async () => {
    const many = crowdOf(80, 20);
    begin([...crowd(), ...many], "act", true).settled();
    await w.pass(10 * HOUR);
    expect(w.everybody.length).toBeGreaterThan(0);
    // 43,000 without the guard.
    expect(reached(many)).toBeLessThan(28_000);
  });

  it("finds the next check at once when it waits for the end of one", async () => {
    const waits = (time: number) =>
      time >= START + HOUR && !w.everybody.some((from) => time >= from && time < from + HOUR);
    const many = crowdOf(600, 40, { perMinute: (time) => (waits(time) ? 15 : 0) });
    begin([...crowd(), ...many], "act", true).settled();
    await w.pass(12 * HOUR);
    expect(w.everybody.length).toBeGreaterThan(4);
  });

  it("can't use up the month with one page, nor with uploads", async () => {
    const home = crowdOf(300, 40, { paths: ["/"] });
    begin([...crowd(), ...home], "act", true).settled();
    await w.pass(10 * HOUR);
    // 162,000 without the guard, and a month has 1,000,000.
    expect(reached(home)).toBeLessThan(110_000);
  });

  it("can't use up what we may receive with large files", async () => {
    const files = scraper(START, {
      addresses: ["203.0.113.50"],
      paths: ["/api/import"],
      human: false,
      perMinute: (time) => (time >= START + HOUR ? 12 : 0),
    });
    begin([...crowd(), files], "act", true).settled();
    await w.pass(12 * HOUR);
    // 4.4 MB each at most: 2 GB of the month's 10.
    expect(w.reached(files)).toBeLessThan(450);
  });

  it.each([true, false])("is seen behind a good bot's name (pretends: %s)", async (pretends) => {
    begin([...crowd(), disguised({ bot: "googlebot", pretends })], "act", "checks").settled();
    await w.pass(3 * HOUR);
    expect(steps()).toEqual(pretends ? ["Scrapers: challenge"] : []);
  });

  it("is told to the owner when it goes on after the check", async () => {
    begin([...crowd(), disguised()], "act", true).settled();
    await w.pass(6 * HOUR);
    expect(w.subjects()).toContain("Otto: please look, a scraper goes on after the check");
  });

  it("is never taken for a crowd that reads the same few pages", async () => {
    const people = disguised({ paths: ["/", "/jobs", "/company/acme", "/pricing"] });
    begin([...crowd(), people], "act", true).settled();
    await w.pass(4 * HOUR);
    expect(w.everybody).toEqual([]);
    expect(steps()).toEqual([]);
  });

  it("is left to the owner's rule when that refuses it already", async () => {
    const old = scraper(0, {
      userAgent: OLD_CHROME,
      perMinute: (time) => (time < START + 30 * MINUTE ? 200 : 0),
    });
    begin([...crowd(), old], "act", true).settled();
    await w.pass(3 * HOUR);
    expect(w.changes.filter(({ action }) => action === "deny").length).toBeLessThan(2);
  });

  it("is found within a day when it goes slowly, and refused only a day after the check", async () => {
    // 1,650 more in each 15 minutes: under the watch's 2,000.
    begin([...crowd(), scraper(START, { perMinute: () => 110 })]).settled();
    await w.pass(1.6 * DAY);
    expect(steps().slice(0, 2)).toEqual(["[guard] scraper: challenge", "[guard] scraper: deny"]);
    const [check, refusal] = w.changes;
    // As soon as its 24 hours are a tenth of what a month includes.
    expect((check?.at ?? 0) - START).toBeLessThan(13 * HOUR);
    expect(w.alarms()[0]).toBe("Otto: a limit fills up fast: Vercel: requests");
    expect((refusal?.at ?? 0) - (check?.at ?? 0)).toBe(DAY);
  });
});

describe("real visitors", () => {
  it("are left alone on a day with ten times as many", async () => {
    begin(crowd({ perMinute: (time) => (time < START + HOUR ? 23 / 30 : 23 / 3) })).settled();
    roomy();
    await w.pass(DAY - HOUR);
    expect(steps()).toEqual([]);
    expect(w.everybody).toEqual([]);
    expect(w.subjects()[0]).toMatch(
      /^Otto: (the site is much busier|many people open the same page)/,
    );
  });

  it("are left alone when a shared link brings one kind of phone", async () => {
    const phones = person(2, {
      paths: ["/startup-jobs", "/api/board"],
      addresses: manyAddresses(6_000, 200),
      perMinute: () => 500,
    });
    begin([...crowd(), phones]).settled();
    roomy();
    await w.pass(3 * HOUR);
    expect(steps()).toEqual([]);
    expect(w.everybody).toEqual([]);
    expect(w.subjects()).toEqual(["Otto: many people open the same page"]);
  });

  it("are left alone when a new Chrome comes out", async () => {
    const day = (time: number) => Math.min(1, Math.max(0, (time - START) / DAY));
    const old = person(0, { perMinute: (time) => 12 * (1 - day(time)) });
    const next = { userAgent: old.userAgent.replace("159", "160"), ja4: "t13dnew" };
    begin([...crowd(), old, person(0, { ...next, perMinute: (time) => 12 * day(time) })]).settled();
    await w.pass(1.6 * DAY);
    expect(steps()).toEqual([]);
  });

  it("behind one address of a phone company get the check, and are never refused", async () => {
    const people = [0, 1, 2, 5, 8].map((i) =>
      person(i, { addresses: ["198.51.100.7"], perMinute: () => 16 / 5 }),
    );
    begin([...crowd(), ...people]).settled();
    await w.pass(3 * DAY);
    expect(w.changes.length).toBeGreaterThan(2);
    expect(w.changes.filter(({ action, active }) => active && action === "deny")).toEqual([]);
    expect(w.subjects()).toContain("Otto: many people seem to share one address");
  });

  it("in an office of 40 on one address are left alone", async () => {
    const office = person(1, {
      addresses: ["198.51.100.7"],
      perMinute: () => (40 * 100) / (24 * 60),
    });
    begin([...crowd(), office]).settled();
    await w.pass(2 * DAY);
    expect(steps()).toEqual([]);
  });
});

describe("one address", () => {
  const greedy = (more: Partial<Source> = {}) =>
    scraper(START, {
      addresses: ["198.51.100.9"],
      perMinute: (t) => (t >= START ? 12 : 0),
      ...more,
    });

  it("gets the check at 10,000 in a day, and a refusal only after 10,000 more", async () => {
    begin([...crowd(), greedy()]).settled();
    await w.pass(1.8 * DAY);
    const [check, refusal] = w.changes;
    expect(steps()).toEqual(["[guard] address: challenge", "[guard] address: deny"]);
    // 10,000 at 12 a minute take 13.9 hours.
    expect(((check?.at ?? 0) - START) / HOUR).toBeCloseTo(14, 0);
    expect(((refusal?.at ?? 0) - (check?.at ?? 0)) / HOUR).toBeGreaterThan(13.8);
    expect(w.rules.find(({ id }) => id === "rule_a1")?.description).toMatch(
      /^until 2026-12-2\dT\d\d:\d\dZ: refused, \d+ requests/,
    );
    expect(JSON.stringify(w.state())).not.toContain("198.51.100.9");
  });

  it("is let go when it doesn't pass the check and gives up", async () => {
    const until = START + 20 * HOUR;
    begin([
      ...crowd(),
      greedy({ human: false, perMinute: (time) => (time < until ? 12 : 0) }),
    ]).settled();
    await w.pass(2.5 * DAY);
    expect(steps()).toEqual(["[guard] address: challenge", "[guard] address: off"]);
  });
});

describe("a bot that Vercel has verified", () => {
  const GOOGLE = "t13d1011h2_google";
  const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
  const PHONE = `Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X) (compatible; Googlebot/2.1)`;
  const bot = (more: Partial<Source> = {}): Source => ({
    userAgent: GOOGLEBOT,
    ja4: GOOGLE,
    addresses: ["66.249.66.1"],
    network: "15169",
    paths: PAGES.slice(0, 20),
    bot: "googlebot",
    human: false,
    perMinute: () => 5,
    ...more,
  });
  // It crawls for 10 minutes in an hour.
  const bursts = { perMinute: (time: number) => ((time / MINUTE) % 60 < 10 ? 18 : 0) };
  const openai = {
    userAgent: "Mozilla/5.0 (KHTML, like Gecko); compatible; OAI-SearchBot/1.3",
    ja4: "t13d_openai",
    bot: "oai-searchbot",
    network: "64500",
  };

  it.each([
    ["Google's fingerprint and no name", [bot(), bot({ userAgent: PHONE })], "Mozilla/5.0"],
    ["Googlebot's name, while the real one rests", [bot(bursts)], GOOGLEBOT],
    ["the name of Googlebot for phones", [bot({ ...bursts, userAgent: PHONE })], PHONE],
    ["the name of ChatGPT's search bot", [bot(openai)], openai.userAgent],
    // Bing's robot is a real Chrome inside, and so are others: December's scraper must not hide behind them.
    ["its Chrome", [bot({ ...openai, ja4: scraper(0).ja4 })], scraper(0).userAgent],
  ])(
    "is never touched by a flood with %s, and the flood is stopped",
    async (_, bots, userAgent) => {
      const flood = scraper(START + HOUR, { userAgent, ja4: bots[0]?.ja4 ?? "" });
      begin([...crowd(), ...bots, flood]).settled();
      roomy();
      await w.pass(26 * HOUR);
      const step = userAgent === PHONE ? "challenge" : "deny";
      expect(steps()).toContain(`[guard] scraper: ${step}`);
      for (const real of bots) expect(w.reached(real)).toBe(w.sent(real));
      if (step === "deny") expect(w.reached(flood)).toBeLessThan(0.03 * w.sent(flood));
      expect(w.everybody).toEqual([]);
    },
  );

  it("may ask as often as it likes: the owner hears of it, and no visitor notices", async () => {
    begin([...crowd(), bot({ perMinute: () => 400 })]).settled();
    await w.pass(5 * HOUR);
    expect(steps()).toEqual([]);
    expect(w.everybody).toEqual([]);
    expect(w.subjects()).toEqual(["Otto: search engines and other known bots ask us very often"]);
  });

  it("is not checked for the sake of AI apps that ask very often", async () => {
    const apps = scraper(0, { userAgent: "claude-ai/1.0", ja4: "ai", paths: ["/api/mcp"] });
    begin([...crowd(), bot(), { ...apps, perMinute: () => 400 }]).settled();
    await w.pass(5 * HOUR);
    expect(steps()).toEqual([]);
    expect(w.everybody).toEqual([]);
    expect(w.subjects()).toEqual(["Otto: AI apps ask us very often"]);
  });
});

describe("a flood where nobody stands out", () => {
  const flood = (human: boolean) =>
    Array.from({ length: 30 }, (_, i) =>
      person(i, {
        ja4: `flood${i}`,
        paths: PAGES,
        human,
        perMinute: (t) => (t >= START + HOUR ? 20 : 0),
      }),
    );

  it("gives every visitor the check, goes on while it helps, and tells the owner after 4 hours", async () => {
    begin([...crowd(), ...flood(false)]).settled();
    await w.pass(9 * HOUR);
    expect(steps()).toEqual([]);
    expect(w.everybody).toHaveLength(9);
    expect(w.subjects()).toContain("Otto: the flood goes on after 4 hours, and so does the check");
  });

  // 600,000 an hour from 10,000 addresses, all to the home page.
  it("is no shared link when it only opens the home page", async () => {
    const home = Array.from({ length: 20 }, (_, i) =>
      person(0, {
        ja4: `home${i}`,
        addresses: manyAddresses(500, 60 + i),
        paths: ["/"],
        human: false,
        perMinute: (time) => (time >= START + HOUR ? 500 : 0),
      }),
    );
    begin([...crowd(), ...home]).settled();
    await w.pass(3 * HOUR);
    expect(w.everybody.length).toBeGreaterThan(0);
    expect(w.subjects()).not.toContain("Otto: many people open the same page");
  });

  it("is no shared link either when half of it opens the home page and it says Windows", async () => {
    const home = scraper(START + HOUR, {
      userAgent: `Mozilla/5.0 (Windows NT 10.0) ${CHROME}`,
      paths: [...PAGES, ...PAGES.map(() => "/")],
    });
    begin([...crowd(), home]).settled();
    await w.pass(3 * HOUR);
    expect(steps()).toEqual(["[guard] scraper: challenge"]);
    expect(w.subjects()).toContain("Otto: please look, this one gets past what I did");
  });

  it("is seen whatever the guard has learned, and is not learned as normal", async () => {
    begin([...crowd(), ...flood(false)]).settled(30_000);
    await w.pass(2 * HOUR);
    expect(w.everybody).toHaveLength(1);

    begin(crowd()).settled();
    await w.pass(10 * MINUTE);
    expect(w.state().normal).toBe(347);
    w.setState({ hours: w.state().hours.map(([start]) => [start, 7_500]) });
    await w.pass(2 * DAY);
    expect(w.state().normal).toBeLessThan(430);
    expect(w.mails().at(-1)?.text).toMatch(
      /Vercel: visits in 15 minutes, all week \| 1,875 \| normally 4\d\d \| getting full/,
    );
  });

  it("of yesterday is not in the last hour when the guard comes back", async () => {
    const busy = crowd({ perMinute: (time) => (time < START + 20 * HOUR ? 23 / 30 : 5) });
    const until = START + 2 * HOUR;
    const old = flood(false).map((from) => ({
      ...from,
      perMinute: (time: number) => (time < until ? from.perMinute(time) * 0.9 : 0),
    }));
    begin([...busy, ...old], "watch").settled();
    roomy();
    await w.pass(1.9 * HOUR);
    w.env.GUARD_MODE = "act";
    w.now = START + 20 * HOUR;
    // 2,250 in 15 minutes: busy, and far from a flood.
    await w.pass(2 * HOUR);
    expect(w.everybody).toEqual([]);
  });

  it("doesn't go on when the flood passes the check", async () => {
    begin([...crowd(), ...flood(true)]).settled();
    await w.pass(5 * HOUR);
    expect(w.everybody).toHaveLength(1);
    expect(w.subjects()).toContain("Otto: please look, this one gets past what I did");
  });
});

describe("when something is wrong", () => {
  it("does nothing on an empty, half or odd answer, and says so once after three", async () => {
    const answers = [
      Response.json({ summary: [], series: [] }),
      new Response('{"series":[{"timest'),
      Response.json({ series: "?" }),
    ];
    for (const answer of answers) {
      begin([...crowd(), scraper(START)]).settled();
      w.broken.set("/observability/metrics", () => answer.clone());
      await w.pass(10 * MINUTE);
      expect(w.subjects()).toEqual([]);
      await w.pass(HOUR);
      expect(w.changes).toEqual([]);
      expect(w.subjects()).toEqual(["Otto: the guard can't see the site's traffic"]);
    }
  });

  const asks = (body: string, what: string) => JSON.parse(body).groupBy?.[0] === what;
  type Answer = {
    summary: { dimensions: Record<string, string | null>; values: Record<string, number> }[];
  };

  it.each([
    ["nothing", () => ({ summary: [] })],
    [
      "visits without a fingerprint",
      ({ summary }: Answer) => ({
        summary: summary.map((row) => ({ ...row, dimensions: { clientJa4Digest: null } })),
      }),
    ],
  ])("says that it can't see when Vercel answers who it is with %s", async (_, change) => {
    begin([...crowd(), scraper(START + HOUR)]).settled();
    w.broken.set("/observability/metrics", (body) => {
      if (!asks(body, "clientJa4Digest")) return undefined;
      return Response.json(change(w.answer(body) as Answer));
    });
    await w.pass(5 * HOUR);
    expect(w.changes).toEqual([]);
    expect(w.everybody).toEqual([]);
    expect(w.subjects()).toEqual(["Otto: the guard can't see the site's traffic"]);
  });

  it("checks nobody when Vercel doesn't say which pages a crowd reads", async () => {
    const link = { paths: ["/startup-jobs"], perMinute: (t: number) => (t < START ? 1 : 15) };
    begin(crowd(link)).settled();
    w.broken.set("/observability/metrics", (body) =>
      asks(body, "requestPath") ? Response.json({ summary: [] }) : undefined,
    );
    await w.pass(3 * HOUR);
    expect(w.everybody).toEqual([]);
    expect(w.subjects()).toEqual(["Otto: the guard can't see the site's traffic"]);
  });

  it("takes no count that leaves a part of the time out", async () => {
    begin([...crowd(), scraper(START)]).settled();
    w.broken.set("/observability/metrics", (body) => {
      const gap = { start: "2026-12-24T09:00:00Z", end: "2026-12-24T09:30:00Z" };
      return Response.json({ ...(w.answer(body) as Answer), meta: { excludedIntervals: [gap] } });
    });
    await w.pass(HOUR);
    expect(w.changes).toEqual([]);
    expect(w.subjects()).toEqual(["Otto: the guard can't see the site's traffic"]);
  });

  it.each([0, 5, 8, 10, 15])("sees an attack that Vercel counts %i minutes late", async (late) => {
    begin([...crowd(), scraper(START + HOUR)]).settled();
    w.late = late * MINUTE;
    await w.pass(3 * HOUR);
    expect(steps()).toEqual(["[guard] scraper: challenge", "[guard] scraper: deny"]);
    expect((w.changes[0]?.at ?? 0) - START - HOUR).toBeLessThanOrEqual((20 + late) * MINUTE);
  });

  it("says that it can't see when Vercel's count is later than that", async () => {
    begin([...crowd(), scraper(START + HOUR)]).settled();
    w.late = 25 * MINUTE;
    await w.pass(3 * HOUR);
    // The count of a whole hour still finds it, later.
    expect(w.subjects()).toEqual([
      "Otto: the guard can't see the site's traffic",
      'Otto: a scraper program now gets an "are you human" check',
    ]);
  });

  it("raises no alarm for a check for everybody that ended while the guard was dead", async () => {
    const flood = Array.from({ length: 30 }, (_, i) =>
      person(i, { ja4: `f${i}`, human: false, perMinute: (t) => (t < START + HOUR ? 20 : 0) }),
    );
    begin([...crowd(), ...flood]).settled();
    await w.pass(45 * MINUTE);
    expect(w.everybody).toHaveLength(1);
    for (const end = w.now + 26 * HOUR; w.now < end; w.now += HOUR) await w.pass(0);
    await w.pass(4 * HOUR);
    expect(w.state().failed).toBe(0);
    expect(w.subjects()).not.toContain("Otto: the guard can't see the site's traffic");
  });

  it("does nothing while Vercel is down, and goes on by itself after", async () => {
    begin([...crowd(), scraper(START)]).settled();
    w.broken.set("api.vercel.com", () => new Response("", { status: 503 }));
    await w.pass(HOUR);
    expect(w.changes).toEqual([]);
    expect(w.state().failed).toBeGreaterThanOrEqual(3);
    w.broken.clear();
    await w.pass(10 * MINUTE);
    expect(steps()).toEqual(["[guard] scraper: challenge"]);
    expect(w.state().failed).toBe(0);
  });

  it("waits as long as Vercel asks", async () => {
    let asked = 0;
    begin(crowd()).settled();
    w.broken.set("/observability/metrics", () => {
      asked++;
      return new Response("", { status: 429, headers: { "retry-after": "3600" } });
    });
    await w.pass(HOUR);
    // The first run's two questions, and no more until the hour is over.
    expect(asked).toBeLessThanOrEqual(2);
  });

  it("ends a block even when the traffic can't be read", async () => {
    begin([...crowd(), scraper(START, { human: false })]).settled();
    await w.pass(HOUR);
    w.broken.set("/observability/metrics", () => new Response("", { status: 402 }));
    await w.pass(DAY);
    expect(steps()).toEqual(["[guard] scraper: challenge", "[guard] scraper: off"]);
  });

  it("tells the owner when the firewall doesn't take the change", async () => {
    begin([...crowd(), scraper(START)]).settled();
    w.broken.set("/firewall/config?", () => Response.json({}));
    await w.pass(HOUR);
    expect(w.rules.every(({ active, name }) => !active || !name.startsWith("[guard]"))).toBe(true);
    expect(w.subjects()).toContain("Otto: please look, Vercel did not take my change");
  });

  it("keeps an email until it can be sent, and tells the outside monitor why it is quiet", async () => {
    begin([...crowd(), scraper(START)]).settled();
    w.broken.set("api.resend.com", () => new Response("", { status: 429 }));
    await w.pass(10 * MINUTE);
    expect(new Set(w.heartbeats)).toEqual(new Set(["https://heartbeat.example.com/ping"]));
    await w.pass(20 * MINUTE);
    expect(w.heartbeats.at(-1)).toBe("https://heartbeat.example.com/ping/fail");
    expect(steps()).toContain("[guard] scraper: challenge");
    expect(w.mails()).toEqual([]);
    w.broken.clear();
    await w.pass(5 * MINUTE);
    expect(w.subjects()).toContain('Otto: a scraper program now gets an "are you human" check');
    expect(w.heartbeats.at(-1)).toBe("https://heartbeat.example.com/ping");
  });

  it("sends nothing and checks nobody while it can't remember, and is silent to the monitor", async () => {
    const flood = Array.from({ length: 30 }, (_, i) =>
      person(i, {
        ja4: `f${i}`,
        human: false,
        perMinute: (time) => (time < START + 10 * MINUTE ? 0 : 20),
      }),
    );
    begin([...crowd(), ...flood]).settled();
    w.setState({ morning: "" });
    await w.pass(10 * MINUTE);
    expect(w.mails()).toHaveLength(1);
    const beats = w.heartbeats.length;
    w.writable = false;
    await w.pass(3 * HOUR);
    expect(w.mails()).toHaveLength(1);
    expect(w.everybody).toEqual([]);
    expect(w.heartbeats).toHaveLength(beats);
    w.writable = true;
    await w.pass(10 * MINUTE);
    expect(w.everybody).toHaveLength(1);
  });

  it("sends an email once when only the note that it was sent is lost", async () => {
    begin(crowd(), "watch");
    w.broken.set("api.resend.com", () => {
      w.writable = false;
      return undefined;
    });
    await w.pass(5 * MINUTE);
    expect(w.state().outbox).toHaveLength(1);
    w.writable = true;
    // The same key with other words: Resend says 409.
    w.broken.set("api.resend.com", () => new Response("", { status: 409 }));
    await w.pass(5 * MINUTE);
    expect(w.mails()).toHaveLength(1);
    expect(w.state()).toMatchObject({ outbox: [], stuck: 0 });
  });

  it("does nothing twice when Cloudflare starts a run twice", async () => {
    begin([...crowd(), scraper(START)]).settled();
    await w.pass(8 * MINUTE);
    // This is the run that finds the scraper.
    await Promise.all([run(w.env, w.now), run(w.env, w.now)]);
    const active = w.rules.filter(({ active, name }) => active && name.startsWith("[guard]"));
    expect(active.map(({ name }) => name)).toEqual(["[guard] scraper"]);
    expect(w.mails()).toHaveLength(1);
    const changes = w.changes.length;
    await run(w.env, w.now);
    expect(w.changes).toHaveLength(changes);
    expect(w.mails()).toHaveLength(1);
  });
});

describe("what it may change", () => {
  it("is only its own rules", async () => {
    begin([...crowd(), scraper(START + HOUR)]);
    const owners = w.rules.filter(({ name }) => !name.startsWith("[guard]"));
    await w.pass(1.2 * DAY);
    expect(w.changes.length).toBeGreaterThan(1);
    expect(w.changes.every(({ name }) => name.startsWith("[guard]"))).toBe(true);
    expect(w.rules.filter(({ name }) => !name.startsWith("[guard]"))).toEqual(owners);
  });

  it("is nothing at all while it only watches", async () => {
    const flood = Array.from({ length: 30 }, (_, i) =>
      person(i, { ja4: `flood${i}`, paths: PAGES, perMinute: () => 20 }),
    );
    begin([...crowd(), scraper(START + HOUR)], "watch").settled();
    await w.pass(DAY);
    expect(w.changes).toEqual([]);
    expect(w.subjects()[0]).toBe(
      'Otto (only watching): a scraper program now gets an "are you human" check, if blocking were on',
    );
    begin(flood, "watch").settled();
    await w.pass(3 * HOUR);
    expect(w.changes).toEqual([]);
    expect(w.everybody).toEqual([]);
    expect(w.subjects()).toContain(
      'Otto (only watching): every visitor gets an "are you human" check for 1 hour, if blocking were on',
    );
  });

  it("is tried out once when blocking is switched on, without a visitor noticing", async () => {
    begin(crowd());
    const bypass = w.rules.splice(-1);
    w.rules.unshift(...bypass);
    await w.pass(HOUR);
    // Behind a rule that lets visits through its own would do nothing.
    expect(steps()).toEqual([]);
    expect(w.mails()[0]?.text).toContain('4 of my rules, like "[guard] scraper", stand behind');
    w.rules.push(...w.rules.splice(0, 1));
    await w.pass(HOUR);
    expect(steps()).toEqual(["[guard] scraper: off"]);
    expect(JSON.stringify(w.rules[0]?.conditionGroup)).toContain("geo_as_number");
    expect(w.subjects()).toContain("Otto: blocking is on, and it works");
  });
});

describe("on the free plan, with the owner's three rules", () => {
  const free = (sources: Source[], mode = "act") => {
    w = world({ sources, mode, free: true });
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) => w.fetch(url, init));
    return w;
  };
  const held = () => blocks({ on: true, rules: w.rules });
  const owners = () =>
    w.rules.map(({ name, active, description, action, conditionGroup }) => ({
      name,
      active,
      description,
      action,
      groups: JSON.stringify(
        (conditionGroup as object[]).filter((group) => !JSON.stringify(group).includes("/guard-")),
      ),
    }));

  it("refuses the scraper of December alone, after an hour's check for everybody has reached it", async () => {
    const from = START + 2 * HOUR;
    const people = crowd();
    free([...people, scraper(from)]).settled();
    const before = owners();
    await w.pass(5 * HOUR);
    expect(w.everybody).toHaveLength(1);
    expect(held()).toMatchObject([
      { target: { kind: "scraper", system: "", ja4: scraper(0).ja4 }, step: "refuse" },
    ]);
    const [refusal] = w.changes;
    expect((refusal?.at ?? 0) - (w.everybody[0] ?? 0)).toBeGreaterThanOrEqual(15 * MINUTE);
    expect((refusal?.at ?? 0) - from).toBeLessThanOrEqual(45 * MINUTE);
    for (const person of people) expect(w.reached(person)).toBe(w.sent(person));
    expect(owners()).toEqual(before);
    expect(w.subjects()).toEqual([
      'Otto: every visitor gets an "are you human" check for 1 hour',
      "Otto: a scraper program is now refused for 24 hours",
    ]);
    const text = w.mails().at(-1)?.text ?? "";
    expect(text).toContain(`Its fingerprint: ${scraper(0).ja4}`);
    expect(text).toMatch(/Delete only the group with the path "\/guard-until-2026-12-25T/);
  });

  it("ends a block after a day, and keeps it a day longer while it still knocks", async () => {
    const from = START + HOUR;
    const day = (time: number) => (time >= from && time < from + 1.5 * DAY ? 38_000 / 60 : 0);
    free([...crowd(), scraper(0, { perMinute: day })]).settled();
    const before = owners();
    await w.pass(1.2 * DAY);
    expect(held()).toHaveLength(1);
    await w.pass(1.2 * DAY);
    expect(held()).toEqual([]);
    expect(owners()).toEqual(before);
    expect(w.state().refused).toEqual([]);
  });

  it("doesn't put back what the owner has taken out", async () => {
    free([...crowd(), scraper(START + HOUR)]).settled();
    await w.pass(3 * HOUR);
    expect(held()).toHaveLength(1);
    const changes = w.changes.length;
    for (const rule of w.rules)
      rule.conditionGroup = (rule.conditionGroup as object[]).filter(
        (group) => !JSON.stringify(group).includes("/guard-"),
      );
    await w.pass(3 * HOUR);
    expect(held()).toEqual([]);
    expect(w.changes).toHaveLength(changes);
  });

  it("never refuses people's browsers, or an address that had no check", async () => {
    const phones = person(0, { addresses: ["203.0.113.9"], perMinute: () => 12 });
    const program = scraper(START, { addresses: ["203.0.113.8"], perMinute: () => 12 });
    free([...crowd(), phones, program]).settled();
    await w.pass(1.5 * DAY);
    expect(w.changes).toEqual([]);
    expect(w.everybody).toEqual([]);
    expect(w.subjects()).toContain("Otto: one address asks us very often");
  });

  it("refuses an address that had Vercel's check and goes on, by its address alone", async () => {
    const program = scraper(START, { addresses: ["203.0.113.8"], perMinute: () => 12 });
    free([...crowd(), program]).settled();
    w.rules.push({
      id: "rule_bot_check",
      name: "Vercel's own bot check",
      active: true,
      description: "",
      conditionGroup: [{ conditions: [{ type: "user_agent", op: "sub", value: "X11" }] }],
      action: { mitigate: { action: "challenge" } },
    });
    await w.pass(1.2 * DAY);
    expect(held()).toMatchObject([{ target: { kind: "address", ip: "203.0.113.8" } }]);
    expect(w.subjects()).toContain("Otto: one address is now refused for 24 hours");
  });

  it("is tried out once in the owner's rule, and leaves nothing behind", async () => {
    free(crowd());
    const before = structuredClone(w.rules);
    await w.pass(2 * HOUR);
    expect(w.changes).toHaveLength(2);
    expect(w.rules).toEqual(before);
    expect(w.subjects()).toContain("Otto: blocking is on, and it works");
  });

  it("tells at once when the server's work or Supabase's data fill up a month in days", async () => {
    free(crowd(), "watch").settled();
    w.cpu = 60_000;
    w.sentToday = 1e9;
    await w.pass(3 * HOUR);
    expect(w.alarms()).toEqual([
      "Otto: a limit fills up fast: Supabase: data sent, 30 days",
      "Otto: a limit fills up fast: Vercel: server work, 30 days",
    ]);
  });
});
