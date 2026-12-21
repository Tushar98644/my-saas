"use client";

import { FileUp, RotateCcw, ShieldCheck } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type Ref } from "react";
import {
  RecruiterReportView,
  ReportCounts,
} from "@/features/resume/components/checks/recruiter-report";
import { checkResumeFile } from "@/features/match-check/components/resume-upload";
import { ROUTES } from "@/components/site/routes";
import { SiteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { UPLOAD_ACCEPT } from "@/features/studio/components/upload/upload-handoff";
import { Alert } from "@/components/ui/alert";
import { Dropzone } from "@/components/ui/dropzone";
import { formatBytes } from "@/components/ui/file-check";
import { Spinner } from "@/components/ui/spinner";
import { PLANS, UPLOAD_LIMITS } from "@/config/plans";
import { useFormat } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";

export type CheckerWords = Messages["resumeChecker"]["tool"];

export type CheckerState =
  | { status: "idle" }
  | { status: "reading"; file: File }
  | { status: "failed"; message: string }
  | { status: "limited"; message: string | null }
  | { status: "report"; file: File; report: RecruiterReport };

// The studio's store loads only on intent, so the page itself stays light.
const loadOpener = () => import("@/features/match-check/components/open-studio");

// Mounts only once a Free account with a resume already saved hands over another one.
const UpgradeHost = dynamic(() =>
  import("@/features/account/components/upgrade-prompt").then((module) => module.UpgradePromptHost),
);

// The server words its errors in the reader's language; a dropped connection gets the page's own line.
export async function checkResume(file: File, t: CheckerWords): Promise<CheckerState> {
  const checked = await checkResumeFile(file);
  if (checked.ok) return { status: "report", file, report: checked.report };
  if (checked.code === "rate_limited") return { status: "limited", message: checked.message };
  const own = checked.code === null || checked.code === "network_error";
  return { status: "failed", message: own || !checked.message ? t.failed : checked.message };
}

export function ResumeCheckerTool({ t }: { t: CheckerWords }) {
  const [state, setState] = useState<CheckerState>({ status: "idle" });
  const latest = useRef(0);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status !== "report") return;
    reportRef.current?.scrollIntoView({ block: "start" });
    reportRef.current?.focus({ preventScroll: true });
  }, [state]);

  async function read(file: File) {
    const id = ++latest.current;
    setState({ status: "reading", file });
    const next = await checkResume(file, t);
    if (id === latest.current) setState(next);
  }

  function reset() {
    latest.current++;
    setState({ status: "idle" });
  }

  return (
    <ResumeCheckerView
      state={state}
      t={t}
      onFile={(file) => void read(file)}
      onReject={(message) => setState({ status: "failed", message })}
      onReset={reset}
      reportRef={reportRef}
    />
  );
}

export type ResumeCheckerViewProps = {
  state: CheckerState;
  t: CheckerWords;
  onFile: (file: File) => void;
  onReject: (message: string) => void;
  onReset: () => void;
  reportRef?: Ref<HTMLDivElement>;
};

export function ResumeCheckerView({
  state,
  t,
  onFile,
  onReject,
  onReset,
  reportRef,
}: ResumeCheckerViewProps) {
  const format = useFormat();

  if (state.status === "report") {
    return (
      <div
        ref={reportRef}
        tabIndex={-1}
        className="flex scroll-mt-24 flex-col gap-6 outline-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 className="min-w-0 font-sans text-lg font-semibold break-words text-ink">
            {fmt(t.report.title, { name: state.file.name })}
          </h2>
          <SiteButton variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw />
            {t.report.again}
          </SiteButton>
        </div>
        <ReportCounts counts={state.report.counts} />
        <RecruiterReportView report={state.report} />
        <BuilderCta file={state.file} t={t.builder} />
      </div>
    );
  }

  const reading = state.status === "reading";
  return (
    <div className="flex flex-col gap-3">
      <Dropzone
        onFile={onFile}
        onReject={onReject}
        accept={UPLOAD_ACCEPT}
        maxBytes={UPLOAD_LIMITS.maxBytes}
        disabled={reading}
        label={t.label}
        className={
          state.status === "failed" ? "min-h-56 border-fail sm:min-h-72" : "min-h-56 sm:min-h-72"
        }
      >
        {state.status === "reading" ? (
          <p className="flex items-center gap-2 text-sm text-ink" role="status">
            <Spinner />
            {fmt(t.reading, { name: state.file.name })}
          </p>
        ) : (
          <>
            <FileUp className="size-6 text-ink" aria-hidden />
            <p className="font-medium text-ink">{t.drop}</p>
            <p className="text-sm text-muted">
              {fmt(t.formats, {
                size: formatBytes(UPLOAD_LIMITS.maxBytes),
                pages: format.number(UPLOAD_LIMITS.maxPages),
              })}
            </p>
          </>
        )}
      </Dropzone>
      {state.status === "failed" ? (
        <p role="alert" className="text-sm font-medium text-fail-ink">
          {state.message}
        </p>
      ) : null}
      {state.status === "limited" ? (
        <Alert variant="warn" title={t.limited}>
          {state.message}
        </Alert>
      ) : null}
      <p className="flex items-start gap-2 text-sm text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-pass" aria-hidden />
        {t.kept}
      </p>
    </div>
  );
}

// Hands the checked file to the studio, the same way the dashboard's upload button does.
function BuilderCta({ file, t }: { file: File; t: CheckerWords["builder"] }) {
  const router = useRouter();
  const format = useFormat();
  const [opening, setOpening] = useState(false);
  const [upgrade, setUpgrade] = useState(false);
  const [failed, setFailed] = useState(false);

  function prepare() {
    router.prefetch(ROUTES.studio);
    void loadOpener().catch(() => undefined);
  }

  async function open() {
    setOpening(true);
    setFailed(false);
    try {
      const { openStudioWithFile } = await loadOpener();
      // "Replace it" in the prompt trashes the old resume and runs this again.
      if (await openStudioWithFile(file, () => void open())) {
        router.push(ROUTES.studio);
        return;
      }
      setUpgrade(true);
    } catch {
      setFailed(true);
    }
    setOpening(false);
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-(--sh-1) ring-1 ring-(--line) sm:p-6">
      <p className="text-[17px]/6 font-semibold tracking-[-0.015em] text-ink">{t.title}</p>
      <p className="max-w-prose text-sm/6 text-muted">
        {fmt(t.body, { fixes: format.number(PLANS.free.limits.fix) })}
      </p>
      <SiteButton
        loading={opening}
        className="mt-1 self-start"
        onPointerEnter={prepare}
        onFocus={prepare}
        onClick={() => void open()}
      >
        {t.cta}
        <Icon name="arrow" />
      </SiteButton>
      {failed ? (
        <p role="alert" className="text-sm font-medium text-fail-ink">
          {t.failed}
        </p>
      ) : null}
      {upgrade ? <UpgradeHost /> : null}
    </div>
  );
}
