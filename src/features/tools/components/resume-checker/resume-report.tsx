import { useId, useState, type Ref } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { SiteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { ROUTES } from "@/components/site/routes";
import { localizeCheck } from "@/features/resume/lib/checks/text";
import type { RecruiterCheck, RecruiterReport } from "@/features/resume/lib/checks/types";
import { countText } from "@/features/studio/components/count";
import {
  ANSWER_LIST,
  ANSWER_NOTE,
  AnswerPart,
  WorkError,
  Answer,
  WorkColumn,
} from "@/features/tools/components/shared/workbench";
import { useFormat, useMessages, useProvidedMessages } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";

export type CheckerWords = Messages["resumeChecker"]["tool"];
export type Finding = Pick<RecruiterCheck, "id" | "title" | "detail" | "fix">;

// The studio's store loads only on intent, so the page itself stays light.
const loadOpener = () => import("@/features/match-check/components/open-studio");

// Mounts only once a Free account with a resume already saved hands over another one.
const UpgradeHost = dynamic(() =>
  import("@/features/account/components/upgrade/upgrade-prompt").then(
    (module) => module.UpgradePromptHost,
  ),
);

const KINDS = { pdf: "PDF", docx: "Word" };
const isUnread = ({ copy }: RecruiterCheck) => copy?.key.endsWith("NotChecked") ?? false;

// What a file check found and how to fix it. `problem`: these get in the way for sure, so their names are red.
export function Findings({
  title,
  checks,
  problem,
}: {
  title: string;
  checks: readonly Finding[];
  problem?: boolean;
}) {
  const { howToFix } = useMessages("studio").checks;
  if (checks.length === 0) return null;
  return (
    <AnswerPart title={title}>
      <ul className={cn(ANSWER_LIST, "wrap-anywhere")}>
        {checks.map((check) => (
          <li key={check.id} className="flex flex-col gap-0.5">
            <h4 className={problem ? "font-semibold text-fail-ink" : "font-semibold"}>
              {check.title}
            </h4>
            <p className="text-pretty text-muted">{check.detail}</p>
            {check.fix ? (
              <p className="text-pretty">
                <span className="font-medium">{howToFix}</span> {check.fix}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </AnswerPart>
  );
}

// A file's report: what the checks found, then the text software reads from it.
export function ResumeReport({
  file,
  report,
  onReset,
  t,
  ref,
}: {
  file: File;
  report: RecruiterReport;
  onReset: () => void;
  t: CheckerWords;
  ref: Ref<HTMLElement>;
}) {
  const { checks: words, review } = useMessages("studio");
  // Only a page in another language brings them: a report comes in English.
  const translated = useProvidedMessages("fileChecks");
  const format = useFormat();
  const countsId = useId();
  const checks = report.checks.map((check) =>
    translated ? localizeCheck(check, translated, format.locale) : check,
  );
  // A fix two findings share (a scan: no text, pages are pictures) is said once.
  const found = checks
    .filter((check) => check.status !== "pass" && !isUnread(check))
    .map((check, i, all) =>
      all.findIndex(({ fix }) => fix === check.fix) < i ? { ...check, fix: null } : check,
    );
  const failed = found.filter((check) => check.status === "fail");
  const warned = found.filter((check) => check.status === "warn");
  const passed = checks.filter((check) => check.status === "pass");
  const counts = [
    failed.length ? countText(format, review.problems, failed.length) : null,
    warned.length ? countText(format, review.warnings, warned.length) : null,
    passed.length ? countText(format, review.filePassed, passed.length) : null,
  ].filter((line) => line !== null);

  return (
    <WorkColumn>
      <Answer
        live={false}
        ref={ref}
        id="report-title"
        tabIndex={-1}
        aria-describedby={countsId}
        // A file's name or an email address can be wider than a phone.
        className="scroll-mt-20 wrap-anywhere outline-hidden"
        title={
          <span className="my-1.5 line-clamp-3" title={file.name}>
            {file.name}
          </span>
        }
        actions={
          <SiteButton variant="ghost" size="sm" onClick={onReset}>
            {t.report.again}
          </SiteButton>
        }
      >
        <p
          id={countsId}
          className="flex flex-wrap gap-x-5 gap-y-1 text-[15px]/6 font-medium text-ink tabular-nums"
        >
          {counts.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </p>
        <Findings title={words.fail} checks={failed} problem />
        <Findings title={words.warn} checks={warned} />
        {checks.some(isUnread) ? (
          <p className="text-[15px]/6 text-pretty text-muted">{t.report.unread}</p>
        ) : null}
        {passed.length ? (
          <details className="group" open={found.length === 0}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-lg text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
              {t.report.passed}
              <Icon
                name="plus"
                className="flex-none text-muted transition-[rotate] duration-200 group-open:rotate-45"
              />
            </summary>
            <ul className={ANSWER_LIST}>
              {passed.map((check) => (
                <li key={check.id} className="grid grid-cols-[auto_1fr] gap-x-2.5">
                  <Icon name="check" className="mt-1 text-accent" />
                  <span className="font-medium">{check.title}</span>
                  <span className="col-start-2 text-[14px]/5 text-pretty text-muted">
                    {check.detail}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        {/* A scan has no text to edit. */}
        {report.readText.trim() ? <OpenInBuilder file={file} t={t.builder} /> : null}
      </Answer>
      <ReadText report={report} />
    </WorkColumn>
  );
}

function ReadText({ report }: { report: RecruiterReport }) {
  const { counts, readText: t } = useMessages("studio");
  const format = useFormat();
  const text = report.readText.replace(/\r\n?/g, "\n").trimEnd();
  return (
    <Answer live={false} id="read-title" title={t.title}>
      <p className={cn(ANSWER_NOTE, "flex flex-wrap gap-x-4")}>
        <span>{KINDS[report.kind]}</span>
        <span>{countText(format, counts.pages, report.pageCount)}</span>
        <span>{countText(format, counts.words, report.wordCount)}</span>
      </p>
      {text ? (
        <div
          role="region"
          aria-label={t.region}
          tabIndex={0}
          className="max-h-128 overflow-auto border-y border-border py-3 font-mono text-[13.5px]/5.5 text-ink focus-visible:outline-2 focus-visible:outline-accent max-sm:max-h-96"
        >
          <ol>
            {text.split("\n").map((line, i) => (
              <li key={i} className="flex gap-3">
                <span aria-hidden className="w-6 flex-none text-right text-subtle select-none">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 wrap-anywhere whitespace-pre-wrap">
                  {line || " "}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="border-y border-border py-10 text-center text-[15px]/6 text-balance text-muted">
          {t.blank}
        </p>
      )}
      {text ? <p className={ANSWER_NOTE}>{t.footer}</p> : null}
    </Answer>
  );
}

// Hands the checked file to the studio, the same way the dashboard's upload button does.
function OpenInBuilder({ file, t }: { file: File; t: CheckerWords["builder"] }) {
  const router = useRouter();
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
    <div className="flex flex-col items-start gap-3">
      <p className="text-[15px]/6 text-pretty text-muted">{t.body}</p>
      {failed ? <WorkError>{t.failed}</WorkError> : null}
      <SiteButton
        variant="ghost"
        loading={opening}
        onPointerEnter={prepare}
        onFocus={prepare}
        onClick={() => void open()}
      >
        {t.cta}
      </SiteButton>
      {upgrade ? <UpgradeHost /> : null}
    </div>
  );
}
