import { describe, expect, it } from "vitest";
import en from "@/i18n/messages/en/interview-email";
import { interviewEmail, interviewEmailReady, type InterviewEmailInput } from "./interview-email";

const input: InterviewEmailInput = {
  kind: "thankYou",
  name: "Sam Lee",
  contact: "Priya",
  company: "Northwind",
  role: "Data Analyst",
  day: "",
  detail: "the new reporting tool.",
};

describe("interviewEmail", () => {
  it("writes a thank-you with the detail, and signs it", () => {
    const { subject, body } = interviewEmail(en.email, input);
    expect(subject).toBe("Thank you: Data Analyst interview");
    expect(body.startsWith("Hi Priya,")).toBe(true);
    expect(body).toContain(
      "about the Data Analyst role at Northwind. I especially enjoyed hearing about the new reporting tool.",
    );
    expect(body.endsWith("Sam Lee")).toBe(true);
    expect(body).not.toMatch(/[{}]|\.\./);
  });

  it("uses the date when given and leaves the detail out of a follow-up", () => {
    const { body } = interviewEmail(en.email, {
      ...input,
      kind: "followUp",
      day: "March 3, 2026",
      contact: "",
    });
    expect(body.startsWith("Hello,")).toBe(true);
    expect(body).toContain("my interview on March 3, 2026 for the Data Analyst role");
    expect(body).not.toContain("reporting tool");
  });

  it("is ready with a name, company and role", () => {
    expect(interviewEmailReady(input)).toBe(true);
    expect(interviewEmailReady({ ...input, company: " " })).toBe(false);
  });
});
