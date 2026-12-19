import { describe, expect, it } from "vitest";
import { matchFromText } from "./from-text";
import { bandOf, matchScore, scoreParts, type ScoreFacts, type ScoreRow } from "./score";
import { DESIGNER_POST, DESIGNER_RESUME, NURSE_POST } from "./test-fixtures";

const row = (term: string, importance: ScoreRow["importance"], status: ScoreRow["status"]) => ({
  term,
  importance,
  status,
});

const BASE: ScoreFacts = {
  rows: [
    row("Figma", "must", "shown"),
    row("Sketch", "must", "listed"),
    row("SQL", "must", "missing"),
    row("Miro", "must", "missing"),
    row("HTML", "nice", "shown"),
    row("CSS", null, "missing"),
  ],
  sorted: true,
  title: { kind: "noPost" },
  years: null,
  degree: null,
  file: null,
  place: null,
};

const part = (facts: ScoreFacts, key: string) => scoreParts(facts).find((p) => p.key === key)!;

describe("score parts", () => {
  it("gives must-haves 40 points in proportion", () => {
    expect(part(BASE, "must")).toMatchObject({
      got: 20,
      max: 40,
      note: { kind: "skills", found: 2, total: 4, all: false },
    });
  });

  it("puts every skill in the 40 when the post doesn't sort them, and skips nice-to-haves", () => {
    const flat = { ...BASE, sorted: false };
    expect(part(flat, "must")).toMatchObject({ got: 20, note: { total: 6, all: true } });
    expect(part(flat, "nice")).toMatchObject({ got: null, note: { kind: "noNice" } });
  });

  it("counts nice-to-haves and other named skills in the 10", () => {
    expect(part(BASE, "nice")).toMatchObject({ got: 5, max: 10, note: { found: 1, total: 2 } });
  });

  it("gives 15 for found skills shown in a line about work, not only listed", () => {
    expect(part(BASE, "shown")).toMatchObject({ got: 10, note: { shown: 2, found: 3 } });
    const none = { ...BASE, rows: [row("SQL", "must", "missing")] };
    expect(part(none, "shown")).toMatchObject({ got: null, note: { kind: "noneFound" } });
  });

  it("scores the title full, half or nothing, and skips it when it can't be read", () => {
    const judged = (fit: "full" | "partial" | "none") =>
      part({ ...BASE, title: { kind: "judged", post: "Designer", fit, mine: "Designer" } }, "title")
        .got;
    expect([judged("full"), judged("partial"), judged("none")]).toEqual([10, 5, 0]);
    expect(part(BASE, "title").got).toBeNull();
    expect(
      part({ ...BASE, title: { kind: "noResume", post: "Designer" } }, "title").got,
    ).toBeNull();
  });

  it("splits years and degree, and skips what it can't judge", () => {
    const ask = { min: 5, max: null, text: "5+ years" };
    const degree = { level: "bachelor", equivalent: false, text: "" } as const;
    expect(part({ ...BASE, years: { kind: "judged", ask, have: 9 } }, "experience").got).toBe(10);
    expect(part({ ...BASE, years: { kind: "judged", ask, have: 2.5 } }, "experience").got).toBe(5);
    expect(
      part(
        {
          ...BASE,
          years: { kind: "judged", ask, have: 9 },
          degree: { ask: degree, fit: "missing", have: null },
        },
        "experience",
      ).got,
    ).toBe(5);
    // No dates: the years can't be counted, so only the degree counts.
    expect(
      part(
        {
          ...BASE,
          years: { kind: "noDates", ask },
          degree: { ask: degree, fit: "met", have: "master" },
        },
        "experience",
      ).got,
    ).toBe(10);
    expect(part({ ...BASE, years: { kind: "noDates", ask } }, "experience").got).toBeNull();
    expect(
      part(
        { ...BASE, degree: { ask: { ...degree, equivalent: true }, fit: "missing", have: null } },
        "experience",
      ).got,
    ).toBeNull();
    expect(part(BASE, "experience").note).toEqual({ kind: "notAsked" });
  });

  it("scores the file only when one was checked, a warning as half", () => {
    expect(part(BASE, "file")).toMatchObject({ got: null, note: { kind: "pasted" } });
    const file = [
      { id: "columns", status: "pass", fix: null },
      { id: "tables", status: "warn", fix: "Replace tables" },
      { id: "dates", status: "fail", fix: "Add dates" },
      { id: "icons", status: "pass", fix: null },
    ] as const;
    expect(part({ ...BASE, file }, "file")).toMatchObject({
      got: 6,
      note: { passed: 2, total: 4 },
    });
  });

  it("gives the place 5 or nothing", () => {
    expect(
      part({ ...BASE, place: { fit: "same", post: "Berlin", mine: "Berlin" } }, "place").got,
    ).toBe(5);
    expect(
      part({ ...BASE, place: { fit: "remote", post: "Remote", mine: "Lima" } }, "place").got,
    ).toBe(5);
    expect(
      part({ ...BASE, place: { fit: "different", post: "Berlin", mine: "Lima" } }, "place").got,
    ).toBe(0);
    expect(part(BASE, "place").got).toBeNull();
  });
});

describe("matchScore", () => {
  it("scales the parts that apply to 100", () => {
    const score = matchScore(BASE)!;
    // Must 20/40, shown 10/15, nice 5/10: 35 of 65.
    expect(score).toMatchObject({ got: 35, max: 65, score: 54, band: "gaps" });
  });

  it("has no score without a skill to look for", () => {
    expect(matchScore({ ...BASE, rows: [] })).toBeNull();
  });

  it("bands the score", () => {
    expect([bandOf(80), bandOf(79), bandOf(60), bandOf(59)]).toEqual([
      "strong",
      "close",
      "close",
      "gaps",
    ]);
  });

  it("ranks the fixes by the points each adds, worked out by the same model", () => {
    const facts: ScoreFacts = {
      ...BASE,
      title: { kind: "judged", post: "Product Designer", fit: "none", mine: null },
      place: { fit: "different", post: "Berlin", mine: "Lima" },
    };
    const score = matchScore(facts)!;
    expect(score.score).toBe(44);
    // Adding SQL: must 30/40 and shown 11/15, so 46 of 80 is 58, up 14. Place and Sketch tie at +6; the skill came first.
    expect(score.fixes).toEqual([
      { kind: "add", skill: "SQL", points: 14 },
      { kind: "add", skill: "Miro", points: 14 },
      { kind: "add", skill: "CSS", points: 7 },
      { kind: "show", skill: "Sketch", points: 6 },
      { kind: "place", place: "Berlin", points: 6 },
    ]);
    for (const fix of score.fixes) expect(fix.points).toBeGreaterThan(0);
  });

  it("suggests the post's title only for the same kind of job", () => {
    const title = (fit: "partial" | "none") =>
      matchScore({
        ...BASE,
        title: { kind: "judged", post: "Product Designer", fit, mine: "Designer" },
      })!.fixes.some((fix) => fix.kind === "title");
    expect(title("partial")).toBe(true);
    expect(title("none")).toBe(false);
  });

  it("offers a file fix and a missing degree, never years", () => {
    const facts: ScoreFacts = {
      ...BASE,
      rows: [row("Figma", "must", "shown")],
      years: { kind: "judged", ask: { min: 5, max: null, text: "5+ years" }, have: 2 },
      degree: {
        ask: { level: "bachelor", equivalent: false, text: "" },
        fit: "missing",
        have: null,
      },
      file: [{ id: "columns", status: "fail", fix: "Switch to a single-column layout." }],
    };
    const kinds = matchScore(facts)!.fixes.map((fix) => fix.kind);
    expect(kinds).toEqual(["file", "degree"]);
  });
});

describe("the score from text", () => {
  const now = Date.UTC(2026, 11, 17);

  it("scores the sample designer against the designer post", () => {
    const { score } = matchFromText(DESIGNER_RESUME, DESIGNER_POST, { now });
    expect(score).toMatchObject({ score: 84, band: "strong", got: 71, max: 85 });
    expect(score!.parts.map((p) => [p.key, p.got])).toEqual([
      ["must", 32],
      ["shown", 13],
      ["nice", 6],
      ["title", 10],
      ["experience", 10],
      ["file", null],
      ["place", null],
    ]);
    expect(score!.fixes[0]).toEqual({ kind: "add", skill: "User research", points: 9 });
  });

  it("reads the job's title and place from the link, and the file's checks", () => {
    const { score } = matchFromText(DESIGNER_RESUME, DESIGNER_POST, {
      now,
      job: { title: "Product Designer", location: "Toronto, Canada" },
      file: {
        checks: [
          {
            id: "columns",
            status: "fail",
            title: "",
            detail: "",
            fix: "Switch to a single-column layout.",
          },
          { id: "length", status: "fail", title: "", detail: "", fix: "Trim" },
        ],
      },
    });
    const parts = Object.fromEntries(score!.parts.map((p) => [p.key, p.got]));
    expect(parts).toMatchObject({ file: 0, place: 5 });
    expect(
      score!.fixes.some((fix) => fix.kind === "file" && fix.text.includes("single-column")),
    ).toBe(true);
  });

  it("skips the degree a post only prefers", () => {
    const { score } = matchFromText(DESIGNER_RESUME, NURSE_POST, { now });
    const experience = score!.parts.find((p) => p.key === "experience")!;
    expect(experience.note).toMatchObject({ kind: "experience", degree: null });
  });

  it("can't count years from a resume without dates", () => {
    const undated = DESIGNER_RESUME.replace(/, (?:Jan 2021 - Present|2018 - 2020)/g, "");
    const { score } = matchFromText(undated, DESIGNER_POST, { now });
    expect(score!.parts.find((p) => p.key === "experience")).toMatchObject({
      got: null,
      note: { years: { kind: "noDates" } },
    });
  });
});
