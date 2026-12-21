import { describe, expect, it } from "vitest";
import { personFrom } from "@/features/jobs/lib/feed/match";
import { OCCUPATIONS } from "@/features/jobs/lib/feed/occupations";
import { SENIORITIES } from "@/features/jobs/lib/feed/types";
import { fitReason, jobFit } from "./fit";

const person = personFrom(
  { skills: ["Python", "SQL", "Tableau", "Excel"], titles: ["Data Analyst"], years: 4 },
  { family: null, level: "mid", occupation: null },
  OCCUPATIONS,
);
const mid = SENIORITIES.indexOf("mid");
const one = () => 1;

describe("board fit", () => {
  it("says how many skills match and which are missing", () => {
    expect(fitReason(["python", "sql"], ["python", "sql", "r", "looker", "dbt"], "")).toBe(
      "Matches 2 of 5 skills; missing r, looker and 1 more",
    );
    expect(fitReason(["sql"], ["sql"], "")).toBe("Matches 1 of 1 skill");
    expect(fitReason([], [], "Same kind of role.")).toBe("Same kind of role.");
  });

  it("scores the same role with the same skills above another role", () => {
    const analyst = jobFit(
      person,
      { title: "Data Analyst" },
      {
        id: "a",
        title: "Data Analyst",
        keywords: ["Python", "SQL", "Tableau"],
        level: mid,
        minYears: 0,
      },
      one,
    );
    const nurse = jobFit(
      person,
      { title: "Data Analyst" },
      { id: "b", title: "Registered Nurse", keywords: ["patient care"], level: mid, minYears: 0 },
      one,
    );
    expect(analyst.score).toBeGreaterThan(70);
    expect(analyst.reason).toBe("Matches 3 of 3 skills");
    expect(nurse.score).toBeLessThan(analyst.score);
    expect(nurse.score).toBeLessThanOrEqual(30);
    for (const fit of [analyst, nurse]) {
      expect(fit.score).toBeGreaterThanOrEqual(0);
      expect(fit.score).toBeLessThanOrEqual(100);
    }
  });

  it("marks a big step up in level", () => {
    const fit = jobFit(
      person,
      { title: "Data Analyst" },
      {
        id: "c",
        title: "Director of Data Analytics",
        keywords: ["SQL"],
        level: SENIORITIES.indexOf("director"),
        minYears: 12,
      },
      one,
    );
    expect(fit.notes.length).toBeGreaterThan(0);
  });
});
