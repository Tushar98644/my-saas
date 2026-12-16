import { describe, expect, it, vi } from "vitest";
import { createSampleResume } from "@/lib/resume/sample";
import { EN, EN_FORMAT } from "@/components/studio/testing";
import { dashboardStops, setupStopCopy, studioStops } from "./stops";

const copy = EN.onboarding;

const words = (text: string) => text.trim().split(/\s+/).length;

describe("tour copy", () => {
  const all = [
    ...Object.values(copy.studio),
    ...Object.values(copy.dashboard).filter((stop) => "body" in stop),
    ...[null, 1, 3, 4, 5].map((steps) => setupStopCopy(copy, EN_FORMAT, steps)),
  ];

  it("keeps Otto's lines short and calm", () => {
    for (const { title, body } of all) {
      expect(words(body), body).toBeLessThanOrEqual(18);
      expect(words(title), title).toBeLessThanOrEqual(5);
      expect(`${title} ${body}`).not.toMatch(/!|simply|just|seamless|powerful|magic|AI-powered/i);
    }
  });
});

describe("studioStops", () => {
  it("brings up the step each stop lives on", () => {
    const stops = studioStops({
      step: "review",
      resume: createSampleResume(),
      hasReport: true,
      setStep: () => {},
      copy,
    });
    expect(stops?.map((stop) => [stop.id, stop.screen])).toEqual([
      ["read-text", "review"],
      ["fix-with-otto", "fix"],
      ["tailor", "fix"],
    ]);
    expect(stops?.find((stop) => stop.id === "fix-with-otto")?.reveal).toBe(true);
  });

  it("switches the studio step on entering another screen", () => {
    const steps: string[] = [];
    const stops = studioStops({
      step: "review",
      resume: createSampleResume(),
      hasReport: true,
      setStep: (step) => steps.push(step),
      copy,
    });
    stops?.[1]?.enter?.();
    stops?.[0]?.enter?.();
    expect(steps).toEqual(["fix", "review"]);
  });
});

describe("dashboardStops", () => {
  it("covers the first-run steps, matches, the extension, Ask Otto, Jobs and Applications on one screen", () => {
    const stops = dashboardStops({ copy, format: EN_FORMAT });
    expect(stops.map((stop) => stop.id)).toEqual([
      "setup",
      "matches",
      "extension",
      "ask",
      "jobs",
      "applications",
    ]);
    expect(new Set(stops.map((stop) => stop.screen)).size).toBe(1);
  });

  it("points Ask Otto's stop at the round button, within the four tips the tour shows", () => {
    const stops = dashboardStops({ copy, format: EN_FORMAT });
    const index = stops.findIndex((stop) => stop.id === "ask");
    const ask = stops[index];
    expect(index).toBeLessThan(4);
    expect(ask).toMatchObject({
      title: "Ask Otto",
      body: "Your personal assistant. Ask Otto anything about jobs, your resume or your applications.",
      shape: "control",
    });
    const button = { getClientRects: () => [{}] };
    const asked: string[] = [];
    vi.stubGlobal("document", {
      querySelectorAll: (selector: string) => {
        asked.push(selector);
        return [button];
      },
    });
    try {
      expect(ask?.target()).toBe(button);
      expect(asked).toEqual(['[data-tour="dashboard-ask"]']);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("counts the setup steps the card really shows", () => {
    const body = (setupSteps: number | null) =>
      dashboardStops({ setupSteps, copy, format: EN_FORMAT }).find((stop) => stop.id === "setup")
        ?.body;
    expect(body(3)).toContain("The 3 steps tick themselves off.");
    expect(body(4)).toContain("The 4 steps");
    expect(body(1)).toContain("The 1 step ticks itself off.");
    expect(body(null)).not.toMatch(/\d|five/i);
    expect(
      dashboardStops({ copy, format: EN_FORMAT }).find((stop) => stop.id === "setup")?.body,
    ).toBe(body(null));
  });
});
