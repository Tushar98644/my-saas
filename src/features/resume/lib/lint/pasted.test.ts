import { describe, expect, it } from "vitest";
import { pastedLines } from "./pasted";

describe("pastedLines", () => {
  it("reads one line per line, without list markers or blank lines", () => {
    const text =
      "• Built the app\n\n- Led 4 people\r\n* Cut costs 20%\n1. Shipped v2\n(a) Ran tests\n   \n–Wrote docs";
    expect(pastedLines(text)).toEqual([
      "Built the app",
      "Led 4 people",
      "Cut costs 20%",
      "Shipped v2",
      "Ran tests",
      "Wrote docs",
    ]);
  });

  it("keeps numbers and abbreviations that only look like markers", () => {
    expect(pastedLines("3.5x faster builds\ne.g. tools\n2023 launch")).toEqual([
      "3.5x faster builds",
      "e.g. tools",
      "2023 launch",
    ]);
  });

  it("reads nothing from blank text", () => {
    expect(pastedLines(" \n\t\n")).toEqual([]);
  });
});
