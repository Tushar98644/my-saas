import { describe, expect, it } from "vitest";
import { ENABLED_LOCALES } from "@/i18n/config";
import { contentLangOf } from "@/i18n/languages";
import { lintBullet } from "@/features/resume/lib/lint/bullets";
import type { LintContext } from "@/features/resume/lib/lint/types";
import { examplesIn } from "@/content/locales/examples";
import { examplePairs } from "./example-pairs";

describe.each(ENABLED_LOCALES)("examplePairs in %s", (locale) => {
  it("pairs each flag with an example line flagged that way first, whose stronger line clears it", async () => {
    const examples = await examplesIn(locale);
    const lang = contentLangOf(locale) ?? "en";
    const context: LintContext = { kind: "work", lang };
    const pairs = examplePairs(examples, lang);
    expect(Object.keys(pairs)).toEqual(
      expect.arrayContaining(["duty", "weak-start", "first-person", "no-result"]),
    );
    for (const [id, pair] of Object.entries(pairs)) {
      const example = examples.find((entry) => entry.slug === pair.slug);
      expect(example?.role).toBe(pair.role);
      expect(example?.lines).toContainEqual({ weak: pair.weak, strong: pair.strong });
      expect(lintBullet(pair.weak, context)[0]?.id).toBe(id);
      expect(lintBullet(pair.strong, context).map((issue) => issue.id)).not.toContain(id);
    }
  });
});
