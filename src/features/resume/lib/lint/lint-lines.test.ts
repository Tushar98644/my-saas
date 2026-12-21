import { describe, expect, it } from "vitest";
import { lintBullet, lintLines } from "./bullets";

const ids = (lines: string[], context?: Parameters<typeof lintLines>[1]) =>
  lintLines(lines, context).map((issues) => issues.map((issue) => issue.id));

describe("lintLines", () => {
  it("gives each line the issues lintBullet finds in it", () => {
    const lines = [
      "Responsible for the company blog",
      "The database was migrated to PostgreSQL",
      "Cut checkout errors 38% by rewriting the payment retry logic",
    ];
    expect(lintLines(lines)).toEqual(lines.map((line) => lintBullet(line)));
    expect(ids(lines)[2]).toEqual([]);
  });

  it("flags repeated lines and full stops that don't match the others", () => {
    const strong = "Cut checkout errors 38% by rewriting the payment retry logic";
    const led = "Led a team of 6 engineers to ship the mobile app in 4 months.";
    expect(ids([strong, `${strong}.`, led])).toEqual([
      ["duplicate", "punctuation"],
      ["duplicate"],
      [],
    ]);
  });

  it("checks tense only for a job that has ended", () => {
    const line = "Build internal tools for the support team that cut ticket time 30%";
    expect(ids([line])).toEqual([[]]);
    expect(ids([line], { kind: "work", ended: true })).toEqual([["tense"]]);
  });

  it("reads another language with its own words", () => {
    expect(
      ids(["Responsible for the company blog"], { kind: "work", lang: "es" })[0],
    ).not.toContain("duty");
    expect(ids(["Responsable del blog de la empresa"], { kind: "work", lang: "es" })).toEqual([
      ["duty"],
    ]);
  });

  it("reads no lines as no issues", () => {
    expect(lintLines([])).toEqual([]);
  });
});
