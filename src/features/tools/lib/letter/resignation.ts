import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";

// Builds a resignation letter from fixed, translated sentences, so it runs in the browser with no AI and no account.
export const RESIGNATION_REASONS = [
  "none",
  "newJob",
  "growth",
  "relocation",
  "personal",
  "study",
] as const;
export type ResignationReason = (typeof RESIGNATION_REASONS)[number];

export const RESIGNATION_TONES = ["formal", "warm"] as const;
export type ResignationTone = (typeof RESIGNATION_TONES)[number];

export type ResignationInput = {
  name: string;
  manager: string;
  company: string;
  role: string;
  // Already written out in the reader's language, e.g. "19 December 2026".
  lastDay: string;
  reason: ResignationReason;
  tone: ResignationTone;
  help: boolean;
  // Leaving straight away, so there is no last day to name.
  immediate?: boolean;
};

export type ResignationWords = Messages["resignationLetter"]["letter"];

export type ResignationLetter = { subject: string; body: string };

export function resignationReady(input: ResignationInput): boolean {
  const needed = [
    input.name,
    input.company,
    input.role,
    ...(input.immediate ? [] : [input.lastDay]),
  ];
  return needed.every((value) => value.trim());
}

export function resignationLetter(
  words: ResignationWords,
  input: ResignationInput,
): ResignationLetter {
  const values = {
    name: input.name.trim(),
    manager: input.manager.trim(),
    company: input.company.trim(),
    role: input.role.trim(),
    lastDay: input.lastDay,
  };
  const tone = words[input.tone];
  const greeting = values.manager ? tone.greeting : tone.greetingNoName;
  const reason = input.reason === "none" ? "" : words.reasons[input.reason];
  const paragraphs = [
    fmt(greeting, values),
    fmt(input.immediate ? words.noticeNow : words.notice, values),
    [reason, fmt(tone.thanks, values)].filter(Boolean).join(" "),
    input.help ? words.help : "",
    tone.close,
    `${tone.signOff}\n${values.name}`,
  ].filter(Boolean);
  return { subject: fmt(words.subject, values), body: paragraphs.join("\n\n") };
}
