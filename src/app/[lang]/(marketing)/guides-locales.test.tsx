import { describe, expect, it } from "vitest";
import { loadMessages } from "@/i18n/messages";
import { lintBullet, lintResume, lintSummary } from "@/features/resume/lib/lint/bullets";
import { issueText } from "@/features/resume/lib/lint/i18n";
import { exampleResume } from "@/content/examples";
import { examplesIn } from "@/content/locales/examples";
import { lineCheckNote } from "@/components/marketing/line-check";

// The translated guide pages themselves are lean files now: src/lean/pages/{resume-examples,compare,ats}.test.ts
// check their addresses, words and structured data in every language. What stays here is the examples' own copy.
describe("a translated resume example", () => {
  it("shows what the Spanish line check says about each weak line", async () => {
    const lint = await loadMessages("es", "lint");
    const [spanish] = (await examplesIn("es")).filter((item) => item.slug === "software-engineer");
    for (const line of spanish!.lines) {
      const issue = lintBullet(line.weak, { kind: "work", lang: "es" })[0];
      expect(issue, line.weak).toBeDefined();
      expect(lineCheckNote(line.weak, "es", lint)).toBe(issueText(issue!, lint, "es"));
    }
    // "Responsable del…" is a duty only to the Spanish pack, and the note says so in Spanish.
    const duty = spanish!.lines[0]!.weak;
    expect(lintBullet(duty, { kind: "work", lang: "es" })[0]?.id).toBe("duty");
    expect(lintBullet(duty)[0]?.id).not.toBe("duty");
    expect(lineCheckNote(duty, "es", lint)).toContain("suena a descripción del puesto");
  });

  it("passes the line check of its own language on every line, like the English ones", async () => {
    for (const locale of ["es", "pt-BR", "fr", "de"] as const) {
      const lang = locale === "pt-BR" ? "pt" : locale;
      for (const example of await examplesIn(locale)) {
        const resume = exampleResume(example);
        expect(resume.lang, example.slug).toBe(lang);
        const { byBullet } = lintResume(resume);
        expect(Object.values(byBullet).flat(), `${locale} ${example.slug}`).toEqual([]);
        expect(lintSummary(resume.summary, lang), `${locale} ${example.slug}`).toEqual([]);
        expect(example.description.length, `${locale} ${example.slug}`).toBeLessThanOrEqual(155);
        for (const line of example.lines) {
          expect(lintBullet(line.weak, { kind: "work", lang }).length, line.weak).toBeGreaterThan(
            0,
          );
          expect(lintBullet(line.strong, { kind: "work", lang }), line.strong).toEqual([]);
        }
      }
    }
  });
});
