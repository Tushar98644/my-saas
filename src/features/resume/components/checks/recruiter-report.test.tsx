import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { withMessages } from "@/i18n/messages-testing";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import { RecruiterReportView, ReportCounts } from "./recruiter-report";

const report: RecruiterReport = {
  kind: "docx",
  pageCount: 2,
  wordCount: 640,
  checks: [
    {
      id: "tables",
      status: "warn",
      title: "Tables found",
      detail: "In a table.",
      fix: "Use lines.",
    },
    { id: "bullets", status: "pass", title: "Easy to skim", detail: "Short lines.", fix: null },
  ],
  counts: { fail: 0, warn: 1, pass: 1 },
  readText: "Sam Lee\nData analyst",
  sectionsFound: [],
  checkedAt: 0,
};

async function render(node: ReactNode): Promise<string> {
  const tree = await withMessages("en", ["studio", "fileChecks"], node);
  return renderToStaticMarkup(tree)
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

describe("RecruiterReportView", () => {
  it("puts the checks and the text read in two tabs before the wide layout is known", async () => {
    const text = await render(<RecruiterReportView report={report} lead={<p>Words first</p>} />);
    expect(text).toMatch(/^Checks What software reads Words first What hiring software checks/);
    expect(text).toContain("Could be better (1) Warning Tables found");
    expect(text).toContain("1 check passed");
  });

  it("opens on the tab it's given", async () => {
    const html = renderToStaticMarkup(
      await withMessages(
        "en",
        ["studio", "fileChecks"],
        <RecruiterReportView report={report} tab="text" onTabChange={() => {}} />,
      ),
    );
    expect(html).toContain("Sam Lee");
    expect(html).not.toContain("Tables found");
  });
});

describe("ReportCounts", () => {
  it("counts each kind of result, and the words only when the studio passes them", async () => {
    expect(await render(<ReportCounts counts={report.counts} />)).toBe(
      "1 warning 1 file check passed",
    );
    expect(await render(<ReportCounts counts={report.counts} words={2} />)).toBe(
      "2 things to fix in your words 1 warning 1 file check passed",
    );
  });
});
