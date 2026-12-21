import { describe, expect, it } from "vitest";
import { familyCode, packOccupation } from "@/features/jobs/lib/feed/codes";
import { ROLE_FAMILIES } from "@/features/jobs/lib/feed/types";
import { kindOf } from "./kind-of";
import { kindCode, KIND_LABELS, WORK_KINDS } from "./kinds";

const kind = (code: string | null, family: Parameters<typeof familyCode>[0] = null) =>
  WORK_KINDS[kindOf(packOccupation(code), familyCode(family)) - 1] ?? null;

describe("kinds of work", () => {
  it("names hands-on work from the occupation", () => {
    expect(
      [
        "29-1141.00", // registered nurses
        "31-1122.00", // personal care aides
        "25-2021.00", // elementary school teachers
        "47-2111.00", // electricians
        "49-3023.00", // car mechanics
        "51-4121.00", // welders
        "53-3032.00", // truck drivers
        "41-2011.00", // cashiers
        "35-2014.00", // restaurant cooks
        "37-2011.00", // cleaners
        "33-9032.00", // security guards
        "45-2092.00", // farm workers
      ].map((code) => kind(code)),
    ).toEqual([
      "healthcare",
      "care",
      "education",
      "trades",
      "trades",
      "factory",
      "driving",
      "retail",
      "food",
      "cleaning",
      "security",
      "farming",
    ]);
  });

  it("lets the occupation correct a title's words, and keeps office kinds otherwise", () => {
    expect(kind("17-2071.00")).toBe("hardware");
    expect(kind("17-2199.00", "engineering")).toBe("engineering");
    expect(kind("11-9111.00", "operations")).toBe("operations");
    expect(kind("43-6014.00", "operations")).toBe("office");
    expect(kind("41-2031.00", "sales")).toBe("retail");
    expect(kind("15-1252.00", "engineering")).toBe("engineering");
    expect(kind("13-2011.00", "finance")).toBe("finance");
    expect(kind(null, "design")).toBe("design");
    expect(kind(null)).toBeNull();
  });

  it("falls back to the occupation's own kind, then to office, media or business", () => {
    expect(kind("13-2011.00")).toBe("finance");
    expect(kind("43-6014.00")).toBe("office");
    expect(kind("27-3023.00")).toBe("media");
    expect(kind("11-3013.00")).toBe("business"); // facilities managers
  });

  it("shares the matcher's codes, fits 32 bits and has a name for each", () => {
    for (const family of ROLE_FAMILIES) expect(kindCode(family)).toBe(familyCode(family));
    expect(WORK_KINDS.length).toBeLessThan(31);
    expect(new Set(Object.values(KIND_LABELS)).size).toBe(WORK_KINDS.length);
  });
});
