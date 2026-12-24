import { leastAddresses } from "./vercel";
import { describe, expect, it } from "vitest";
import { notNumbers, numbers, type Env } from "./config";
import {
  busyAddresses,
  isLoud,
  isViral,
  mainProgram,
  nextForCheck,
  nextForProgram,
  nextNormal,
  normalQuarter,
  type Program,
} from "./decide";
import { blockRule, blocks, freeRule, type Block, type Rule } from "./rules";

const n = numbers({} as Env);
const NOW = Date.UTC(2026, 11, 24, 10, 8);
const MINUTE = 60_000;

describe("mainProgram", () => {
  const kind = (ja4: string, by: [string, number][]) => ({
    ja4,
    by,
    count: by.reduce((sum, [, count]) => sum + count, 0),
  });

  it("is one fingerprint with one system, never the fingerprint alone", () => {
    const chrome = kind("a", [
      ["", 700],
      ["Windows", 200],
    ]);
    const other = kind("b", [["iPhone", 100]]);
    expect(mainProgram([other, chrome], n)).toEqual({
      kind: "scraper",
      system: "",
      ja4: "a",
      count: 700,
    });
    const everybody = kind("a", [
      ["Windows", 400],
      ["Macintosh", 300],
      ["Android", 300],
    ]);
    expect(mainProgram([everybody], n)).toBeNull();
    expect(mainProgram([kind("", [["", 900]])], n)).toBeNull();
    expect(mainProgram([], n)).toBeNull();
  });
});

it("reads a number as people write it, and names one that is none", () => {
  const env = { FLOOR_15MIN: "5,000", SUPABASE_USERS: "100 000", R2_GB: "ten" } as Env;
  expect(numbers(env)).toMatchObject({ FLOOR_15MIN: 5_000, SUPABASE_USERS: 100_000, R2_GB: 10 });
  expect(notNumbers(env)).toEqual(["R2_GB"]);
});

describe("isLoud", () => {
  it("needs twice the floor on the first day, then five times a normal quarter of an hour", () => {
    expect(isLoud([1_300, 1_300, 1_300], null, n)).toBe(false);
    expect(isLoud([1_400, 1_400, 1_400], null, n)).toBe(true);
    expect(isLoud([700, 700, 700], 347, n)).toBe(true);
    expect(isLoud([700, 700, 700], 1_000, n)).toBe(false);
    // The pace of 20,000 an hour, whatever it has learned.
    expect(isLoud([1_700, 1_700, 1_700], 30_000, n)).toBe(true);
  });

  it("is over when the newest five minutes are quiet again", () => {
    expect(isLoud([3_000, 3_000, 100], 347, n)).toBe(false);
  });

  it("knows a normal quarter only after a day", () => {
    const hours = Array.from({ length: 24 }, (_, i): [number, number] => [i, (i + 1) * 100]);
    expect(normalQuarter(hours.slice(1))).toBeNull();
    expect(normalQuarter(hours)).toBe(1_300 / 4);
  });

  it("takes growth for normal only slowly, and a quiet week at once", () => {
    let normal: number | null = null;
    normal = nextNormal(normal, 800, n);
    expect(normal).toBe(800);
    for (let day = 0; day < 7; day++) normal = nextNormal(normal, 30_000, n);
    expect(normal).toBeCloseTo(1_000);
    expect(nextNormal(normal, 90, n)).toBe(90);
    // Below the floor there is nothing to protect.
    expect(nextNormal(1, 300, n)).toBe(300);
  });
});

describe("isViral", () => {
  const hour = { all: 5_000, top: 4_000, first: "/", visits: 20_000, addresses: 5_000 };

  it("is many people at few pages, a few times each", () => {
    expect(isViral(hour, n)).toBe(true);
    expect(isViral({ ...hour, top: 900 }, n)).toBe(false);
    // A scraper of the API beside our normal pages.
    expect(isViral({ ...hour, all: 300, top: 290 }, n)).toBe(false);
  });

  it("is not a flood of the home page: too much from each address, or too much for any link", () => {
    expect(isViral({ ...hour, addresses: 1_200 }, n)).toBe(false);
    const flood = { ...hour, all: 600_000, top: 600_000, visits: 600_000, addresses: 100_000 };
    expect(isViral(flood, n)).toBe(false);
  });
});

describe("nextForProgram", () => {
  const linux: Program = { kind: "scraper", system: "", ja4: "a", count: 9_000 };
  const windows: Program = { ...linux, system: "Windows" };
  const block = (more: Partial<Block>): Block => ({
    rule: {} as Rule,
    target: linux,
    step: "check",
    on: true,
    since: NOW,
    until: NOW + 24 * 60 * MINUTE,
    shared: false,
    ...more,
  });

  it("always starts with the check, and refuses only for visits counted after it", () => {
    expect(nextForProgram(linux, undefined, NOW, false)).toBe("check");
    expect(nextForProgram(linux, block({}), NOW - MINUTE, false)).toBe("wait");
    expect(nextForProgram(linux, block({}), NOW, false)).toBe("refuse");
    expect(nextForProgram(linux, block({ step: "refuse" }), NOW, false)).toBe("passes");
    expect(nextForProgram(linux, block({ on: false }), NOW, false)).toBe("wait");
  });

  it("never refuses people's browsers, and leaves a shared link's visitors alone", () => {
    expect(nextForProgram(windows, undefined, NOW, false)).toBe("check");
    expect(nextForProgram(windows, block({}), NOW, false)).toBe("passes");
    expect(nextForProgram(windows, undefined, NOW, true)).toBe("viral");
    expect(nextForProgram(linux, undefined, NOW, true)).toBe("check");
  });
});

it("a check for everybody goes on while it helps", () => {
  expect(nextForCheck({ checked: 9_000, passed: 1_000 }, true, 0, n)).toBe("renew");
  // A few bots are always there.
  expect(nextForCheck({ checked: 900, passed: 100 }, false, 0, n)).toBe("ended");
  expect(nextForCheck({ checked: 100, passed: 900 }, true, 0, n)).toBe("passes");
  expect(nextForCheck({ checked: 100, passed: 3_000 }, false, 3_000, n)).toBe("passes");
  expect(nextForCheck({ checked: 100, passed: 900 }, false, 900, n)).toBe("ended");
  expect(nextForCheck({ checked: 100, passed: 3_000 }, false, 400, n)).toBe("ended");
});

it("busyAddresses leaves out an address of a verified bot", () => {
  const found = busyAddresses(
    [
      { ip: "66.249.66.1", bot: "googlebot", count: 50_000 },
      { ip: "66.249.66.1", bot: "", count: 12_000 },
      { ip: "203.0.113.9", bot: "", count: 10_000 },
      { ip: "203.0.113.10", bot: "", count: 9_999 },
    ],
    n,
  );
  expect(found.map(({ ip }) => ip)).toEqual(["203.0.113.9"]);
});

describe("the guard's rules", () => {
  const rule = (id: string, name: string, more: Partial<Rule> = {}): Rule => ({
    id,
    name,
    active: false,
    description: "",
    conditionGroup: [],
    action: { mitigate: { action: "deny" } },
    ...more,
  });
  const target = { kind: "scraper", system: "", ja4: "a" } as const;

  it("say themselves what they hold and until when", () => {
    const held = {
      ...rule("1", "[guard] scraper"),
      ...blockRule(target, "check", NOW, "human check", []),
    };
    expect(held.description).toBe("until 2026-12-25T10:08Z: human check");
    const [block] = blocks({ on: true, rules: [held] });
    expect(block).toMatchObject({ target, step: "check", on: true, since: NOW });
    const phone = { kind: "scraper", system: "Android", ja4: "a" } as const;
    const third = { ...rule("3", "[guard] scraper 2"), ...blockRule(phone, "check", NOW, "x", []) };
    expect(blocks({ on: true, rules: [third] })[0]).toMatchObject({ target: phone });
    const address = { kind: "address", ip: "2001:db8::1" } as const;
    const other = {
      ...rule("2", "[guard] address"),
      ...blockRule(address, "refuse", NOW, "x", []),
    };
    expect(blocks({ on: true, rules: [other] })[0]).toMatchObject({
      target: address,
      step: "refuse",
    });
  });

  it("of a scraper never meet Google, Microsoft or another verified bot like it", () => {
    for (const system of ["", "Android"]) {
      const { conditionGroup } = blockRule({ ...target, system }, "refuse", NOW, "", [
        "64500",
        "8075",
      ]);
      expect(conditionGroup).toEqual([
        {
          conditions: expect.arrayContaining([
            { type: "geo_as_number", op: "inc", neg: true, value: ["15169", "8075", "64500"] },
          ]) as unknown,
        },
      ]);
    }
  });

  it("are used only when free, and the owner's are never seen", () => {
    const until = "until 2026-12-24T11:00Z: x";
    const rules = [
      rule("1", "[guard] scraper", { active: true, description: until }),
      // The owner switched this one off before its end.
      rule("2", "[guard] scraper 2", { description: until }),
      // The owner switched this one on by hand.
      rule("3", "[guard] scraper 3", { active: true }),
      rule("4", "Every visitor"),
      rule("5", "[guard] scrapers of mine"),
    ];
    expect(freeRule({ on: true, rules }, "scraper", NOW)).toBeNull();
    expect(freeRule({ on: true, rules }, "scraper", NOW + 60 * MINUTE)?.id).toBe("2");
    expect(blocks({ on: true, rules }).map((block) => block.rule.id)).toEqual(["1", "2"]);
  });
});

it("leastAddresses never counts too many", () => {
  expect(leastAddresses([5, 3, 2], 0)).toBe(3);
  // 90 more visits, at most 2 from each address.
  expect(leastAddresses([5, 3, 2], 100)).toBe(48);
  expect(leastAddresses([], 0)).toBe(0);
});
