import { describe, expect, it, vi } from "vitest";
import type { Application } from "@/lib/applications/schema";
import { EN, FORMAT_EN } from "../../messages-testing";
import type { StudioActions } from "../../use-studio-actions";
import type { UpNext } from "../use-up-next";
import { calendarDay } from "./calendar";
import { stepView } from "./step-view";

const NOW = new Date(2026, 10, 22, 15).getTime();
const noon = (day: number) => new Date(2026, 10, day, 12).getTime();

function app(overrides: Partial<Application> = {}): Application {
  return {
    id: "a1",
    resumeId: null,
    resumeTitle: "",
    company: "Stripe",
    role: "Senior Product Designer",
    jobUrl: "",
    appliedAt: noon(2),
    status: "interview",
    stageReached: "interview",
    jobId: null,
    hasPrep: false,
    interviewAt: noon(23),
    interviewTime: null,
    interviewZone: null,
    statusChangedAt: noon(2),
    notes: "",
    followUpAt: null,
    createdAt: noon(2),
    updatedAt: noon(2),
    ...overrides,
  };
}

const state = { steps: [], setup: null, remember: vi.fn() } as UpNext;
const actions = { open: vi.fn(), upload: vi.fn() } as unknown as StudioActions;

describe("Up next step views", () => {
  it("lead an interview to its application, dated tomorrow", () => {
    const view = stepView(
      { kind: "interview", application: app() },
      state,
      actions,
      NOW,
      EN.dashboard,
      FORMAT_EN,
    );
    expect(view).toMatchObject({
      title: "Your Stripe interview",
      detail: "Senior Product Designer",
      badge: "Tomorrow",
      cta: "Open the application",
      at: noon(23),
      href: "/dashboard/applications/a1",
    });
  });

  it("send the matches step to Jobs", () => {
    const view = stepView(
      { kind: "setup", id: "matches" },
      state,
      actions,
      NOW,
      EN.dashboard,
      FORMAT_EN,
    );
    expect(view).toMatchObject({
      title: "See your matches",
      href: "/dashboard/jobs",
      setup: "matches",
    });
  });

  it("send the extension step to the Chrome Web Store, in a new tab", () => {
    const view = stepView(
      { kind: "setup", id: "extension" },
      state,
      actions,
      NOW,
      EN.dashboard,
      FORMAT_EN,
    );
    expect(view).toMatchObject({
      title: "Install the Chrome extension",
      cta: "Add to Chrome",
      setup: "extension",
    });
    expect(view.href).toMatch(/^https:\/\/chromewebstore\.google\.com\//);
    expect(view.external).toBe(true);
  });

  it("open the editor on the first weak line", () => {
    const view = stepView(
      { kind: "fix", resumeId: "r1", bulletId: "b1", title: "maya", lines: 6, remember: false },
      state,
      actions,
      NOW,
      EN.dashboard,
      FORMAT_EN,
    );
    expect(view.title).toBe("Fix 6 lines in maya");
    view.onSelect?.();
    expect(actions.open).toHaveBeenCalledWith("r1", "fix");
  });

  it("send Looking for to its account section", () => {
    const view = stepView(
      { kind: "setup", id: "looking_for" },
      state,
      actions,
      NOW,
      EN.dashboard,
      FORMAT_EN,
    );
    expect(view).toMatchObject({ title: "Pick the role and place you want", setup: "looking_for" });
    expect(view.href).toMatch(/^\/dashboard\/account#/);
  });
});

describe("the calendar page", () => {
  it("reads the interview's own local day", () => {
    expect(calendarDay(noon(23), FORMAT_EN)).toEqual({ month: "Nov", day: 23, weekday: "Monday" });
  });
});
