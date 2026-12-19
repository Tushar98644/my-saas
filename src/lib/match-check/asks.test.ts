import { describe, expect, it } from "vitest";
import {
  degreeAsked,
  degreeFit,
  parseDegreeAsk,
  parseYearsAsk,
  resumeDegree,
  yearsAsked,
} from "./asks";

describe("parseYearsAsk", () => {
  it("reads a plain ask, a range and its lower bound", () => {
    expect(parseYearsAsk("5+ years of experience building backend systems")).toEqual({
      min: 5,
      max: null,
      text: "5+ years",
    });
    expect(parseYearsAsk("5-7 years in product design")).toEqual({
      min: 5,
      max: 7,
      text: "5-7 years",
    });
    expect(parseYearsAsk("3 to 5 yrs experience")).toMatchObject({ min: 3, max: 5 });
  });

  it("reads words and the number in brackets", () => {
    expect(parseYearsAsk("At least two years in a support role")).toEqual({
      min: 2,
      max: null,
      text: "At least two years",
    });
    expect(parseYearsAsk("Two (2) years of related experience")).toMatchObject({ min: 2 });
    expect(parseYearsAsk("3 or more years of experience")).toMatchObject({ min: 3 });
    expect(parseYearsAsk("Minimum of 4 years' experience")).toMatchObject({ min: 4 });
  });

  it("ignores ages, history and the company's own years", () => {
    expect(parseYearsAsk("Must be 18 years old")).toBeNull();
    expect(parseYearsAsk("We've been around for 10 years")).toBeNull();
    expect(parseYearsAsk("Our 20 years of experience serving clients")).toBeNull();
    expect(parseYearsAsk("Fluent in Python")).toBeNull();
  });

  it("takes the largest ask in a post as the overall one", () => {
    expect(
      yearsAsked(["2+ years with Kubernetes", "5+ years of experience overall"]),
    ).toMatchObject({
      min: 5,
    });
    expect(yearsAsked(["Fluent English"])).toBeNull();
  });
});

describe("parseDegreeAsk", () => {
  it("reads the level, the lowest when several are named", () => {
    expect(parseDegreeAsk("Bachelor's degree in Computer Science")).toMatchObject({
      level: "bachelor",
      equivalent: false,
    });
    expect(parseDegreeAsk("BS/BA in a related field")).toMatchObject({ level: "bachelor" });
    expect(parseDegreeAsk("BS or MS in Statistics")).toMatchObject({ level: "bachelor" });
    expect(parseDegreeAsk("Master's or PhD in Physics")).toMatchObject({ level: "master" });
    expect(parseDegreeAsk("PhD in machine learning")).toMatchObject({ level: "doctorate" });
    expect(parseDegreeAsk("A degree in design")).toMatchObject({ level: "any" });
  });

  it("notes when equivalent experience will do", () => {
    expect(parseDegreeAsk("Bachelor's degree or equivalent practical experience")).toMatchObject({
      level: "bachelor",
      equivalent: true,
    });
    expect(parseDegreeAsk("BA/BS or equivalent experience")).toMatchObject({ equivalent: true });
  });

  it("leaves out preferred degrees and words that aren't one", () => {
    expect(parseDegreeAsk("Bachelor of Science in Nursing (BSN) preferred")).toBeNull();
    expect(parseDegreeAsk("A high degree of autonomy")).toBeNull();
    expect(parseDegreeAsk("A 360-degree view of the customer")).toBeNull();
    expect(parseDegreeAsk("Advanced MS Office skills")).toBeNull();
    expect(parseDegreeAsk("High school diploma or GED")).toBeNull();
  });

  it("keeps the lowest degree across the post", () => {
    expect(degreeAsked(["Master's degree in Finance", "Bachelor's degree required"])).toMatchObject(
      {
        level: "bachelor",
      },
    );
  });
});

describe("resumeDegree and degreeFit", () => {
  it("reads short forms in degree fields and long forms anywhere", () => {
    expect(resumeDegree(["B.S."])).toBe("bachelor");
    expect(resumeDegree(["MA"])).toBe("master");
    expect(resumeDegree(["Bachelor of Science", "MBA"])).toBe("master");
    expect(resumeDegree(["Diploma in Design"])).toBe("any");
    expect(resumeDegree([], "MBA, Wharton, 2018")).toBe("master");
    // "MA" in a place line is Massachusetts, not a master's.
    expect(resumeDegree([], "Boston, MA")).toBeNull();
  });

  it("compares a degree with the ask", () => {
    const bachelor = { level: "bachelor", equivalent: false, text: "" } as const;
    expect(degreeFit(bachelor, "master")).toBe("met");
    expect(degreeFit(bachelor, "associate")).toBe("missing");
    expect(degreeFit(bachelor, null)).toBe("missing");
    expect(degreeFit(bachelor, "any")).toBe("unclear");
    expect(degreeFit({ ...bachelor, level: "any" }, "any")).toBe("met");
  });
});
