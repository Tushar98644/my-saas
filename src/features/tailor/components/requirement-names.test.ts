import { describe, expect, it } from "vitest";
import { nameOf } from "./requirement-names";

describe("a requirement's name on its chip", () => {
  const text = "Strong positioning and messaging skills, shown through launches you led";

  it("is the skill it names, then its short name", () => {
    expect(nameOf({ text, terms: ["Salesforce", "SFDC"], label: "CRM" })).toBe("Salesforce");
    expect(nameOf({ text, terms: [], label: "Positioning" })).toBe("Positioning");
  });

  it("is never a whole sentence, even in results saved before short names", () => {
    expect(nameOf({ text, terms: [] })).toBe("Strong positioning and messaging…");
    expect(nameOf({ text: "Team lead (3 or more people)", terms: [] })).toBe("Team lead");
  });
});
