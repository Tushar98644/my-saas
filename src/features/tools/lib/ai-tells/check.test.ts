import { describe, expect, it } from "vitest";
import { aiTellCount, checkAiTells } from "./check";

const dashes = (text: string) => checkAiTells(text, "en").dashes;
const tails = (text: string) => checkAiTells(text, "en").tails.map((tail) => tail.text);

describe("checkAiTells", () => {
  it("counts dashes between words, not the ones in date ranges", () => {
    expect(
      dashes("Jan 2021 – Present\nMar 2018 – Dec 2020\n2013 – 2017\n2019 — 2021, 2021—2023"),
    ).toBe(0);
    expect(
      dashes("A robust — and seamless — migration\nAudit – meticulous\nCut 30% — a record"),
    ).toBe(4);
  });

  it("quotes a tacked-on result up to the end of its sentence", () => {
    expect(tails("Led reviews, driving impactful decisions. Then I moved to Dallas.")).toEqual([
      "driving impactful decisions",
    ]);
    expect(tails("Rebuilt pricing, driving 3.5% growth.")).toEqual(["driving 3.5% growth"]);
    expect(checkAiTells("Prozess erneuert, wodurch z. B. die Kosten sanken", "de").tails).toEqual([
      { line: 1, text: "wodurch z. B. die Kosten sanken" },
    ]);
  });

  it("shows words in small letters, German nouns with their capital", () => {
    const words = checkAiTells("Nahtlose Abläufe mit MEHRWERT\nMehrwert geschaffen", "de").words;
    expect(words).toEqual([
      { word: "Mehrwert", count: 2, lines: [1, 2] },
      { word: "nahtlose", count: 1, lines: [1] },
    ]);
  });

  it("counts every word and every tacked-on result it lists", () => {
    const check = checkAiTells("Leveraged SQL, driving growth\nCut costs, ensuring quality", "en");
    expect(aiTellCount(check)).toBe(3);
  });
});
