import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RESUME_CHECKER_TOOL_NAMESPACES } from "@/app/[lang]/(marketing)/resume-checker/namespaces";
import type { Locale } from "@/i18n/config";
import { englishMessages, loadMessages } from "@/i18n/messages";
import { withMessages } from "@/i18n/messages-testing";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import { readResumeFile } from "@/features/match-check/components/resume-upload";
import { checkResume, ResumeCheckerView, type CheckerState } from "./resume-checker-tool";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
}));

afterEach(() => vi.unstubAllGlobals());

const t = englishMessages().resumeChecker.tool;
const file = new File(["%PDF-1.7"], "maya-chen.pdf", { type: "application/pdf" });

const report: RecruiterReport = {
  kind: "pdf",
  pageCount: 1,
  wordCount: 412,
  checks: [
    {
      id: "contact-phone",
      status: "fail",
      title: "No phone number",
      detail: "We couldn't find a phone number.",
      fix: "Add a phone number near the top.",
    },
    {
      id: "columns",
      status: "warn",
      title: "Two columns",
      detail: "Some systems read across both columns.",
      fix: "Use one column.",
    },
    { id: "text-layer", status: "pass", title: "Text is readable", detail: "Readable.", fix: null },
  ],
  counts: { fail: 1, warn: 1, pass: 1 },
  readText: "Maya Chen\nProduct designer",
  sectionsFound: [],
  checkedAt: 0,
};

async function render(state: CheckerState, locale: Locale = "en"): Promise<string> {
  const words = (await loadMessages(locale, "resumeChecker")).tool;
  const tree = await withMessages(
    locale,
    RESUME_CHECKER_TOOL_NAMESPACES,
    <ResumeCheckerView
      state={state}
      t={words}
      onFile={() => {}}
      onReject={() => {}}
      onReset={() => {}}
    />,
  );
  return renderToStaticMarkup(tree)
    .replace(/<!-- -->/g, "")
    .replace(/&#x27;/g, "'");
}

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function answer(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );
}

describe("ResumeCheckerView", () => {
  it("waits for a file with a drop zone, the formats and what happens to the file", async () => {
    const html = await render({ status: "idle" });
    expect(html).toContain('aria-label="Choose your resume file to check"');
    expect(html).toContain('accept=".pdf,.docx"');
    expect(text(html)).toContain("PDF or Word (.docx), up to 4 MB and 6 pages");
    expect(text(html)).toContain("is checked with fixed rules, not AI, and is then thrown away");
    expect(html).not.toContain('role="alert"');
  });

  it("shows the file being checked and holds the drop zone meanwhile", async () => {
    const html = await render({ status: "reading", file });
    expect(html).toContain('aria-disabled="true"');
    expect(text(html)).toContain("Checking maya-chen.pdf…");
  });

  it("says why a file couldn't be checked", async () => {
    const html = await render({ status: "failed", message: "That file is empty." });
    expect(html).toMatch(/role="alert"[^>]*>That file is empty\.<\/p>/);
    expect(html).toContain("border-fail");
  });

  it("says when today's checks are used up, with the server's wait", async () => {
    const html = await render({
      status: "limited",
      message: "You've checked a lot of files today. Try again in 3 hours.",
    });
    expect(text(html)).toContain("You've used today's free checks");
    expect(text(html)).toContain("Try again in 3 hours.");
    expect(html).toContain("Drop your resume here");
  });

  it("reports pass, warn and fail rows and the text read, with no single score", async () => {
    const html = await render({ status: "report", file, report });
    const body = text(html);
    expect(body).toContain("What hiring software sees in maya-chen.pdf");
    expect(body).toContain("1 problem");
    expect(body).toContain("1 warning");
    expect(body).toContain("1 file check passed");
    expect(body).toMatch(/Needs fixing \(1\).*No phone number/);
    expect(body).toMatch(/Could be better \(1\).*Two columns/);
    expect(body).toContain("1 check passed");
    expect(html).toMatch(/role="tab"[^>]*>What software reads</);
    expect(body).not.toMatch(/score|\d+\s*%|\d+\s*\/\s*100/i);
  });

  it("offers the builder with the free fixes from the plan config, and another file", async () => {
    const body = text(await render({ status: "report", file, report }));
    expect(body).toContain("Fix what the checker found");
    expect(body).toContain("(3 line fixes a month free)");
    expect(body).toContain("Fix these in the builder");
    expect(body).toContain("Check another file");
  });

  it("reports in the page's language", async () => {
    const body = text(await render({ status: "report", file, report }, "de"));
    expect(body).toContain("Was Bewerbersoftware in maya-chen.pdf sieht");
    expect(body).toContain("Im Studio beheben");
    expect(body).not.toContain("Check another file");
  });
});

describe("checkResume", () => {
  it("posts the file to the check route and keeps the whole report", async () => {
    answer(200, { ok: true, report });
    const state = await checkResume(file, t);
    expect(state).toEqual({ status: "report", file, report });
    const [path, init] = vi.mocked(fetch).mock.calls[0] ?? [];
    expect(path).toBe("/api/check");
    expect(init?.method).toBe("POST");
    expect((init?.body as FormData).get("file")).toBeInstanceOf(File);
  });

  it("turns the daily limit into its own state", async () => {
    answer(429, {
      ok: false,
      error: { code: "rate_limited", message: "You've checked a lot of files today." },
    });
    expect(await checkResume(file, t)).toEqual({
      status: "limited",
      message: "You've checked a lot of files today.",
    });
  });

  it("passes on the server's reason for a file it couldn't read", async () => {
    answer(422, {
      ok: false,
      error: { code: "parse_failed", message: "That file has more than 6 pages." },
    });
    expect(await checkResume(file, t)).toEqual({
      status: "failed",
      message: "That file has more than 6 pages.",
    });
  });

  it("gives the job match's reader the text, words and file checks, or why there's none", async () => {
    const words = englishMessages().matchCheck.upload;
    answer(200, { ok: true, report });
    expect(await readResumeFile(file)).toEqual({
      status: "read",
      file,
      text: "Maya Chen\nProduct designer",
      words: 412,
      report,
    });
    answer(200, { ok: true, report: { ...report, readText: "  " } });
    expect(await readResumeFile(file)).toEqual({ status: "failed", message: words.pictureOnly });
    answer(500, { ok: false, error: { code: "server_error", message: "Try again." } });
    expect(await readResumeFile(file)).toEqual({ status: "failed", message: "Try again." });
  });

  it("uses the page's own words when the server can't be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("offline");
      }),
    );
    expect(await checkResume(file, t)).toEqual({ status: "failed", message: t.failed });
  });
});
