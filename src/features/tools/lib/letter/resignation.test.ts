import { describe, expect, it } from "vitest";
import en from "@/i18n/messages/en/resignation-letter";
import { resignationLetter, resignationReady, type ResignationInput } from "./resignation";

const input: ResignationInput = {
  name: "Sam Lee",
  manager: "Priya",
  company: "Northwind",
  role: "Data Analyst",
  lastDay: "December 19, 2026",
  reason: "newJob",
  tone: "formal",
  help: true,
};

describe("resignationLetter", () => {
  it("names the role, company and last day, and signs with the name", () => {
    const { subject, body } = resignationLetter(en.letter, input);
    expect(subject).toBe("Resignation: Sam Lee, Data Analyst");
    expect(body.startsWith("Dear Priya,")).toBe(true);
    expect(body).toContain("Data Analyst at Northwind");
    expect(body).toContain("December 19, 2026");
    expect(body).toContain(en.letter.reasons.newJob);
    expect(body).toContain(en.letter.help);
    expect(body.endsWith("Sam Lee")).toBe(true);
    expect(body).not.toMatch(/[{}]/);
  });

  it("leaves out the reason, the hand-over offer and the manager's name when not given", () => {
    const { body } = resignationLetter(en.letter, {
      ...input,
      manager: " ",
      reason: "none",
      help: false,
      tone: "warm",
    });
    expect(body.startsWith(en.letter.warm.greetingNoName)).toBe(true);
    expect(body).not.toContain(en.letter.help);
    for (const reason of Object.values(en.letter.reasons)) expect(body).not.toContain(reason);
    expect(body).not.toMatch(/[{}]|\n\n\n/);
  });

  it("leaves straight away without a last day when asked", () => {
    const now = { ...input, lastDay: "", immediate: true };
    expect(resignationReady(now)).toBe(true);
    const { body } = resignationLetter(en.letter, now);
    expect(body).toContain(
      en.letter.noticeNow.replace("{role}", "Data Analyst").replace("{company}", "Northwind"),
    );
  });

  it("is ready only with a name, company, role and last day", () => {
    expect(resignationReady(input)).toBe(true);
    expect(resignationReady({ ...input, role: "" })).toBe(false);
    expect(resignationReady({ ...input, manager: "" })).toBe(true);
  });
});
