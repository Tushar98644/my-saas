import { beforeEach, describe, expect, it, vi } from "vitest";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { asksForRating, RATE_AFTER_SAVES, reviewsUrl } from "./rate";
import { countSave, readStored } from "./storage";
import { render, type MatchView } from "./ui/view";

const store = vi.hoisted(() => new Map<string, unknown>());

vi.mock("./chrome", () => ({
  chrome: {
    storage: {
      local: {
        get: async (keys: string | string[]) =>
          Object.fromEntries(
            [keys].flat().flatMap((name) => (store.has(name) ? [[name, store.get(name)]] : [])),
          ),
        set: async (items: Record<string, unknown>) => {
          for (const [name, value] of Object.entries(items)) store.set(name, value);
        },
      },
    },
  },
}));

const CHROME_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const EDGE_UA = `${CHROME_UA} Edg/131.0.2903.70`;

function view(overrides: Partial<MatchView> = {}): MatchView {
  return {
    kind: "match",
    post: {
      site: "linkedin",
      url: "https://www.linkedin.com/jobs/view/1/",
      title: "Engineer",
      company: "Northwind",
      location: "",
      text: "Go",
      source: "page",
    },
    match: { skills: null, eligibility: { tone: "none", text: "", findings: [] } },
    siteName: "LinkedIn",
    resumes: [{ id: "r1", title: "Resume" }],
    resumeId: "r1",
    access: { badge: true, save: true, tailor: false, letter: false, fill: false },
    saved: true,
    askRating: false,
    busy: null,
    error: null,
    form: null,
    allSites: true,
    ...overrides,
  };
}

beforeEach(() => store.clear());

describe("the store rating ask", () => {
  it("links to the listing's reviews page in Chrome only", () => {
    expect(reviewsUrl(CHROME_UA)).toBe(`${CHROME_STORE_URL}/reviews`);
    expect(reviewsUrl(CHROME_UA, "https://example.com/detail/otto/abc/")).toBe(
      "https://example.com/detail/otto/abc/reviews",
    );
    expect(reviewsUrl(EDGE_UA)).toBeNull();
    expect(reviewsUrl(CHROME_UA, null)).toBeNull();
  });

  it("asks on the third save only, never before or after", () => {
    expect(RATE_AFTER_SAVES).toBe(3);
    expect([1, 2, 3, 4, 10].map((count) => asksForRating(count, CHROME_UA))).toEqual([
      false,
      false,
      true,
      false,
      false,
    ]);
    expect(asksForRating(3, EDGE_UA)).toBe(false);
  });

  it("counts saves on the device, from nothing", async () => {
    expect((await readStored()).saveCount).toBe(0);
    expect(await countSave()).toBe(1);
    expect(await countSave()).toBe(2);
    expect(await countSave()).toBe(3);
    expect((await readStored()).saveCount).toBe(3);
    store.set("saveCount", "junk");
    expect(await countSave()).toBe(1);
  });

  it("shows a quiet line under a saved job, with a way to close it and nothing offered", () => {
    expect(render(view(), "card")).not.toContain("rate-line");
    expect(render(view({ saved: false, askRating: true }), "card")).not.toContain("rate-line");
    const html = render(view({ askRating: true }), "card");
    const line = /<p class="rate-line">[\s\S]*?<\/p>/.exec(html)?.[0] ?? "";
    expect(line).toContain("Like Otto?");
    expect(line).toContain('data-action="rate">Rate it on the Chrome Web Store</button>');
    expect(line).toContain('data-action="rate-dismiss" aria-label="Close"');
    expect(line).not.toMatch(/href=|free|unlock|reward|discount|credit/i);
  });
});
