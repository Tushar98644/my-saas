import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";

// Builds a thank-you, follow-up or check-in email from fixed, translated sentences, in the browser with no AI.
export const INTERVIEW_EMAILS = ["thankYou", "followUp", "checkIn"] as const;
export type InterviewEmailKind = (typeof INTERVIEW_EMAILS)[number];

export type InterviewEmailInput = {
  kind: InterviewEmailKind;
  name: string;
  contact: string;
  company: string;
  role: string;
  // Already written out in the reader's language; empty when not given.
  day: string;
  detail: string;
};

export type InterviewEmailWords = Messages["interviewEmail"]["email"];

export function interviewEmailReady(input: InterviewEmailInput): boolean {
  return [input.name, input.company, input.role].every((value) => value.trim());
}

export function interviewEmail(
  words: InterviewEmailWords,
  input: InterviewEmailInput,
): { subject: string; body: string } {
  const values = {
    name: input.name.trim(),
    contact: input.contact.trim(),
    company: input.company.trim(),
    role: input.role.trim(),
    day: input.day,
    detail: input.detail.trim().replace(/[.!]+$/, ""),
  };
  const kind = words[input.kind];
  const opening = values.day ? kind.withDay : kind.noDay;
  const detail =
    input.kind === "thankYou" && values.detail ? fmt(words.thankYou.detail, values) : "";
  const paragraphs = [
    values.contact ? fmt(words.greeting, values) : words.greetingNoName,
    [fmt(opening, values), detail].filter(Boolean).join(" "),
    kind.middle,
    words.thanks,
    `${words.signOff}\n${values.name}`,
  ];
  return { subject: fmt(kind.subject, values), body: paragraphs.join("\n\n") };
}
