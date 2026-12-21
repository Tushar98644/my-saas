import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { setRootLang } from "@/i18n/testing";
import { POST_CHECK_LIMITS } from "@/features/jobs/lib/feed/post-check-types";
import JobPostCheckerPage, { generateMetadata } from "./page";

describe("the job post checker page", () => {
  it("has its own title, description, canonical and share card", async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toBe("Free job post checker: compare with similar open jobs");
    expect(metadata.description).toMatch(/Counts from live posts. Free, no sign-in.$/);
    expect(metadata.alternates?.canonical).toBe("/job-post-checker");
    expect(metadata.openGraph).toMatchObject({ url: "/job-post-checker" });
  });

  it("renders one h1, the tool, the FAQ and both kinds of structured data", async () => {
    const html = renderToStaticMarkup(await JobPostCheckerPage());
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Compare with open posts");
    expect(html).toContain("How the checker works");
    expect(html).toContain(`Below ${POST_CHECK_LIMITS.minSimilar} similar posts`);
    expect(html).toContain("Open posts from the last 90 days");
    expect(html).toContain('"@type":"WebApplication"');
    expect(html).not.toContain('"@type":"FAQPage"');
    expect(html.match(/bg-\(--brand\)/g)).toHaveLength(1);
  });

  it("makes no promises about hiring and no score", async () => {
    const html = renderToStaticMarkup(await JobPostCheckerPage());
    expect(html).not.toMatch(/\bATS\b|\bscore\b|guarantee|more applicants|beat the/i);
  });

  it("is published in each translated language", async () => {
    setRootLang("de");
    const metadata = await generateMetadata();
    expect(metadata.alternates?.canonical).toBe("/de/job-post-checker");
    const html = renderToStaticMarkup(await JobPostCheckerPage());
    expect(html).toContain("Mit offenen Anzeigen vergleichen");
    setRootLang("en");
  });
});
