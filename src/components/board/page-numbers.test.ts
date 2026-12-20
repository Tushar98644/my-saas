import { describe, expect, it } from "vitest";
import { pageNumbers } from "./page-numbers";

describe("the numbers under a list", () => {
  it("shows the first page, the last and those around the open one", () => {
    expect(pageNumbers(1, 500)).toEqual([1, 2, 3, 4, 5, "after", 500]);
    expect(pageNumbers(250, 500)).toEqual([1, "before", 249, 250, 251, "after", 500]);
    expect(pageNumbers(500, 500)).toEqual([1, "before", 496, 497, 498, 499, 500]);
  });

  it("has every page when there are few", () => {
    for (let pages = 1; pages <= 6; pages++)
      for (let page = 1; page <= pages; page++)
        expect(pageNumbers(page, pages)).toEqual(Array.from({ length: pages }, (_, i) => i + 1));
  });

  it("holds the open page once, in order, and never a gap where one number would do", () => {
    for (const pages of [7, 8, 9, 40])
      for (let page = 1; page <= pages; page++) {
        const shown = pageNumbers(page, pages);
        const numbers = shown.filter((each) => typeof each === "number");
        expect(numbers).toEqual([...new Set(numbers)].sort((a, b) => a - b));
        expect(numbers).toContain(page);
        expect(shown.length).toBeLessThanOrEqual(8);
        shown.forEach((each, i) => {
          if (typeof each === "number") return;
          expect((shown[i + 1] as number) - (shown[i - 1] as number)).toBeGreaterThan(2);
        });
      }
  });
});
