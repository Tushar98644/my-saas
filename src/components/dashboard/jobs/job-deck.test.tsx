import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { MatchedJob } from "@/lib/job-feed/types";
import { inEnglish } from "../messages-testing";
import { JobDeck, type JobDeckProps } from "./job-deck";

const NOW = Date.UTC(2026, 11, 16, 12);

function job(id: string, overrides: Partial<MatchedJob> = {}): MatchedJob {
  return {
    id,
    source: "greenhouse",
    company: `Company ${id}`,
    title: `Engineer ${id}`,
    location: "Berlin, Germany",
    remote: false,
    employmentType: "full_time",
    seniority: "mid",
    postedAt: NOW - 3 * 60 * 60 * 1000,
    url: `https://example.com/jobs/${id}`,
    keywords: ["TypeScript"],
    closed: false,
    match: {
      label: "strong",
      found: ["TypeScript", "React"],
      missing: ["GraphQL"],
      reason: "Shares TypeScript and React.",
      notes: [],
      blocked: false,
    },
    saved: false,
    otherPlaces: [],
    morePlaces: 0,
    visa: [],
    position: 1,
    ...overrides,
  };
}

function render(props: Partial<JobDeckProps>): string {
  const all: JobDeckProps = {
    jobs: [],
    now: NOW,
    free: false,
    userId: "user-1",
    labels: new Map(),
    tailoringId: null,
    loggingId: null,
    morePages: false,
    onNext: vi.fn(),
    onSave: vi.fn(),
    onPass: vi.fn(),
    onTailor: vi.fn(),
    onOpenTailored: vi.fn(),
    onMarkApplied: vi.fn(),
    onOpen: vi.fn(),
    ...props,
  };
  return renderToStaticMarkup(inEnglish(<JobDeck {...all} />));
}

describe("the job deck", () => {
  it("shows the first job not yet saved as a card, and the saved ones as picks", () => {
    const html = render({
      jobs: [job("a", { saved: true }), job("b"), job("c", { visa: ["Sponsored H-1B visas"] })],
    });
    expect(html).toContain("Engineer b");
    expect(html).toContain("2 to go");
    expect(html).toContain("Strong match");
    expect(html).toContain("GraphQL");
    expect(html).toContain('aria-label="Save Engineer b"');
    expect(html).toContain('aria-label="Pass on Engineer b"');
    expect(html).toContain("Your picks (1)");
    expect(html).toContain("Engineer a");
    expect(html).toContain("Tailor my resume");
    // The next card waits underneath, inert, and has no buttons of its own.
    expect(html).toMatch(
      /<div aria-hidden="true" inert=""[^>]*>(?:(?!<article).)*Engineer c<\/h3>/s,
    );
    expect(html).not.toContain('aria-label="Save Engineer c"');
  });

  it("skips closed jobs and ones already applied to", () => {
    const html = render({
      jobs: [job("a", { closed: true }), job("b"), job("c")],
      labels: new Map([
        ["b", { applied: null, tailoredTitle: null }],
        [
          "c",
          {
            applied: { id: "app-c", status: "applied" } as never,
            tailoredTitle: null,
          },
        ],
      ]),
    });
    expect(html).toContain("Engineer b</h3>");
    expect(html).toContain("1 to go");
  });

  it("says what comes next when the cards run out", () => {
    expect(render({ jobs: [job("a", { saved: true })], morePages: true })).toContain(
      "Show more matches",
    );
    expect(render({ jobs: [job("a", { saved: true })] })).toContain("been through every match.");
    const free = render({ jobs: [], free: true });
    expect(free).toContain("your 5 cards for today.");
    expect(free).toContain("waits here on this device");
    expect(free).not.toContain("Show more matches");
  });

  it("lets the person mark what they like: the role, the company, the place and shared skills", () => {
    const html = render({ jobs: [job("a")] });
    expect(html).toContain("Tap ♥ on what you like.");
    expect(html).toContain('aria-pressed="false"');
    for (const part of ["Like the role", "Like the company", "Like the place", "Like the skills"]) {
      expect(html).toContain(`aria-label="${part}"`);
    }
    expect(html).toContain("You have 2 of the 3 skills they ask for.");
  });

  it("asks Free to pick, not save", () => {
    const html = render({ jobs: [job("a")], free: true });
    expect(html).toContain('aria-label="Pick Engineer a"');
  });

  it("names both round buttons in words, shows progress and links the full post", () => {
    const html = render({ jobs: [job("a"), job("b", { saved: true })] });
    expect(html).toContain(">Pass</span>");
    expect(html).toContain(">Save</span>");
    expect(html).toContain("width:50%");
    expect(html).toContain("Read the full post");
    expect(render({ jobs: [job("a")], free: true })).toContain(">Pick</span>");
  });

  it("tells Free how many more jobs match once its 5 cards are done, and offers Pro", () => {
    const html = render({ jobs: [], free: true, hidden: 47 });
    expect(html).toContain("47 more jobs match you today.");
    expect(render({ jobs: [], free: true })).toContain("Or come back tomorrow for 5 more.");
  });
});
