"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/site/icons";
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
  ExampleTag,
  showAnswer,
  Workbench,
  WorkForm,
} from "@/features/tools/components/shared/workbench";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { type CheckerWords, type Finding, Findings, ResumeReport } from "./resume-report";

type CheckerState =
  | Exclude<UploadState, { status: "read" }>
  | { status: "report"; file: File; report: RecruiterReport };

// What a report looks like before there is one: every check by name, one of them with something to fix.
export type CheckerExample = { found: Finding; passed: readonly string[] };

// The server words its errors in the reader's language; no connection, or no answer it wrote, gets the page's own line.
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
  const words = useMessages("studio").checks;
  const [state, setState] = useState<CheckerState>({ status: "idle" });
  const uploadRef = useRef<HTMLDivElement>(null);
  const reportRef = useRef<HTMLElement>(null);
  // The report takes the box's place and the other way round, so a keyboard goes on from whichever came.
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
    <Workbench>
      <WorkForm onSubmit={(event) => event.preventDefault()}>
        {/* The box gives an error of two lines the room it takes, so nothing under it moves. With no button under it, it
            ends where the example beside it does. */}
        <div className="grid min-h-48 sm:min-h-67 lg:min-h-96">
          <UploadBox
            ref={uploadRef}
            state={state}
            // The report shows a file that was read, not the box.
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
            className="h-auto min-h-24 flex-1 sm:h-auto sm:min-h-24"
          />
        </div>
      </WorkForm>
      <Answer
        id="checks-title"
        title={fmt(t.checks, { count: format.number(example.passed.length + 1) })}
        tag={<ExampleTag>{t.example}</ExampleTag>}
      >
        <Findings title={words.warn} checks={[example.found]} />
        <ul className="grid gap-x-4 gap-y-1.5 text-sm/6 wrap-anywhere text-ink sm:grid-cols-2">
          {example.passed.map((name) => (
            <li key={name} className="flex items-start gap-2">
              <Icon name="check" className="mt-1 flex-none text-accent" />
              {name}
            </li>
          ))}
        </ul>
      </Answer>
    </Workbench>
  );
}
