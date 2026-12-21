"use client";

import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import { useProTools } from "@/features/account/components/pro-tools";
import type { OttoLines } from "@/components/mascot/lines";
import { useOtto } from "@/components/mascot/use-otto";
import { useFormat, useMessages } from "@/i18n/client";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { StepHead } from "@/features/studio/components/step-head";
import { countText } from "@/features/studio/components/count";
import { downloadChecked } from "@/features/studio/components/otto";
import { Otto } from "@/components/mascot/otto";
import { APPLY_ROW, ApplyCard, LetterRow } from "@/features/studio/components/download/apply-card";
import { DesignCard } from "@/features/studio/components/download/design-controls";
import { DownloadActions } from "@/features/studio/components/download/download-actions";
import { FindAJobCard } from "@/features/studio/components/download/find-job-card";
import { FitCard } from "@/features/studio/components/download/fit-card";
import { useNearFit } from "@/features/studio/components/download/fit-offer";
import { LetterCard } from "@/features/studio/components/download/letter-card";
import { printedResume } from "@/features/studio/components/download/pdf-cache";
import { PdfFrame, useInlinePdfPreview } from "@/features/studio/components/download/pdf-preview";
import { SendCheckCard } from "@/features/studio/components/download/send-check";
import {
  useExportCheck,
  type ExportCheck,
} from "@/features/studio/components/download/use-export-check";
import { usePageSize } from "@/features/studio/components/download/use-page-size";
import { useResumePdf, type ResumePdf } from "@/features/studio/components/download/use-resume-pdf";
import { JobBar } from "@/features/tailor/components/job-bar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { copyJobId } from "@/features/applications/lib/thread";
import { buildPdfModel } from "@/features/resume/lib/pdf/model";
import type { PdfPageSize } from "@/features/resume/lib/pdf/page-size";
import { isProTemplate, templateOf } from "@/features/resume/lib/pdf/templates";
import { suggestedFileName } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { useActiveResume, useStudioStore } from "@/features/resume/lib/store/resume-store";
import { cn } from "@/lib/utils";

// The preview sticks 16px below the 64px top bar and stays clear of the bottom of the screen.
const FIT_SCREEN: Record<PdfPageSize, string> = {
  LETTER: "max-w-[calc((100dvh_-_6rem)*17/22)]",
  A4: "max-w-[calc((100dvh_-_6rem)*210/297)]",
};

type Otto = Messages["studioDownload"]["otto"];

function ottoLine(
  t: Otto,
  format: Format,
  pdf: ResumePdf,
  check: ExportCheck,
  errors: OttoLines["errors"],
): string {
  if (pdf.failed) return errors.generic;
  if (check.checking) return t.checking;
  if (check.report) {
    const after = check.report.counts.fail;
    if (check.original) return downloadChecked(t, format, check.original.counts.fail, after);
    return after === 0 ? t.noProblems : countText(format, t.problemsLeft, after);
  }
  if (!pdf.file) return t.puttingTogether;
  return t.ready;
}

function DownloadWorkspace({ resume }: { resume: Resume }) {
  const pageSize = usePageSize();
  const pro = useProTools();
  const printed = useMemo(() => printedResume(resume, pro), [resume, pro]);
  // Until the plan is known a Pro format isn't shown either: the PDF viewer has its own download button.
  const formatPending = pro === null && isProTemplate(templateOf(resume));
  const pdf = useResumePdf(printed, pageSize);
  const fileName = suggestedFileName(resume);
  const pdfReady = pdf.isCurrent && !formatPending && pdf.file !== null;
  const check = useExportCheck(printed, pdfReady ? pdf.file : null, fileName);
  const fit = useNearFit(printed, pdf, pageSize);
  const inline = useInlinePdfPreview();
  const changedCharacters = useMemo(() => buildPdfModel(resume).changedCharacters, [resume]);
  const t = useMessages("studioDownload");
  const format = useFormat();
  const otto = ottoLine(t.otto, format, pdf, check, useOtto().errors);
  // A resume made for one job ends in applying, so its design and files wait in a row, unless the PDF needs a look.
  const { tailor } = resume;
  const [more, setMore] = useState(false);
  const tools = !tailor || more || pdf.failed || changedCharacters.length > 0;

  return (
    <div className="flex flex-col gap-6">
      {tailor ? (
        <JobBar
          title={tailor.jobTitle}
          company={tailor.company}
          jobId={copyJobId(resume) ?? undefined}
        />
      ) : (
        <StepHead art="resume-checker" paint="sky" message={otto} />
      )}
      <div className={cn("grid gap-6", inline && "md:grid-cols-2 lg:grid-cols-5")}>
        <div
          className={cn(
            "flex min-w-0 flex-col gap-6",
            inline && "md:col-start-2 md:row-start-1 lg:col-span-2 lg:col-start-4",
          )}
        >
          {tailor ? (
            <div className="flex flex-col gap-3">
              <ApplyCard
                key={resume.id}
                resume={resume}
                fileUrl={pdfReady ? (pdf.file?.url ?? null) : null}
                fileName={fileName}
                failed={pdf.failed}
                pageSize={pageSize}
                preview={!inline}
              />
              <LetterRow resume={resume} pageSize={pageSize} />
              <button
                type="button"
                aria-expanded={tools}
                onClick={() => setMore(!more)}
                className={cn("group/more pr-4.5", APPLY_ROW)}
              >
                <b className="flex-1 font-semibold group-hover/more:text-(--paint-blue-ink)">
                  {t.apply.more}
                </b>
                <ChevronDown
                  aria-hidden
                  className="size-4 flex-none text-(--ink-3) transition-transform ease-[ease] group-aria-expanded/more:rotate-180"
                />
              </button>
            </div>
          ) : null}
          {tools ? (
            <>
              <DesignCard resume={resume} printed={printed} pageSize={pageSize} />
              <DownloadActions
                resume={resume}
                printed={printed}
                ready={pdfReady}
                pdf={pdf}
                pageSize={pageSize}
                fileName={fileName}
                changedCharacters={changedCharacters}
                fit={fit}
              />
            </>
          ) : null}
          <FitCard
            resume={printed}
            pdf={pdf}
            pageSize={pageSize}
            standDown={tools && fit.handling}
          />
          {tools ? (
            <>
              <SendCheckCard resume={resume} check={check} pdfReady={pdfReady} />
              <LetterCard resume={printed} pageSize={pageSize} />
            </>
          ) : null}
          {tailor ? null : <FindAJobCard />}
        </div>
        {inline ? (
          <section
            aria-label={t.previewLabel}
            className="md:sticky md:top-20 md:col-start-1 md:row-start-1 md:self-start lg:col-span-3"
          >
            <PdfFrame
              url={formatPending ? null : (pdf.file?.url ?? null)}
              pageSize={pageSize}
              updating={!pdf.isCurrent && !pdf.failed}
              className={cn("mx-auto", FIT_SCREEN[pageSize])}
            />
          </section>
        ) : null}
      </div>
    </div>
  );
}

export function DownloadStep() {
  const resume = useActiveResume();
  const setStep = useStudioStore((s) => s.setStep);
  const studio = useMessages("studio");
  const t = useMessages("studioDownload");
  if (!resume) {
    return (
      <EmptyState
        illustration={<Otto pose="think" size={120} />}
        title={t.empty}
        description={studio.otto.noResumes}
        action={<Button onClick={() => setStep("upload")}>{studio.uploadResume}</Button>}
      />
    );
  }
  return <DownloadWorkspace resume={resume} />;
}
