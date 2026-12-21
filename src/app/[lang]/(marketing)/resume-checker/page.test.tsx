import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { fullTitle } from "@/components/site/page-metadata";
import { ANON_LIMITS, UPLOAD_LIMITS } from "@/config/plans";
import { pageNamespaces } from "@/i18n/pages";
import { setRootLang } from "@/i18n/testing";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { CHECK_IDS, RESUME_CHECKER_PAGE } from "@/content/tools/resume-checker";
import { RESUME_CHECKER_TOOL_NAMESPACES } from "./namespaces";
import ResumeCheckerPage, { generateMetadata } from "./page";

afterEach(() => setRootLang("en"));

async function render(node: ReactNode): Promise<string> {
  const stream = await renderToReadableStream(node);
  await stream.allReady;
  return new Response(stream).text();
}

const text = (html: string) =>
  html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

// The JSON-LD blocks the page writes, parsed.
const jsonLd = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(
    ([, body = ""]) => JSON.parse(body) as Record<string, unknown>,
  );

describe("the resume checker page", () => {
  it("has its own title, description, canonical and share card", async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toBe("Free ATS resume checker, no sign-up");
    expect(metadata.description).toMatch(/which file checks pass or fail\.$/);
    expect(metadata.alternates?.canonical).toBe("/resume-checker");
    expect(metadata.openGraph).toMatchObject({ url: "/resume-checker" });
  });

  it("says the same as its page entry, in a title and description that fit a search result", async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toBe(RESUME_CHECKER_PAGE.title);
    expect(metadata.description).toBe(RESUME_CHECKER_PAGE.description);
    expect(fullTitle(RESUME_CHECKER_PAGE).length).toBeLessThanOrEqual(SEO_LIMITS.title);
    const { length } = RESUME_CHECKER_PAGE.description;
    expect(length).toBeGreaterThanOrEqual(SEO_LIMITS.description.min);
    expect(length).toBeLessThanOrEqual(SEO_LIMITS.description.max);
  });

  it("publishes in a language only with the namespaces its report reads", () => {
    const needed = pageNamespaces("/resume-checker");
    for (const namespace of [...RESUME_CHECKER_TOOL_NAMESPACES, "resumeChecker"] as const) {
      expect(needed).toContain(namespace);
    }
  });

  it("renders one h1, the drop zone, every check by name and the questions, with no score", async () => {
    const html = await render(await ResumeCheckerPage());
    const body = text(html);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(body).toContain("Free resume checker: see how hiring software reads your file");
    expect(body).toContain("Free. No account, no email");
    expect(body).toContain("Drop your resume here, or click to choose it");
    expect(body).toContain("PDF or Word (.docx), up to 4 MB and 6 pages");
    expect(body).toContain(`runs ${CHECK_IDS.length} checks on the file`);
    for (const name of ["Text is readable", "Nothing hidden in headers", "Easy to skim"]) {
      expect(body).toContain(name);
    }
    expect(html.match(/<svg[^>]*class="[^"]*text-pass"/g)?.length).toBeGreaterThanOrEqual(
      CHECK_IDS.length,
    );
    expect(body).toContain("Questions about the checker");
    expect(body).not.toMatch(/ATS score|beat the ATS|\d+\s*%|guarantee/i);
  });

  it("quotes its limits from the plan config and links the job match and Pro", async () => {
    const html = await render(await ResumeCheckerPage());
    const body = text(html);
    expect(body).toContain(`one device can check up to ${ANON_LIMITS.checksPerDay} files a day`);
    expect(body).toContain(`up to 4 MB and ${UPLOAD_LIMITS.maxPages} pages. A scanned PDF`);
    expect(html).toMatch(/<a[^>]*href="\/job-match"[^>]*>job match check<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/pricing"[^>]*>what Pro includes<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/dashboard\/jobs"[^>]*>See jobs that fit your resume/);
    expect(html).not.toMatch(/bg-\(--brand\)/);
  });

  it("describes itself to search engines as a free web app, and shows its questions unmarked", async () => {
    const html = await render(await ResumeCheckerPage());
    const nodes = jsonLd(html);
    expect(nodes).toHaveLength(1);
    const [app] = nodes;
    expect(app).toMatchObject({
      "@type": "WebApplication",
      name: "Otto Sensei resume checker",
      isAccessibleForFree: true,
      inLanguage: "en",
    });
    expect(app?.url).toMatch(/\/resume-checker$/);
    expect(html.match(/<summary/g)).toHaveLength(8);
    expect(html).toContain("Is my file stored?");
    expect(html).toMatch(/not AI, and is then thrown away/);
  });

  it("serves /es/resume-checker in Spanish, with every language's address", async () => {
    setRootLang("es");
    const metadata = await generateMetadata();
    expect(metadata.alternates?.canonical).toBe("/es/resume-checker");
    expect(metadata.alternates?.languages).toMatchObject({
      "pt-BR": "/pt-br/resume-checker",
      de: "/de/resume-checker",
      "x-default": "/resume-checker",
    });
    const body = text(await render(await ResumeCheckerPage()));
    expect(body).toContain("Revisor de currículum gratis:");
    expect(body).toContain("Suelta aquí tu currículum");
    expect(body).not.toContain("Text is readable");
    expect(body).not.toContain("Questions about the checker");
  });
});
