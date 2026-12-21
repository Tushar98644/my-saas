import { describe, expect, it } from "vitest";
import { formatFor } from "@/i18n/intl";
import dePages from "@/i18n/messages/de/pages.json";
import type { MatchCheckMessages } from "./copy";
import { fixText, partLabel, partNote, scoreLabel } from "./score-copy";

const german = dePages.matchCheck;

// The site loads each language's words typed as English's; the file itself is typed loosely.
const matchCheckDe = german as unknown as MatchCheckMessages;
const ask = { min: 5, max: null, text: "5+ years" };
const bachelor = { level: "bachelor", equivalent: false, text: "" } as const;

describe("score copy", () => {
  it("says why each part got its points", () => {
    expect(
      partNote({
        kind: "experience",
        years: { kind: "judged", ask, have: 3.46 },
        degree: { ask: bachelor, fit: "met", have: "master" },
      }),
    ).toBe(
      "Asks for 5+ years; your dated jobs add up to about 3.5 years. Asks for a bachelor's degree; your resume shows a master's degree",
    );
    expect(partNote({ kind: "experience", years: { kind: "noDates", ask }, degree: null })).toBe(
      "Asks for 5+ years; couldn't count yours, as your jobs have no dates",
    );
    expect(
      partNote({
        kind: "experience",
        years: null,
        degree: { ask: { ...bachelor, equivalent: true }, fit: "missing", have: null },
      }),
    ).toBe("Asks for a bachelor's degree or equivalent experience, so it isn't scored");
    expect(
      partNote({ kind: "title", fit: "partial", post: "Backend Engineer", mine: "Engineer" }),
    ).toBe("“Engineer” in your resume is close to “Backend Engineer”");
    expect(partNote({ kind: "place", fit: "different", post: "Berlin", mine: "Lima" })).toBe(
      "The post says “Berlin”; your resume says “Lima”",
    );
    expect(partNote({ kind: "noPlace" })).toBe("The post or your resume doesn't say where");
  });

  it("names the skills part for a post that doesn't sort its skills", () => {
    const part = { key: "must", max: 40, got: 20 } as const;
    expect(partLabel({ ...part, note: { kind: "skills", found: 1, total: 2, all: true } })).toBe(
      "Skills the post names",
    );
    expect(partLabel({ ...part, note: { kind: "skills", found: 1, total: 2, all: false } })).toBe(
      "Must-have skills",
    );
  });

  it("words each fix", () => {
    expect(fixText({ kind: "show", skill: "Go", points: 3 })).toBe(
      "Show Go in a line about your work, not only in a list",
    );
    expect(fixText({ kind: "degree", level: "bachelor", points: 5 })).toBe(
      "Add your degree under Education, if you have a bachelor's degree",
    );
    expect(fixText({ kind: "file", text: "Switch to a single-column layout.", points: 2 })).toBe(
      "Switch to a single-column layout.",
    );
  });

  it("speaks the reader's language", () => {
    const de = formatFor("de");
    expect(scoreLabel({ score: 72, band: "close" }, matchCheckDe, de)).toBe(
      "Match-Punktzahl: 72 von 100. Fast: geh die Liste unten durch",
    );
    expect(
      partNote(
        { kind: "experience", years: { kind: "judged", ask, have: 2.5 }, degree: null },
        matchCheckDe,
        de,
      ),
    ).toBe("Verlangt 5+ years; deine datierten Stellen ergeben etwa 2,5 Jahre");
  });
});
