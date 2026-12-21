import { describe, expect, it } from "vitest";
import { createSampleResume } from "@/features/resume/lib/sample";
import { EN } from "@/features/studio/components/testing";
import { studioStops } from "./stops";

const copy = EN.onboarding;

const words = (text: string) => text.trim().split(/\s+/).length;

describe("tour copy", () => {
  const all = Object.values(copy.studio);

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
