import { describe, expect, it } from "vitest";
import { personFrom } from "@/features/jobs/lib/match/match";
import { OCCUPATIONS } from "@/features/jobs/lib/job-titles";
import { SENIORITIES } from "@/features/jobs/lib/types";
import { closestRows, fitReason, jobFit } from "./fit";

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

describe("the closest rows", () => {
  const wholeSort = (rows: readonly number[], score: (row: number) => number, k: number) => {
    const scores = Float64Array.from(rows, (row) => score(row));
    return Array.from(rows, (_, i) => i)
      .sort((a, b) => scores[b]! - scores[a]! || a - b)
      .slice(0, k)
      .map((i) => rows[i]!);
  };
  let seed = 7;
  const next = () => (seed = (seed * 48_271) % 2_147_483_647);
  const mixed = (n: number) =>
    Array.from({ length: n }, (_, i) => i * 3 + 1)
      .map((row) => [next(), row] as const)
      .sort((a, b) => a[0] - b[0])
      .map(([, row]) => row);

  it("are the first of a whole sort, rows of one score in the order they came", () => {
    const sizes = [0, 3, 5, 6, 900, 2_000];
    for (const n of sizes)
      for (const scores of [1, 2, 7, 5_000])
        for (const k of [1, 5, 40, 400]) {
          const rows = mixed(n);
          const score = (row: number) => ((row * 7_919) % scores) / 4;
          expect([n, scores, k, closestRows(rows, score, k)]).toEqual([
            ...[n, scores, k],
            wholeSort(rows, score, k),
          ]);
        }
  });

  it("take zero of either sign as one score, and sort whole when a score is no number", () => {
    const rows = mixed(300);
    const zeros = (row: number) => (row % 2 === 0 ? -0 : 0);
    expect(closestRows(rows, zeros, 20)).toEqual(rows.slice(0, 20));
    const holes = (row: number) => (row % 11 === 0 ? Number.NaN : row % 5);
    expect(closestRows(rows, holes, 20)).toEqual(wholeSort(rows, holes, 20));
    expect(closestRows(rows, zeros, 0)).toEqual([]);
  });
});
