import { describe, expect, it } from "vitest";
import { aiTellCount, checkAiTells } from "./check";

describe("checkAiTells", () => {
  it("finds AI-favoured words by stem, with their lines", () => {
    const check = checkAiTells(
      "Spearheaded a robust migration\nLeveraged data — and leveraging more — to elevate sales",
      "en",
    );
    const words = Object.fromEntries(check.words.map((hit) => [hit.word, hit]));
    expect(words.spearheaded?.lines).toEqual([1]);
    expect(words.robust?.count).toBe(1);
    expect(words.leveraged?.lines).toEqual([2]);
    expect(words.leveraging?.lines).toEqual([2]);
    expect(words.elevate).toBeDefined();
    expect(check.dashes).toBe(2);
  });

  it("flags lines that end in a tacked-on result, but not the word alone", () => {
    const check = checkAiTells(
      "Rebuilt the billing flow, ensuring seamless payments\nEnsuring tests pass before release",
      "en",
    );
    expect(check.tails).toEqual([1]);
  });

  it("doesn't match inside other words, and passes plain lines", () => {
    const check = checkAiTells(
      "Cut cloud costs 30% by moving batch jobs to spot instances\nAdaptive design",
      "en",
    );
    expect(check.words).toEqual([]);
    expect(aiTellCount(check)).toBe(0);
    expect(check.lines).toBe(2);
  });

  it("reads each language's own words", () => {
    expect(
      checkAiTells("Impulsé una migración robusta, garantizando la calidad", "es").tails,
    ).toEqual([1]);
    expect(
      checkAiTells("Nahtlose Integration vorangetrieben", "de").words.map((hit) => hit.word),
    ).toEqual(["nahtlose", "vorangetrieben"]);
  });
});
