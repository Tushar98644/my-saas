import type { Resume } from "@/features/resume/lib/schema";
import { buildResume } from "./build";
import english from "@/data/resume-examples/en.json";
import type { RoleExample } from "./types";

export type { RoleExample } from "./types";

// A new role is one entry in en.json and its words in the four translations beside it (es, pt-BR, fr, de, by slug);
// examples.test.ts holds them all to the same bar.
export const ROLE_EXAMPLES = english as unknown as readonly RoleExample[];

export function exampleBySlug(slug: string): RoleExample | undefined {
  return ROLE_EXAMPLES.find((example) => example.slug === slug);
}

export function exampleResume(example: RoleExample, now = Date.now()): Resume {
  return buildResume(example.resume, now);
}

export function relatedExamples(example: RoleExample): RoleExample[] {
  return example.related.flatMap((slug) => exampleBySlug(slug) ?? []);
}

export function latestExampleUpdate(): string {
  return (
    ROLE_EXAMPLES.map((example) => example.updated)
      .sort()
      .at(-1) ?? ""
  );
}
