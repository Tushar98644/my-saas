import type { ContentLang } from "@/i18n/languages";

export type LintIssueId =
  | "stock-phrase"
  | "duty"
  | "no-result"
  | "no-number"
  | "no-method"
  | "weak-start"
  | "first-person"
  | "tense"
  | "too-long"
  | "too-short"
  | "passive"
  | "vague"
  | "duplicate"
  | "punctuation";

export type LintSeverity = "high" | "low";

type LintMessageId =
  | "stock"
  | "weakStart"
  | "duty"
  | "tense"
  | "noResult"
  | "noNumber"
  | "noNumberWord"
  | "noMethod"
  | "firstPersonTeam"
  | "firstPersonSelf"
  | "passive"
  | "vagueList"
  | "vagueThing"
  | "vagueCount"
  | "tooLongWords"
  | "tooLongChars"
  | "tooShort"
  | "duplicate"
  | "stopMost"
  | "stopFirst"
  | "noneMost"
  | "noneFirst";

type LintParams = Readonly<Record<string, string | number | readonly string[]>>;

export type LintMessage = { text: string; id: LintMessageId; params: LintParams };

export type LintIssue = {
  id: LintIssueId;
  severity: LintSeverity;
  message: string;
  match: string | null;
  readonly messageId?: LintMessageId;
  readonly params?: LintParams;
};

export type LintContext = {
  kind: "work" | "other";
  ended?: boolean;
  lang?: ContentLang;
};

export type ResumeLint = {
  byBullet: Record<string, LintIssue[]>;
  totals: {
    bullets: number;
    withIssues: number;
    withNumbers: number;
    highSeverity: number;
  };
};
