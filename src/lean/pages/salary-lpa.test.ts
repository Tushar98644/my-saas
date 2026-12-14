import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { resetEnvForTests } from "@/lib/env";
import { IN_HAND_HUB_PATH, lpaPath } from "@/lib/pay/in-copy";
import { IN_LPAS } from "@/lib/pay/in-tax";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { TEST_ASSETS } from "../assets";
import { isLeanPath } from "../paths";
import { headTags, ORIGIN, visibleText } from "../testing";
import { inHandHubFile, lpaFile, renderInHandHub, renderLpaPage } from "./salary-lpa";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const SCRIPT = "/_l/a/in-hand.00000000.js";

describe("India's in-hand salary pages", () => {
  it("answers 12 LPA in its title, description and first lines", async () => {
    const html = await renderLpaPage(12, TEST_ASSETS);
    const tags = new Map(headTags(html).map(([name, value]) => [name, value]));
    expect(tags.get("title")).toBe("12 LPA in hand salary: ₹93,792 a month · Otto Sensei");
    expect(tags.get("description")).toContain("₹93,792 a month");
    expect(tags.get("canonical")).toBe(`${ORIGIN}${lpaPath(12)}`);
    expect([...tags.keys()].filter((name) => name?.startsWith("alternate:"))).toEqual([]);
    const text = visibleText(html);
    expect(text).toContain("₹93,792 a month in hand, from a CTC of ₹12,00,000 a year");
    expect(text).toContain("₹87,792 a month");
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).not.toContain("—");
  });

  it("fits every page's title and description in a search result, and stays small", async () => {
    const { min, max } = SEO_LIMITS.description;
    for (const lpa of IN_LPAS) {
      const html = await renderLpaPage(lpa, TEST_ASSETS);
      const tags = new Map(headTags(html).map(([name, value]) => [name, value]));
      expect((tags.get("title") ?? "").length).toBeLessThanOrEqual(SEO_LIMITS.title);
      const text = tags.get("description") ?? "";
      expect(text.length, text).toBeGreaterThanOrEqual(min);
      expect(text.length, text).toBeLessThanOrEqual(max);
      expect(Buffer.byteLength(html)).toBeLessThan(20_000);
      expect(isLeanPath(lpaPath(lpa))).toBe(true);
      expect(lpaFile(lpa)).toMatch(/^_l\/p\/en\/salary\/[\d-]+-lpa-in-hand-salary\.html$/);
    }
  });

  it("prints the hub's calculator, its script and a row per amount", async () => {
    const html = await renderInHandHub(TEST_ASSETS, SCRIPT);
    expect(html).toContain(`<script type=module src=${SCRIPT}></script>`);
    expect(html).toMatch(/<form class=z data-l="In hand a month\|/);
    for (const lpa of IN_LPAS)
      expect(html).toContain(`href=${lpa.toString().replace(".", "-")}-lpa`);
    expect(isLeanPath(IN_HAND_HUB_PATH)).toBe(true);
    expect(inHandHubFile()).toBe("_l/p/en/salary/in-hand-salary-calculator.html");
    expect(Buffer.byteLength(html)).toBeLessThan(30_000);
  });
});
