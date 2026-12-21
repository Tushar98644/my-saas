import { describe, expect, it } from "vitest";
import { pinsForJobs } from "./map";

describe("pinsForJobs", () => {
  it("pins each job's city once per company and skips jobs with no city", () => {
    const pins = pinsForJobs([
      { company: "Acme", location: "Berlin, Germany", employer: null },
      { company: "Acme", location: "Berlin, Germany", employer: null },
      { company: "Globex", location: "Austin, TX", employer: null },
      { company: "Nowhere Inc", location: "Remote", employer: null },
    ]);
    expect(pins).toHaveLength(2);
    const acme = pins.find((pin) => pin.name === "Acme");
    expect(acme?.city.name).toBe("Berlin");
    expect(acme?.roles).toBe(2);
    expect(pins.find((pin) => pin.name === "Globex")?.city.country).toBe("US");
  });
});
