import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { lintBullet } from "@/lib/lint/bullets";
import { ENABLED_LOCALES } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { resetEnvForTests } from "@/lib/env";
import { ROLE_EXAMPLES } from "@/lib/seo-pages/examples";
import { examplesIn } from "@/lib/seo-pages/locales/examples";
import { lineCheckNote } from "@/app/[lang]/(marketing)/resume-examples/_components/line-check";
import { TEST_ASSETS } from "../assets";
import { headTags, ORIGIN, visibleText } from "../testing";
import { jsonLdTypes } from "../testing-live";
import { renderExample, renderExamplesIndex, studioExampleHref } from "./resume-examples";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const SLUG = "software-engineer";
const exampleIn = async (locale: (typeof ENABLED_LOCALES)[number], slug = SLUG) =>
  (await examplesIn(locale)).find((one) => one.slug === slug)!;

describe("the lean resume examples", () => {
  it("links every example from the index at its own page, with its role and no ItemList", async () => {
    const html = await renderExamplesIndex("en", TEST_ASSETS);
    const text = visibleText(html);
    for (const example of ROLE_EXAMPLES) {
      expect(html).toContain(`href=/resume-examples/${example.slug}>`);
      expect(text).toContain(example.role);
    }
    expect(jsonLdTypes(html)).toEqual(["BreadcrumbList"]);
  });

  it("draws the whole resume under one h1, Otto's drawing as an image, and no FAQPage", async () => {
    const example = await exampleIn("en");
    const html = await renderExample("en", example, TEST_ASSETS);
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(visibleText(html)).toContain(example.resume.basics.name);
    expect(html).toContain('alt="Otto the otter, pointing at a resume"');
    expect(jsonLdTypes(html)).toEqual(["BreadcrumbList"]);
    // The resume's own contact lines are text, not links.
    const resume = /<article [^>]*class=rv>[\s\S]*?<\/article>/.exec(html)![0];
    expect(resume).not.toMatch(/href="?[^\s">]*example\.com/);
    expect(resume).not.toContain("mailto:");
  });

  it("opens a copy in the studio from a button that names the role, in the page's language", async () => {
    const html = await renderExample("en", await exampleIn("en"), TEST_ASSETS);
    expect(studioExampleHref("en", SLUG)).toBe(`/studio?example=${SLUG}`);
    expect(studioExampleHref("pt-BR", SLUG)).toBe(`/studio?example=${SLUG}&lang=pt-BR`);
    expect(html).toContain(`data-h="/studio?example=${SLUG}"`);
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.guides!.example}>`);
  });

  it("draws the resume in Spanish, with Spanish links around it and its own address", async () => {
    const spanish = await exampleIn("es");
    const html = await renderExample("es", spanish, TEST_ASSETS);
    const text = visibleText(html);
    expect(text).toContain("Experiencia");
    expect(text).toContain("Abr. 2024 – Actualidad");
    expect(text).toContain("Imani Robinson");
    expect(text).not.toContain("Turn duties into results");
    expect(html).toContain("href=/es/resume-examples/backend-developer");
    expect(html).toContain("<html lang=es");
    const tags = headTags(html);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/es/resume-examples/${SLUG}`]);
    expect(tags).toContainEqual(["description", spanish.description]);
    expect(tags.filter(([name]) => name?.startsWith("alternate:"))).toHaveLength(
      ENABLED_LOCALES.length + 1,
    );
    // "Responsable del…" is a duty only to the Spanish pack, and the note says so in Spanish.
    const lint = await loadMessages("es", "lint");
    const duty = spanish.lines[0]!.weak;
    expect(lintBullet(duty, { kind: "work", lang: "es" })[0]?.id).toBe("duty");
    expect(text).toContain(visibleText(`<body>${lineCheckNote(duty, "es", lint)}`));
  });

  it("stays small: an example page is a quarter of the App Router page it replaced", async () => {
    const html = await renderExample("en", await exampleIn("en"), TEST_ASSETS);
    expect(html.length).toBeLessThan(32_000);
  });
});
