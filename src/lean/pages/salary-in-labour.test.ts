import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { resetEnvForTests } from "@/lib/env";
import { IN_HAND_HUB_PATH, IN_LABOUR_SLUG, inLabourPath } from "@/lib/pay/in-copy";
import { IN_LABOUR_KINDS } from "@/lib/pay/in-labour";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { TEST_ASSETS } from "../assets";
import { isLeanPath } from "../paths";
import { headTags, ORIGIN, visibleText } from "../testing";
import { inLabourFile, renderInLabour } from "./salary-in-labour";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const SCRIPT = "/_l/a/in-labour.00000000.js";

describe("India's gratuity, salary hike and leave encashment calculators", () => {
  it("answer the search in the title, fit a search result, print the example and stay small", async () => {
    const { min, max } = SEO_LIMITS.description;
    for (const kind of IN_LABOUR_KINDS) {
      const html = await renderInLabour(kind, TEST_ASSETS, SCRIPT);
      const tags = new Map(headTags(html).map(([name, value]) => [name, value]));
      const title = tags.get("title") ?? "";
      expect(title.length, title).toBeLessThanOrEqual(SEO_LIMITS.title);
      const text = tags.get("description") ?? "";
      expect(text.length, text).toBeGreaterThanOrEqual(min);
      expect(text.length, text).toBeLessThanOrEqual(max);
      expect(tags.get("canonical")).toBe(`${ORIGIN}${inLabourPath(kind)}`);
      expect([...tags.keys()].filter((name) => name?.startsWith("alternate:"))).toEqual([]);
      expect(html).toContain(`<script type=module src=${SCRIPT}></script>`);
      expect(html.match(/<h1/g)).toHaveLength(1);
      expect(html).not.toContain("—");
      expect(html).not.toContain("undefined");
      expect(html).toContain(`href=${IN_HAND_HUB_PATH}`);
      for (const other of IN_LABOUR_KINDS)
        if (other !== kind) expect(html).toContain(`href=${IN_LABOUR_SLUG[other]}`);
      expect(Buffer.byteLength(html), kind).toBeLessThan(22_000);
      expect(isLeanPath(inLabourPath(kind))).toBe(true);
      expect(inLabourFile(kind)).toBe(`_l/p/en/salary/${IN_LABOUR_SLUG[kind]}.html`);
    }
  });

  it("print each worked example's result, checked against the cited examples", async () => {
    const gratuity = visibleText(await renderInLabour("gratuity", TEST_ASSETS, SCRIPT));
    expect(gratuity).toContain("Gratuity calculator");
    expect(gratuity).toContain("₹7,26,923");
    expect(gratuity).toContain("₹6,00,000");
    const leave = visibleText(await renderInLabour("leave", TEST_ASSETS, SCRIPT));
    expect(leave).toContain("₹3,20,000");
    expect(leave).toContain("₹3,00,000");
    const hike = visibleText(await renderInLabour("hike", TEST_ASSETS, SCRIPT));
    expect(hike).toContain("₹13,20,000");
    expect(hike).toContain("₹93,792");
    expect(hike).toContain("25%");
  });
});
