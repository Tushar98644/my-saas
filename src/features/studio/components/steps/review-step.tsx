"use client";

import { ArrowRight, FilePlus, Info, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { roomForResume } from "@/features/account/components/upgrade/pro-tools";
import { upgradeLink } from "@/features/account/components/upgrade/upgrade-interval";
import { useAccountGate, useResumeAfterSignIn } from "@/features/account/components/account-gate";
import { refreshMe, useMe } from "@/features/account/components/use-me";
import { OttoNote } from "@/components/mascot/otto-note";
import { expectFirstMatches } from "@/features/onboarding/components/setup/first-matches";
import { ROUTES } from "@/components/site/routes";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status";
import {
  RecruiterReportView,
  ReportCounts,
} from "@/features/resume/components/checks/recruiter-report";
import { FixFirst, type FixFirstEntry } from "@/features/studio/components/fix-first";
import { track } from "@/lib/analytics/client";
import { TrackView } from "@/lib/analytics/track-view";
import type { RecruiterCheck, RecruiterReport } from "@/features/resume/lib/checks/types";
import {
  MAX_TOP,
  reviewResume,
  type ResumeReview,
  type ReviewItem,
} from "@/features/resume/lib/lint/review";
import { localizeReview } from "@/features/resume/lib/lint/review-text";
import { nextPlan, PLANS, PRO_TRIAL } from "@/config/plans";
import { useFormat, useLocale, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { isBlankResume } from "@/features/resume/lib/ops";
import { emptyResume } from "@/features/resume/lib/schema";
import {
  useActiveReport,
  useActiveResume,
  useStudioStore,
} from "@/features/resume/lib/store/resume-store";
import { countText } from "../count";
import { useReadByRules } from "../import-notes";
import { reviewOverall } from "../otto";
import { GuestJobs } from "../review/guest-jobs";
import { GUEST_SAVE_KIND, GuestSave, showGuestSave } from "../review/guest-save";
import { useGuestJobs } from "../review/use-guest-jobs";
import { RereadNote } from "../review/reread-note";
import { HiringSystemsPanel } from "../review/hiring-systems-panel";
import { openTarget, targetLabel } from "../review/open-target";
import { useCheckText } from "../review/use-check-text";
import { reviewItemDomId, WordsChecks } from "../review/words-checks";
import { STEP_BAR_CLASSES } from "../step-bar";
import { resetWhenIn } from "../usage";

type Studio = Messages["studio"];

// Kept across Google's reload, so the sign-in from the matches lands on Jobs.
const GUEST_JOBS_KIND = "guest-jobs";

function isScanned(report: RecruiterReport): boolean {
  return report.checks.some((check) => check.id === "text-layer" && check.status === "fail");
}

export function ReviewStep() {
  const resume = useActiveResume();
  const report = useActiveReport();
  const setStep = useStudioStore((s) => s.setStep);
  const addResume = useStudioStore((s) => s.addResume);
  const removeResume = useStudioStore((s) => s.removeResume);
  const readBy = useReadByRules(resume?.id ?? null);
  const { me, user, loading } = useMe();
  const gate = useAccountGate();
  const router = useRouter();
  // Back from Google, the "you're in" note; the cloud sync then saves the resume to the account.
  useResumeAfterSignIn(GUEST_SAVE_KIND, () => {});
  useResumeAfterSignIn(GUEST_JOBS_KIND, ({ resume: id }) => openJobs(id));
  // Signed out after an upload (never a sample or a scan): the first real matches under the counts.
  const guest = showGuestSave({ user, loading }, report ? isScanned(report) : true);
  const guestJobs = useGuestJobs(resume, guest && resume?.source === "import");
  const upgradeTo = nextPlan(user?.plan ?? "free");
  const [tab, setTab] = useState("checks");
  const lint = useMessages("lint");
  const locale = useLocale();
  const checkText = useCheckText();
  const review = useMemo(
    () => (resume ? localizeReview(reviewResume(resume), lint, locale) : null),
    [resume, lint, locale],
  );
  const studio = useMessages("studio");
  const t = studio.review;
  const format = useFormat();

  // Signed in from "See all matches": the resume goes up with the cloud sync, and Jobs opens on its deck.
  function openJobs(id: string | undefined) {
    if (id) expectFirstMatches(id);
    void refreshMe();
    router.push(ROUTES.dashboardJobs);
  }

  function showGroup(id: ReviewItem["id"]) {
    setTab("checks");
    window.requestAnimationFrame(() => {
      const group = document.getElementById(reviewItemDomId(id));
      if (!(group instanceof HTMLDetailsElement)) return;
      group.open = true;
      group.scrollIntoView({ block: "start" });
      group.querySelector("summary")?.focus({ preventScroll: true });
    });
  }

  if (!resume || !report || !review) {
    return (
      <EmptyState
        titleAs="h2"
        title={t.empty}
        description={t.emptyDetail}
        action={<Button onClick={() => setStep("upload")}>{studio.uploadResume}</Button>}
      />
    );
  }

  const scanned = isScanned(report);

  // A scan reads as an empty resume, so starting over replaces it instead of taking Free's one slot.
  const blankScan = scanned && isBlankResume(resume, user?.email) ? resume.id : null;

  async function startFromScratch() {
    if (blankScan) removeResume(blankScan);
    else if (!(await roomForResume())) return;
    addResume(emptyResume());
    setStep("fix");
  }

  async function saveAsGuest(problems: number) {
    track("guest_save_clicked", { problems });
    if (await gate.requireUser(t.guestSave.reason, { kind: GUEST_SAVE_KIND })) void refreshMe();
  }

  async function seeGuestJobs(id: string) {
    track("guest_jobs_save_clicked");
    const action = { kind: GUEST_JOBS_KIND, ids: { resume: id } };
    if (await gate.requireUser(t.guestJobs.reason, action)) openJobs(id);
  }

  return (
    <div className="flex flex-col gap-8">
      <TrackView
        event="recruiter_view_seen"
        props={{
          checks: report.checks.length,
          problems: report.counts.fail,
          warnings: report.counts.warn,
        }}
        once={resume.id}
      />
      <div className="flex flex-col gap-4">
        <OttoNote
          meta={readMeta(studio, format, report)}
          message={
            scanned
              ? studio.otto.review.scanned
              : reviewOverall(studio.otto, format, report.counts, wordsToFix(review))
          }
        >
          {scanned ? (
            <>
              <Button onClick={() => void startFromScratch()}>
                <FilePlus />
                {t.scratch}
              </Button>
              <Button variant="secondary" onClick={() => setStep("upload")}>
                <Upload />
                {t.anotherFile}
              </Button>
            </>
          ) : null}
        </OttoNote>
        <ReportCounts counts={report.counts} words={wordsToFix(review)} />
        {guest && guestJobs.status !== "none" && resume.source === "import" ? (
          <GuestJobs
            data={guestJobs.status === "ready" ? guestJobs.data : null}
            onSee={() => void seeGuestJobs(resume.id)}
            onSave={() => void saveAsGuest(report.counts.fail)}
          />
        ) : guest ? (
          <GuestSave
            problems={report.counts.fail}
            onSave={() => void saveAsGuest(report.counts.fail)}
          />
        ) : null}
        {readBy === "rules_past_allowance" ? (
          <p className="flex items-start gap-2 text-sm text-muted">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {t.basicReader}{" "}
              {upgradeTo ? (
                <Link
                  href={upgradeLink(me, upgradeTo, ROUTES.studio)}
                  className="font-medium text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink"
                >
                  {(user?.plan ?? "free") === "free" && me?.billing.trial !== false
                    ? fmt(t.trialForAi, { plan: PLANS[PRO_TRIAL.plan].name, days: PRO_TRIAL.days })
                    : t.upgradeForAi}
                </Link>
              ) : (
                fmt(t.aiBack, { when: resetWhenIn(studio.usage, format, me?.period) })
              )}
            </span>
          </p>
        ) : readBy === "rules" ? (
          <p className="flex items-start gap-2 text-sm text-muted">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            {process.env.NODE_ENV === "production" ? t.readByRules : studio.otto.demoMode}
          </p>
        ) : readBy === "rules_read_well" ? (
          <RereadNote resumeId={resume.id} />
        ) : null}
      </div>

      {scanned ? null : (
        <FixFirst
          items={fixFirstItems(studio, report, review, resume.id, showGroup, checkText)}
          description={t.fixFirstDetail}
          empty={<StatusPill status="pass">{t.nothingUrgent}</StatusPill>}
        />
      )}

      <RecruiterReportView
        report={report}
        lead={scanned ? null : <WordsChecks resumeId={resume.id} review={review} />}
        tab={tab}
        onTabChange={setTab}
      />

      <HiringSystemsPanel />

      {scanned ? null : (
        <div data-tour-edge className={STEP_BAR_CLASSES}>
          <Button variant="ghost" onClick={() => setStep("tailor")}>
            {t.skipToTailor}
          </Button>
          <Button onClick={() => setStep("fix")} className="flex-1 sm:flex-none">
            <span>
              {t.nextFix.before}
              <span className="max-sm:sr-only">{t.nextFix.wide}</span>
              {t.nextFix.after}
            </span>
            <ArrowRight />
          </Button>
        </div>
      )}
      {gate.dialogs}
    </div>
  );
}

function wordsToFix(review: ResumeReview): number {
  return review.items.filter((item) => item.severity === "high").length;
}

function fixFirstItems(
  studio: Studio,
  report: RecruiterReport,
  review: ResumeReview,
  resumeId: string,
  showGroup: (id: ReviewItem["id"]) => void,
  checkText: (check: RecruiterCheck) => RecruiterCheck,
): FixFirstEntry[] {
  const file = (status: "fail" | "warn") =>
    report.checks
      .filter((check) => check.status === status)
      .map(checkText)
      .map((check) => ({ key: check.id, title: check.title, reason: check.fix ?? check.detail }));
  const words = (high: boolean) =>
    review.top
      .filter((item) => (item.severity === "high") === high)
      .map((item) => ({
        key: item.id,
        title: item.title,
        reason: item.reason,
        action:
          item.lines.length + item.more > 1
            ? {
                label: fmt(studio.review.seeLines, { count: item.lines.length + item.more }),
                onClick: () => showGroup(item.id),
              }
            : {
                label: targetLabel(studio.targets, item.target),
                onClick: () => openTarget(resumeId, item.target),
              },
      }));
  return [...file("fail"), ...words(true), ...file("warn"), ...words(false)].slice(0, MAX_TOP);
}

function readMeta(studio: Studio, format: Format, report: RecruiterReport): string {
  return fmt(studio.review.readMeta, {
    pages: countText(format, studio.counts.pages, report.pageCount),
    words: countText(format, studio.counts.words, report.wordCount),
  });
}
