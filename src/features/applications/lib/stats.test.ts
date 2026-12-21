import { describe, expect, it } from "vitest";
import type { Application } from "./schema";
import { outcomeOf, tally } from "./stats";
import { stageAfter, type ApplicationStage, type ApplicationStatus } from "./status";

type Item = Pick<Application, "status" | "stageReached">;

function app(status: ApplicationStatus, overrides: Partial<Item> = {}): Item {
  const stageReached: ApplicationStage = stageAfter("applied", status);
  return { status, stageReached, ...overrides };
}

const many = (count: number, status: ApplicationStatus) =>
  Array.from({ length: count }, () => app(status));

describe("stageAfter", () => {
  it("records steps forward and back, and keeps the step an ending happened at", () => {
    expect(stageAfter("applied", "interview")).toBe("interview");
    expect(stageAfter("offer", "interview")).toBe("interview");
    expect(stageAfter("interview", "rejected")).toBe("interview");
    expect(stageAfter("applied", "no_reply")).toBe("applied");
  });
});

describe("outcomeOf", () => {
  it.each([
    ["applied", "applied", { interviewed: false, offered: false }],
    ["no_reply", "applied", { interviewed: false, offered: false }],
    ["rejected", "applied", { interviewed: false, offered: false }],
    ["interview", "interview", { interviewed: true, offered: false }],
    ["offer", "offer", { interviewed: true, offered: true }],
    ["rejected", "interview", { interviewed: true, offered: false }],
    ["no_reply", "interview", { interviewed: true, offered: false }],
  ] as const)("%s after reaching %s", (status, stageReached, expected) => {
    expect(outcomeOf({ status, stageReached })).toEqual(expected);
  });

  it("trusts the status when the stored step lags behind it", () => {
    expect(outcomeOf({ status: "offer", stageReached: "applied" }).offered).toBe(true);
  });
});

describe("tally", () => {
  it("is all zeros for no applications", () => {
    expect(tally([])).toEqual({ applications: 0, interviews: 0, offers: 0, waiting: 0 });
  });

  it("counts mixed statuses by the furthest step each reached", () => {
    const list = [
      ...many(12, "applied"),
      ...many(3, "no_reply"),
      ...many(2, "rejected"),
      app("no_reply", { stageReached: "interview" }),
      app("interview"),
      app("rejected", { stageReached: "interview" }),
      app("offer"),
    ];
    expect(tally(list)).toEqual({ applications: 21, interviews: 4, offers: 1, waiting: 12 });
  });
});
