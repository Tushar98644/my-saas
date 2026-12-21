import { describe, expect, it } from "vitest";
import type { Writing } from "@/features/letters/lib/schema";
import { EN, FORMAT_EN } from "@/features/dashboard/components/messages-testing";
import { hubLetters, hubTally } from "./hub-letters";

function writing(id: string, patch: Partial<Writing>): Writing {
  return {
    id,
    kind: "letter",
    resumeId: "base",
    resumeTitle: "",
    company: "Acme",
    role: "Engineer",
    jobUrl: "",
    text: "Dear Acme,",
    warnings: [],
    demo: false,
    applicationId: "app-1",
    createdAt: 1,
    updatedAt: 1,
    ...patch,
  };
}

describe("an application's letters", () => {
  it("lists letters newest first and counts them", () => {
    const letters = hubLetters(
      [writing("w1", { createdAt: 1 }), writing("w2", { text: "Hello Acme,", createdAt: 3 })],
      null,
      "",
    );
    expect(letters.map((letter) => letter.key)).toEqual(["w2", "w1"]);
    expect(hubTally(letters, EN.applications, FORMAT_EN)).toBe("2 letters");
    expect(hubTally([], EN.applications, FORMAT_EN)).toBe("");
  });
});
