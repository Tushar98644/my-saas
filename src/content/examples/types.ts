import type { ResumeInput } from "./build";

type ExampleLine = { weak: string; strong: string };

type ExampleSkills = { label: string; items: readonly string[] };

type ExampleNote = { title: string; text: string };

type ExampleQuestion = { question: string; answer: string };

export type RoleExample = {
  slug: string;
  role: string;
  occupation: string;
  titles: readonly string[];
  updated: string;
  card: string;
  description: string;
  intro: string;
  person: string;
  resume: ResumeInput;
  lines: readonly ExampleLine[];
  skills: readonly ExampleSkills[];
  tips: readonly ExampleNote[];
  mistakes: readonly ExampleNote[];
  faq: readonly ExampleQuestion[];
  related: readonly string[];
};
