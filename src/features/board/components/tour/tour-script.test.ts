import { describe, expect, it } from "vitest";
import { tourJob } from "./tour-script";
import type { BoardJob } from "../types";

const job = (id: string, over: Partial<BoardJob> = {}): BoardJob => ({
  id,
  title: "Product Designer",
  company: "Acme",
  companySlug: "acme",
  logo: "/logo.webp",
  place: "Remote, US",
  country: "US",
  workplace: "remote",
  level: "senior",
  type: "full_time",
  pay: { min: 120_000, max: 150_000, currency: "USD", unit: "year" } as unknown as BoardJob["pay"],
  postedAt: "2026-12-18T00:00:00.000Z",
  skills: ["Figma", "Prototyping", "User research"],
  isNew: false,
  visa: false,
  ...over,
});

describe("the job the tour opens", () => {
  it("has its pay, workplace, type and level, even when others fit better or show a logo", () => {
    const full = job("full", { title: "Brand Lead", logo: null, skills: [] });
    const gaps = (["pay", "workplace", "type", "level"] as const).map((fact) =>
      job(`no-${fact}`, { [fact]: null }),
    );
    expect(tourJob([...gaps, full])?.id).toBe("full");
  });

  it("is the best fit of equally full ones, and the first of equals", () => {
    const other = job("other", { title: "Accountant" });
    expect(tourJob([other, job("design"), job("design-2")])?.id).toBe("design");
  });

  it("is none in an empty list", () => {
    expect(tourJob([])).toBeNull();
  });
});
