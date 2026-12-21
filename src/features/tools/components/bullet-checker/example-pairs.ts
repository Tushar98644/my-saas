import type { ContentLang } from "@/i18n/languages";
import { lintBullet } from "@/features/resume/lib/lint/bullets";
import type { LintContext, LintIssueId } from "@/features/resume/lib/lint/types";
import type { RoleExample } from "@/content/examples";

export type ExamplePair = { weak: string; strong: string; role: string; slug: string };
export type ExamplePairs = Partial<Record<LintIssueId, ExamplePair>>;

// For each flag, the first role example line the check flags that way first, whose stronger line clears it.
export function examplePairs(examples: readonly RoleExample[], lang: ContentLang): ExamplePairs {
  const context: LintContext = lang === "en" ? { kind: "work" } : { kind: "work", lang };
  const pairs: ExamplePairs = {};
  for (const example of examples) {
    for (const { weak, strong } of example.lines) {
      const id = lintBullet(weak, context)[0]?.id;
      if (!id || pairs[id]) continue;
      if (lintBullet(strong, context).some((issue) => issue.id === id)) continue;
      pairs[id] = { weak, strong, role: example.role, slug: example.slug };
    }
  }
  return pairs;
}
