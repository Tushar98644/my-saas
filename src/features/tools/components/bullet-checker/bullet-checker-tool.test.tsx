import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PLANS } from "@/config/plans";
import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import { englishMessages, loadMessages } from "@/i18n/messages";
import { lintLines } from "@/features/resume/lib/lint/bullets";
import { PASTED_LINES_MAX } from "@/features/resume/lib/lint/pasted";
import type { LintContext, LintIssueId } from "@/features/resume/lib/lint/types";
import { BulletCheckerTool, BulletResults, type BulletCheckerProps } from "./bullet-checker-tool";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
}));

const FIX_HREF = "/login?next=%2Fstudio";
const SRC = fileURLToPath(new URL("../../../../", import.meta.url));
// Taking the lines to the studio is the visitor's own step after the check, so its modules aren't the check's.
const LEAVES = new Set([
  "@/features/match-check/components/open-studio",
  "@/features/account/components/upgrade-prompt",
]);
const IMPORT =
  /(?:^|[\s;])(?:import|export)\s+(?!type\s)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/gm;

function sourceFile(spec: string, from: string): string | null {
  const base = spec.startsWith("@/")
    ? resolve(SRC, spec.slice(2))
    : spec.startsWith(".")
      ? resolve(dirname(from), spec)
      : null;
  if (base === null) return null;
  const tries = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`];
  return tries.find((path) => /\.tsx?$/.test(path) && existsSync(path)) ?? null;
}

// Every module the page's check can run, lazily loaded ones included.
function checkModules(entry: string): string[] {
  const seen = new Set<string>();
  const queue = [entry];
  for (let path = queue.pop(); path !== undefined; path = queue.pop()) {
    if (seen.has(path)) continue;
    seen.add(path);
    for (const match of readFileSync(path, "utf8").matchAll(IMPORT)) {
      const spec = match[1] ?? match[2] ?? "";
      const next = LEAVES.has(spec) ? null : sourceFile(spec, path);
      if (next) queue.push(next);
    }
  }
  return [...seen];
}

async function props(locale: Locale = "en"): Promise<BulletCheckerProps> {
  const t = await loadMessages(locale, "bulletChecker");
  const lint = await loadMessages(locale, "lint");
  const { chips } = await loadMessages(locale, "studioEditor");
  const why = Object.fromEntries(
    Object.entries(lint.help).map(([id, help]) => [id, help.why]),
  ) as Record<LintIssueId, string>;
  return {
    t: t.tool,
    lint: { quote: lint.quote, issues: lint.issues },
    why,
    labels: chips,
    locale,
    pairs: {
      duty: {
        weak: "Responsible for maintaining the payments backend.",
        strong: "Kept the payments backend at 99.95% uptime for a year.",
        role: "Software engineer",
        href: "/resume-examples/software-engineer",
      },
    },
    sample: ["Responsible for maintaining the payments backend."],
    fixHref: FIX_HREF,
  };
}

async function results(lines: string[], extra = 0, locale: Locale = "en", context?: LintContext) {
  const base = await props(locale);
  return renderToStaticMarkup(
    <BulletResults
      {...base}
      lines={lines}
      results={lintLines(lines, context)}
      extra={extra}
      format={formatFor(locale)}
    />,
  );
}

const DUTY = "Responsible for the company blog";
const STRONG = "Cut checkout errors 38% by rewriting the payment retry logic";

describe("BulletCheckerTool", () => {
  it("starts with an empty box, the privacy line, a sample and one primary action", async () => {
    const html = renderToStaticMarkup(<BulletCheckerTool {...await props()} />);
    expect(html).toContain("Checked in your browser. Your lines never leave it.");
    expect(html).toContain(`Up to ${PASTED_LINES_MAX} lines.`);
    expect(html).toContain("Try example lines");
    expect(html).toContain("These lines are from a job I&#x27;ve left");
    expect(html).toContain("Check my lines");
    expect(html.match(/bg-\(--brand\)/g)).toHaveLength(1);
    expect(html).not.toContain("What Otto found");
  });

  it("offers the ended-job box only where tense is checked", async () => {
    const html = renderToStaticMarkup(<BulletCheckerTool {...await props("de")} />);
    expect(html).toContain("Zeilen prüfen");
    expect(html).not.toContain('type="checkbox"');
  });

  it("checks in the browser and calls nothing over the network", () => {
    const modules = checkModules(
      resolve(SRC, "features/tools/components/bullet-checker/bullet-checker-tool.tsx"),
    );
    expect(modules).toEqual(
      expect.arrayContaining(
        ["bullets.ts", "pasted.ts", "i18n.ts"].map((name) =>
          resolve(SRC, "features/resume/lib/lint", name),
        ),
      ),
    );
    const calling = modules.filter((path) =>
      /\bfetch\(|XMLHttpRequest|sendBeacon|\/api\//.test(readFileSync(path, "utf8")),
    );
    expect(calling).toEqual([]);
  });
});

describe("BulletResults", () => {
  it("lists each line's flags with the reason, and a clean line as clean", async () => {
    const html = await results([DUTY, STRONG]);
    expect(html).toContain("Lines with something to fix: 1 of 2.");
    expect(html).toContain("Line 1");
    expect(html).toContain("Duty, not result");
    expect(html).toContain("reads like a job description");
    expect(html).toContain(englishMessages().lint.help.duty.why.replace(/'/g, "&#x27;"));
    expect(html).toContain("Nothing to flag.");
  });

  it("shows a matching example once, linked to its role page", async () => {
    const html = await results([DUTY, "Responsible for the newsletter"]);
    expect(html).toContain("Resume example: Software engineer");
    expect(html.match(/Kept the payments backend/g)).toHaveLength(1);
    expect(html).toContain('href="/resume-examples/software-engineer"');
  });

  it("offers Otto's fixes after sign-in, with the Free plan's count from config", async () => {
    const html = await results([DUTY]);
    const body = formatFor("en").plural(
      englishMessages().bulletChecker.tool.cta.body,
      PLANS.free.limits.fix,
    );
    expect(html).toContain(body);
    expect(html).toMatch(/<button[^>]*>Let Otto fix it/);
  });

  it("says when nothing is flagged and offers no fix", async () => {
    const html = await results([STRONG]);
    expect(html).toContain("Otto found nothing to flag in these lines.");
    expect(html).not.toContain("Let Otto fix it");
  });

  it("says when it read only the first lines", async () => {
    const html = await results([STRONG], 3);
    expect(html).toContain(`Otto checked the first ${PASTED_LINES_MAX} lines.`);
  });

  it("flags tense for a job that has ended", async () => {
    const line = "Build internal tools for the support team that cut ticket time 30%";
    expect(await results([line], 0, "en", { kind: "work", ended: true })).toContain("Past tense");
  });

  it("reads in the page's language", async () => {
    const html = await results(["Verantwortlich für den Firmenblog"], 0, "de", {
      kind: "work",
      lang: "de",
    });
    expect(html).toContain("Zeilen mit etwas zu verbessern: 1 von 1.");
    expect(html).toContain("Lass Otto sie verbessern");
    expect(html).not.toContain("Let Otto fix it");
  });
});
