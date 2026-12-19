import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { MatchedJob } from "@/lib/job-feed/types";
import { EN, inEnglish } from "../messages-testing";
import { MatchDeck } from "./match-deck";
import type { DeckProps } from "./use-deck";
import { payLine } from "./use-job-facts";
import { placeOnly } from "./view";

const NOW = Date.UTC(2026, 11, 16, 12);

function job(id: string, overrides: Partial<MatchedJob> = {}): MatchedJob {
  return {
    id,
    source: "greenhouse",
    company: `Company ${id}`,
    title: `Engineer ${id}`,
    location: "Remote · Germany",
    remote: true,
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

function render(props: Partial<DeckProps>): string {
  const all: DeckProps = {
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
  return renderToStaticMarkup(inEnglish(<MatchDeck {...all} />));
}

describe("the matches as cards", () => {
  it("shows one job to decide on, what's next and the kept ones beside it", () => {
    const html = render({ jobs: [job("a", { saved: true }), job("b"), job("c")] });
    expect(html).toContain("Job 2 of 3");
    expect(html).toContain('aria-label="Save: Engineer b"');
    expect(html).toContain('aria-label="Not for me: Engineer b"');
    expect(html).toContain('aria-label="Look at Engineer c now"');
    expect(html).toContain("Your picks (1)");
    expect(html).toContain('aria-label="Remove Engineer a from your picks"');
    expect(html).toContain("See all saved jobs");
    // The card underneath is a picture of what comes next: it can't be used.
    expect(html).not.toContain('aria-label="Save: Engineer c"');
  });

  it("says the facts and the fit in plain words", () => {
    const html = render({ jobs: [job("a")] });
    for (const words of [
      "Not in the post",
      "Remote",
      "Mid level",
      "Full-time",
      "Strong match",
      "You have 2 of the 3 skills they ask for.",
      "On your resume",
      "Not on your resume",
      "GraphQL",
      "Read the job",
      "Tailor my resume",
    ])
      expect(html).toContain(words);
    expect(html).toContain("https://example.com/jobs/a");
    expect(html).not.toContain("greenhouse");
  });

  it("gives Free a pick, not a save, and no link it doesn't have", () => {
    const html = render({ jobs: [job("a", { url: "" })], free: true });
    expect(html).toContain('aria-label="I like it: Engineer a"');
    expect(html).toContain("I like it");
    expect(html).toContain("Apply");
    expect(html).not.toContain("https://example.com");
    expect(html).not.toContain("See all saved jobs");
  });

  it("says what comes next when the cards run out", () => {
    const saved = [job("a", { saved: true })];
    expect(render({ jobs: saved, morePages: true })).toContain("Show more matches");
    expect(render({ jobs: saved })).toContain("been through every match.");
    const free = render({ jobs: [], free: true, hidden: 12 });
    expect(free).toContain("your 5 cards for today.");
    expect(free).toContain("12 more jobs match you today.");
  });

  it("reads a job's place without its workplace, and its pay as posted", () => {
    expect(placeOnly({ location: "Remote · UK" })).toBe("UK");
    expect(placeOnly({ location: "Berlin", otherPlaces: ["Paris"], morePlaces: 2 })).toBe(
      "Berlin, Paris (+2)",
    );
    const pay = { min: 120_000, max: 150_000, currency: "USD" };
    expect(payLine({ ...pay, period: "year" }, EN.jobs)).toBe("$120k–150k");
    expect(payLine({ min: 40, max: 50, currency: "USD", period: "hour" }, EN.jobs)).toBe(
      "$40–50 an hour",
    );
    expect(payLine(null, EN.jobs)).toBeNull();
  });
});
