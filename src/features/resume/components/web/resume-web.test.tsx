import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createSampleResume } from "@/features/resume/lib/sample";
import { TEMPLATE_IDS, emptyResume } from "@/features/resume/lib/schema";
import { ResumeWeb } from "./resume-web";

function sample() {
  const resume = createSampleResume(1_000);
  return {
    ...resume,
    basics: {
      ...resume.basics,
      email: "jordan@example.com",
      phone: "+1 555 0100",
      links: [
        { id: "l1", label: "Site", url: "jordanellis.dev" },
        { id: "l2", label: "Bad", url: "javascript:alert(1)" },
      ],
    },
  };
}

describe("ResumeWeb", () => {
  it("renders the resume as headings, lists and links", () => {
    const html = renderToStaticMarkup(<ResumeWeb resume={sample()} />);
    expect(html).toContain(`<h1`);
    expect(html.match(/<section aria-labelledby="section-/g)?.length).toBeGreaterThan(1);
    expect(html).toContain(`role="list"`);
    expect(html).toContain(`href="https://jordanellis.dev/"`);
    expect(html).toContain(`rel="noopener noreferrer nofollow ugc"`);
    expect(html).toContain(`href="mailto:jordan@example.com"`);
  });

  it("nests its headings under a page's own when asked, keeping one h1 on the page", () => {
    const html = renderToStaticMarkup(<ResumeWeb resume={sample()} headingLevel={3} />);
    expect(html).not.toMatch(/<h[12][ >]/);
    expect(html).toMatch(/<h3[^>]*>Jordan Ellis<\/h3>/);
    expect(html).toMatch(/<h4 id="section-experience"/);
    expect(html).toContain("<h5");
  });

  it("can show every address as plain text", () => {
    const html = renderToStaticMarkup(<ResumeWeb resume={sample()} linked={false} />);
    expect(html).not.toContain("<a ");
    expect(html).toContain("jordanellis.dev");
    expect(html).toContain("jordan@example.com");
  });

  it("never turns a non-web address into a link", () => {
    const html = renderToStaticMarkup(<ResumeWeb resume={sample()} />);
    expect(html).not.toContain(`href="javascript:`);
  });

  it("draws every format, scaled in points", () => {
    for (const template of TEMPLATE_IDS) {
      const html = renderToStaticMarkup(<ResumeWeb resume={{ ...sample(), template }} />);
      expect(html).toContain(`data-format="${template}"`);
      expect(html).toContain("var(--pt)");
    }
  });

  it("still has a page heading when the resume has no name", () => {
    const html = renderToStaticMarkup(<ResumeWeb resume={emptyResume(1)} />);
    expect(html).toContain(`<h1 class="sr-only">Resume</h1>`);
  });
});
