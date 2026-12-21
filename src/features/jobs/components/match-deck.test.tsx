import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { MatchedJob } from "@/features/jobs/lib/feed/types";
import { EN, inEnglish } from "@/features/dashboard/components/messages-testing";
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
    expect(html).toContain('aria-label="Tailor my resume: Engineer a"');
    expect(html).toContain('aria-label="More for Engineer a"');
    expect(html).toContain("See all saved jobs");
    // The card underneath is a picture of what comes next: it can't be used.
    expect(html).not.toContain('aria-label="Save: Engineer c"');
  });

  it("puts the job just tailored for on top, its resume ready and applying next", () => {
    const jobs = [job("a"), job("b"), job("c")];
    const labels = new Map([["c", { applied: null, tailoredTitle: "Engineer c at Acme" }]]);
    const html = render({ jobs, labels, returned: "c" });
    expect(html).toContain('aria-label="Save: Engineer c"');
    expect(html).toContain("Your resume for this job is ready");
    expect(html).toContain('aria-label="Apply: Engineer c"');
    expect(html).not.toContain("Tailor my resume");
    // The employer's link is Pro's, so on Free the button names the resume itself.
    expect(render({ jobs, labels, returned: "c", free: true })).toContain(
      'aria-label="Open tailored copy: Engineer c"',
    );
    expect(render({ jobs, labels })).not.toContain("Your resume for this job is ready");
  });

  it("says the facts and the fit in a few words, and leaves the rest to the job itself", () => {
    const html = render({ jobs: [job("a")] });
    for (const words of [
      "Remote, Germany",
      "Mid level",
      "Strong match",
      "You have 2 of the 3 skills they ask for.",
      "You have",
      "Missing",
      "GraphQL",
      "Read the job",
      "Tailor my resume",
    ])
      expect(html).toContain(words);
    for (const left of ["Not in the post", "Full-time", "What do you like about it?", "greenhouse"])
      expect(html).not.toContain(left);
    // Pay is said when the post gives it, and another type than full-time is worth a word.
    expect(render({ jobs: [job("a", { employmentType: "contract" })] })).toContain("Contract");
  });

  it("gives Free a pick, not a save, and no link it doesn't have", () => {
    const html = render({ jobs: [job("a", { url: "" })], free: true });
    expect(html).toContain('aria-label="I like it: Engineer a"');
    expect(html).toContain("I like it");
    expect(html).not.toContain("Apply");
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
