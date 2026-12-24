"use client";

import { useEffect, useRef, useState } from "react";
import { PAINT_CLASS } from "@/components/site/tool-art";
import { formatBytes } from "@/components/ui/file-check";
import { UPLOAD_LIMITS } from "@/config/plans";
import { checkResumeFile } from "@/features/match-check/components/check-file";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import { UPLOAD_ACCEPT } from "@/features/studio/components/upload/upload-handoff";
import {
  focusUpload,
  UploadBox,
  type UploadState,
} from "@/features/tools/components/shared/upload-box";
import {
  Answer,
  showAnswer,
  WorkColumn,
  WorkForm,
} from "@/features/tools/components/shared/workbench";
import { Mark } from "@/features/tools/components/shared/drawn";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { type CheckerWords, FileCounts, type Finding, ResumeReport } from "./resume-report";

type CheckerState =
  | Exclude<UploadState, { status: "read" }>
  | { status: "report"; file: File; report: RecruiterReport };

export type CheckerExample = {
  found: Pick<Finding, "id" | "title" | "fix">;
  passed: readonly string[];
};

async function checkResume(file: File, t: CheckerWords): Promise<CheckerState> {
  const checked = await checkResumeFile(file).catch(() => null);
  if (checked?.ok) return { status: "report", file, report: checked.report };
  if (checked?.code === "rate_limited")
    return { status: "failed", message: checked.message || t.limited };
  const own = !checked?.code || ["network_error", "server_error"].includes(checked.code);
  return { status: "failed", message: (!own && checked.message) || t.failed };
}

export function ResumeCheckerTool({ t, example }: { t: CheckerWords; example: CheckerExample }) {
  const format = useFormat();
  const { howToFix } = useMessages("studio").checks;
  const [state, setState] = useState<CheckerState>({ status: "idle" });
  const uploadRef = useRef<HTMLDivElement>(null);
  const reportRef = useRef<HTMLElement>(null);
  const hadReport = useRef(false);

  useEffect(() => {
    if (state.status === "report") {
      showAnswer(reportRef.current);
      reportRef.current?.focus({ preventScroll: true });
    } else if (hadReport.current) focusUpload(uploadRef.current);
    hadReport.current = state.status === "report";
  }, [state]);

  async function read(file: File) {
    setState({ status: "reading", file });
    setState(await checkResume(file, t));
  }

  if (state.status === "report") {
    return (
      <ResumeReport
        ref={reportRef}
        file={state.file}
        report={state.report}
        onReset={() => setState({ status: "idle" })}
        t={t}
      />
    );
  }
  return (
    <WorkColumn>
      <WorkForm title={t.form} onSubmit={(event) => event.preventDefault()}>
        <UploadBox
          ref={uploadRef}
          state={state}
          words={{ ...t, read: "" }}
          formats={fmt(t.formats, {
            size: formatBytes(UPLOAD_LIMITS.maxBytes),
            pages: format.number(UPLOAD_LIMITS.maxPages),
          })}
          accept={UPLOAD_ACCEPT}
          maxBytes={UPLOAD_LIMITS.maxBytes}
          onFile={(file) => void read(file)}
          onReject={(message) => setState({ status: "failed", message })}
          format={format}
        />
      </WorkForm>
      <Answer
        id="checks-title"
        title={fmt(t.checks, { count: format.number(example.passed.length + 1) })}
        example={t.example}
      >
        <FileCounts failed={0} warned={1} passed={example.passed.length} />
        <div
          className={cn(
            PAINT_CLASS.coral,
            "flex items-start gap-2.5 border-t border-border pt-4 text-[15px]/6 text-ink",
          )}
        >
          <span className="mt-0.5">
            <Mark kind="half" />
          </span>
          <p className="text-pretty">
            <b className="block font-semibold">{example.found.title}</b>
            {howToFix} {example.found.fix}
          </p>
        </div>
        <ul className="grid gap-x-4 gap-y-2 border-t border-border pt-4 text-[15px]/6 wrap-anywhere text-ink sm:grid-cols-2">
          {example.passed.map((name) => (
            <li key={name} className="flex items-start gap-2.5">
              <span className="mt-0.5">
                <Mark kind="good" />
              </span>
              {name}
            </li>
          ))}
        </ul>
      </Answer>
    </WorkColumn>
  );
}
