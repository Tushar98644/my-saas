import { useMemo } from "react";
import { useFormat, useMessages } from "@/i18n/client";
import { lintResume } from "@/features/resume/lib/lint/bullets";
import { firstWeakLine } from "@/features/resume/lib/lint/weak-lines";
import type { Resume } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { openLineOnArrival } from "@/features/tailor/components/jump";
import { ownPage } from "../resume-thumbnail";
import type { StudioActions } from "../use-studio-actions";
import { nextFix, type NextFix } from "./next-fix";

// What to fix first, and the button's way there: the line in the editor, or the file's checks.
export function useNextFix(resume: Resume, studio: StudioActions): NextFix & { go: () => void } {
  const t = useMessages("dashboard");
  const format = useFormat();
  const report = useStudioStore((state) => state.reports[resume.id]);
  const fix = useMemo(
    () => nextFix({ blank: ownPage(resume).blank, report, lint: lintResume(resume) }, t, format),
    [resume, report, t, format],
  );
  return {
    ...fix,
    go: () => {
      const line = fix.cta?.to === "line" ? firstWeakLine(resume) : null;
      if (line) openLineOnArrival(line);
      studio.open(resume.id, fix.cta?.to === "file" ? "review" : "fix");
    },
  };
}
