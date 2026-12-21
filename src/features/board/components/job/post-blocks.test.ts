import { describe, expect, it } from "vitest";
import { postBlocks } from "./post-blocks";

describe("postBlocks", () => {
  it("reads headings, lists and paragraphs", () => {
    expect(
      postBlocks(
        "About us\n\nWe make rockets.\nThey fly.\n\nWhat you'll do:\n- Build them\n- Test them\n\n• Ship them",
      ),
    ).toEqual([
      { kind: "head", text: "About us" },
      { kind: "text", text: "We make rockets.\nThey fly." },
      { kind: "head", text: "What you'll do" },
      { kind: "list", items: ["Build them", "Test them", "Ship them"] },
    ]);
  });
  it("keeps every word, and leaves a short last line or a sum of money as text", () => {
    expect(postBlocks("We pay well.\n\n$90,000 - $120,000\n\nApply now")).toEqual([
      { kind: "text", text: "We pay well." },
      { kind: "text", text: "$90,000 - $120,000" },
      { kind: "text", text: "Apply now" },
    ]);
    expect(postBlocks("  ")).toEqual([]);
  });
});
