import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { issueText, type LintMessages } from "@/features/resume/lib/lint/i18n";
import { pastedLines } from "@/features/resume/lib/lint/pasted";
import type { LintIssue, LintIssueId } from "@/features/resume/lib/lint/types";
import type { ExamplePair } from "./example-pairs";

export type LinkedPair = Omit<ExamplePair, "slug"> & { href: string };

export type RowWords = {
  lint: Pick<LintMessages, "quote" | "issues">;
  // Why each flag matters, from the lint namespace's help.
  why: Readonly<Record<LintIssueId, string>>;
  labels: Messages["studioEditor"]["chips"];
  locale: Locale;
  pairs: Partial<Record<LintIssueId, LinkedPair>>;
};

// A line and what the check says about it, in the reader's language.
export type LineRow = {
  line: string;
  flags: { id: LintIssueId; high: boolean; label: string; text: string; why?: string }[];
  pair?: LinkedPair;
};

// The pasted lines that hold a word: there is nothing to say about "???".
export function linesToCheck(text: string): string[] {
  return pastedLines(text).filter((line) => /[\p{L}\p{N}]/u.test(line));
}

// Flags whose own text already says why they matter.
const SAID: ReadonlySet<LintIssueId> = new Set([
  "duty",
  "first-person",
  "passive",
  "stock-phrase",
  "tense",
  "too-long",
  "too-short",
] satisfies LintIssueId[]);

// Why a flag matters and an example of a stronger line come once, at the first line they answer.
export function lineRows(
  lines: readonly string[],
  results: readonly (readonly LintIssue[])[],
  { lint, why, labels, locale, pairs }: RowWords,
): LineRow[] {
  const explained = new Set<LintIssueId>();
  const paired = new Set<LintIssueId>();
  return lines.map((line, index) => {
    const issues = results[index] ?? [];
    const flags = issues.map((issue) => {
      const first = !explained.has(issue.id);
      explained.add(issue.id);
      return {
        id: issue.id,
        high: issue.severity === "high",
        label: labels[issue.id],
        text: issueText(issue, lint, locale),
        ...(first && !SAID.has(issue.id) && { why: why[issue.id] }),
      };
    });
    const top = issues[0]?.id;
    const pair = top && !paired.has(top) ? pairs[top] : undefined;
    if (top && pair) paired.add(top);
    return { line, flags, ...(pair && { pair }) };
  });
}
