"use client";

import { Download, FileText } from "lucide-react";
import { ViewLink } from "@/features/dashboard/components/view-link";
import { useState } from "react";
import { useProTools } from "@/features/account/components/upgrade/pro-tools";
import { openUpgradePrompt } from "@/features/account/components/upgrade/upgrade-prompt";
import { useMe } from "@/features/account/components/use-me";
import { MarkApplied, useCopyApplication } from "@/features/applications/components/mark-applied";
import { rememberOpenedJob } from "@/features/jobs/components/use-opened-jobs";
import { Otto } from "@/components/mascot/otto";
import { requestLetterFor } from "@/features/tailor/components/letter/letter-request";
import { nextJobsHref } from "@/features/tailor/components/job/job-origin";
import { loadResult } from "@/features/tailor/components/session";
import { Button, buttonClasses } from "@/components/ui/button";
import { ProMark } from "@/components/ui/pro-mark";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { track } from "@/lib/analytics/client";
import { applicationHref, copyJobId, copyLetter } from "@/features/applications/lib/thread";
import type { PdfPageSize } from "@/features/resume/lib/pdf/page-size";
import type { Resume } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { cn } from "@/lib/utils";
import { jobLinkFor } from "./job-link";
import { useCopyLetter } from "./letter-card";

export const APPLY_ROW =
  "flex min-h-14 w-full items-center gap-2.5 rounded-[18px] border border-(--line) bg-white py-2.25 pl-4.5 text-left text-[14.5px] leading-[20px] text-(--ink)";

function saveFile(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
}

// The end of the way from a job to its application: the tailored resume and the employer's page in one press, then
// whether it was sent, then the next job.
export function ApplyCard({
  resume,
  fileUrl,
  fileName,
  failed,
  pageSize,
  preview,
}: {
  resume: Resume;
  fileUrl: string | null;
  fileName: string;
  failed: boolean;
  pageSize: PdfPageSize;
  // True where the resume isn't shown beside the card, so it's one press away instead.
  preview: boolean;
}) {
  const { user } = useMe();
  const locked = useProTools() === false;
  const application = useCopyApplication(resume);
  const [opened, setOpened] = useState(false);
  const { apply: t, menu, pdf } = useMessages("studioDownload");
  const company = resume.tailor?.company ?? "";
  const link = jobLinkFor(resume);
  const jobId = copyJobId(resume);

  function save() {
    if (!fileUrl) return;
    track("pdf_downloaded", { page_size: pageSize });
    saveFile(fileUrl, fileName);
  }

  function remember() {
    if (user && link?.jobId) {
      const { url, title } = link;
      rememberOpenedJob(user.id, { id: link.jobId, company: link.company, title, url });
    }
    setOpened(true);
  }

  const asking = !application && opened && link !== null;
  let message: string = t.ready;
  if (application) message = fmt(t.done, { company: application.company });
  else if (asking) message = company ? fmt(t.asked, { company }) : t.askedPlain;

  return (
    <section
      aria-label={t.label}
      className="flex flex-col items-center rounded-[18px] bg-(--paint-blue-soft) px-6 pt-6 pb-5.5 text-center"
    >
      <Otto pose={asking ? "think" : "cheer"} size={104} />
      <p
        aria-live="polite"
        className="mt-3 text-[18px] leading-[25px] font-semibold text-balance text-(--ink)"
      >
        {message}
      </p>
      {!application && !asking && link ? (
        <p className="mt-1 text-[14px] leading-[20px] text-balance text-(--ink-2)">
          {company ? fmt(t.hint, { company }) : t.hintPlain}
        </p>
      ) : null}
      <div className="mt-4.5 grid w-full max-w-80 gap-2 *:w-full">
        {application ? (
          <>
            <ViewLink href={nextJobsHref(jobId)} className={buttonClasses()}>
              {t.next}
            </ViewLink>
            <ViewLink
              href={applicationHref(application.id)}
              className={buttonClasses({ variant: "secondary" })}
            >
              {t.see}
            </ViewLink>
          </>
        ) : asking ? (
          <>
            {user ? (
              <MarkApplied resume={resume} label={t.yes} variant="primary" size="md" />
            ) : null}
            <Button variant="secondary" onClick={() => setOpened(false)}>
              {t.notYet}
            </Button>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: "ghost" })}
            >
              {t.again}
            </a>
          </>
        ) : (
          <>
            {!fileUrl ? (
              <Button loading={!failed} disabled>
                {failed ? pdf.download : pdf.making}
              </Button>
            ) : link ? (
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  save();
                  remember();
                }}
                className={buttonClasses()}
              >
                <Download aria-hidden />
                {t.go}
              </a>
            ) : (
              <Button onClick={save}>
                <Download aria-hidden />
                {pdf.download}
              </Button>
            )}
            {!link && jobId && locked ? (
              <Button variant="secondary" onClick={() => openUpgradePrompt("jobs")}>
                {t.apply}
                <ProMark />
              </Button>
            ) : null}
            {!link && user ? <MarkApplied resume={resume} size="md" /> : null}
            {preview && fileUrl ? (
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener"
                className={buttonClasses({ variant: "ghost" })}
              >
                {menu.preview}
              </a>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}

// The letter that goes with it, in one row: saved already, or one press from being written.
export function LetterRow({ resume }: { resume: Resume }) {
  const { user } = useMe();
  const locked = useProTools() === false;
  const setActive = useStudioStore((state) => state.setActive);
  const setStep = useStudioStore((state) => state.setStep);
  const letter = useCopyLetter(resume);
  const { letter: t, apply: words } = useMessages("studioDownload");
  const written = copyLetter(resume) !== "";
  const base = resume.tailor?.baseResumeId;
  const canWrite = user !== null && base !== undefined && loadResult(base)?.copyId === resume.id;
  if (!written && !canWrite) return null;

  function write() {
    requestLetterFor(resume.id);
    setActive(resume.id);
    setStep("tailor");
  }

  return (
    <div className={cn(APPLY_ROW, "pr-3")}>
      <FileText aria-hidden className="size-4.5 flex-none text-(--ink-3)" />
      <b className="flex-1 font-semibold">{t.title}</b>
      {written ? (
        <Button
          variant="secondary"
          size="sm"
          loading={letter.rendering}
          onClick={() => void letter.download()}
        >
          {t.download}
        </Button>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          aria-label={`${words.write}: ${t.title}`}
          onClick={write}
        >
          {words.write}
          {locked ? <ProMark /> : null}
        </Button>
      )}
    </div>
  );
}
