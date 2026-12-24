import { useState, type ReactNode, type Ref } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { SiteButton } from "@/components/site/button";
import { ROUTES } from "@/components/site/routes";
import { PAINT_CLASS } from "@/components/site/tool-art";
import { localizeCheck } from "@/features/resume/lib/checks/text";
import type { RecruiterCheck, RecruiterReport } from "@/features/resume/lib/checks/types";
import { countText } from "@/features/studio/components/count";
import { Count } from "@/features/tools/components/shared/answer-parts";
import { Mark } from "@/features/tools/components/shared/drawn";
import {
  ANSWER_LIST,
  ANSWER_NOTE,
  Answer,
  WorkError,
} from "@/features/tools/components/shared/workbench";
import { useFormat, useMessages, useProvidedMessages } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";

export type CheckerWords = Messages["resumeChecker"]["tool"];
export type Finding = Pick<RecruiterCheck, "id" | "title" | "detail" | "fix">;

const loadOpener = () => import("@/features/match-check/components/open-studio");

const UpgradeHost = dynamic(() =>
  import("@/features/account/components/upgrade/upgrade-prompt").then(
    (module) => module.UpgradePromptHost,
  ),
);

const KINDS = { pdf: "PDF", docx: "Word" };
const isUnread = ({ copy }: RecruiterCheck) => copy?.key.endsWith("NotChecked") ?? false;

function Findings({
  id,
  title,
  checks,
}: {
  id: string;
  title: string;
  checks: readonly RecruiterCheck[];
}) {
  const { howToFix } = useMessages("studio").checks;
  if (checks.length === 0) return null;
  return (
    <Answer id={id} title={title} live={false} className={PAINT_CLASS.coral}>
      <ul className={cn(ANSWER_LIST, "wrap-anywhere")}>
        {checks.map((check) => (
          <Check key={check.id} kind={check.status === "fail" ? "bad" : "half"} check={check}>
            {check.fix ? (
              <p className="mt-1 text-pretty">
                <span className="font-medium">{howToFix}</span> {check.fix}
              </p>
            ) : null}
          </Check>
        ))}
      </ul>
    </Answer>
  );
}

function Check({
  kind,
  check,
  children,
}: {
  kind: "good" | "half" | "bad";
  check: RecruiterCheck;
  children?: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
      <span className="mt-0.5">
        <Mark kind={kind} />
      </span>
      <div>
        <h3 className="font-semibold">{check.title}</h3>
        <p className="text-pretty text-muted">{check.detail}</p>
        {children}
      </div>
    </li>
  );
}

const STRIP = { failed: "bg-paint-coral-ink", warned: "bg-paint-coral", passed: "bg-(--paint)" };

export function FileCounts({
  id,
  ...counts
}: Record<keyof typeof STRIP, number> & { id?: string }) {
  const { review } = useMessages("studio");
  const format = useFormat();
  const forms = { failed: review.problems, warned: review.warnings, passed: review.filePassed };
  const keys = ["failed", "warned", "passed"] as const;
  return (
    <div className="flex flex-col gap-4">
      <div
        id={id}
        className="grid grid-cols-3 gap-4 max-sm:grid-cols-[1fr_1fr_min-content] max-sm:gap-3"
      >
        {keys.map((key) => (
          <Count
            key={key}
            count={counts[key]}
            text={countText(format, forms[key], counts[key])}
            format={format}
          />
        ))}
      </div>
      <div aria-hidden className="flex gap-1.25">
        {keys.flatMap((key) =>
          Array.from({ length: counts[key] }, (_, i) => (
            <span key={key + i} className={cn("h-1.75 flex-1 rounded-full", STRIP[key])} />
          )),
        )}
      </div>
    </div>
  );
}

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
  const { checks: words } = useMessages("studio");
  const translated = useProvidedMessages("fileChecks");
  const format = useFormat();
  const checks = report.checks.map((check) =>
    translated ? localizeCheck(check, translated, format.locale) : check,
  );
  const found = checks
    .filter((check) => check.status !== "pass" && !isUnread(check))
    .map((check, i, all) =>
      all.findIndex(({ fix }) => fix === check.fix) < i ? { ...check, fix: null } : check,
    );
  const failed = found.filter((check) => check.status === "fail");
  const warned = found.filter((check) => check.status === "warn");
  const passed = checks.filter((check) => check.status === "pass");
  // A scan has no text to edit.
  const readable = report.readText.trim() !== "";

  const passedCard = passed.length ? (
    <Answer live={false} id="passed-title" title={t.report.passed}>
      <ul
        className={cn(
          ANSWER_LIST,
          "wrap-anywhere",
          found.length > 0 && "gap-x-10 lg:grid lg:grid-cols-2 lg:divide-y-0 lg:border-y-0",
        )}
      >
        {passed.map((check) => (
          <Check key={check.id} kind="good" check={check} />
        ))}
      </ul>
    </Answer>
  ) : null;

  return (
    <div data-tool="" className="flex flex-col gap-5 max-sm:gap-4">
      <section
        ref={ref}
        tabIndex={-1}
        aria-labelledby="report-title"
        aria-describedby="report-counts"
        className="grid scroll-mt-20 items-center gap-x-10 gap-y-6 rounded-[20px] bg-(--soft) p-7 outline-hidden max-sm:p-4.5 lg:grid-cols-2"
      >
        <div className="flex flex-col items-start gap-4">
          <h2
            id="report-title"
            className="line-clamp-3 font-display text-[28px]/[1.2] tracking-[-0.015em] wrap-anywhere text-ink max-sm:text-[24px]"
            title={file.name}
          >
            {file.name}
          </h2>
          <SiteButton variant="ghost" onClick={onReset}>
            {t.report.again}
          </SiteButton>
        </div>
        <FileCounts
          id="report-counts"
          failed={failed.length}
          warned={warned.length}
          passed={passed.length}
        />
        {checks.some(isUnread) ? (
          <p className="text-[15px]/6 text-pretty text-ink lg:col-span-2">{t.report.unread}</p>
        ) : null}
      </section>
      <div className="grid gap-5 max-sm:gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5 *:last:flex-1 max-sm:gap-4">
          <Findings id="problems-title" title={words.fail} checks={failed} />
          <Findings id="warnings-title" title={words.warn} checks={warned} />
          {found.length > 0 ? null : passedCard}
          {readable ? <OpenInBuilder file={file} t={t.builder} /> : null}
        </div>
        <ReadText report={report} />
      </div>
      {found.length > 0 ? passedCard : null}
    </div>
  );
}

function ReadText({ report }: { report: RecruiterReport }) {
  const { counts, readText: t } = useMessages("studio");
  const format = useFormat();
  const text = report.readText.replace(/\r\n?/g, "\n").trimEnd();
  return (
    <Answer
      live={false}
      id="read-title"
      title={t.title}
      className={cn(text && "lg:h-0 lg:min-h-[max(100%,480px)] lg:*:last:min-h-0")}
    >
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
          className="max-h-96 min-h-0 flex-1 overflow-auto border-y border-border py-3 font-mono text-[13.5px]/5.5 text-ink focus-visible:outline-2 focus-visible:outline-accent lg:max-h-none"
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
    <div className="flex flex-1 flex-col items-start gap-3.5 rounded-[20px] bg-(--soft) p-7 max-sm:p-4.5">
      <p className="text-[16px]/6 text-pretty text-ink">{t.body}</p>
      {failed ? <WorkError>{t.failed}</WorkError> : null}
      <SiteButton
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
