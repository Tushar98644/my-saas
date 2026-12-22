import { describe, expect, it } from "vitest";
import { linesToCheck } from "./line-rows";

describe("linesToCheck", () => {
  it("leaves out markers, blank lines and lines without a word", () => {
    expect(linesToCheck("• Built a tool\n\n???\n\u{1F680}\u{1F680}\n- 40 клиентов\n---")).toEqual([
      "Built a tool",
      "40 клиентов",
    ]);
  });
});
