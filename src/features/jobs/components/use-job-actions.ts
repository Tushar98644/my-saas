"use client";

import { useEffect, useRef, useState } from "react";
import { loggedToast } from "@/features/applications/components/undo";
import { failToast } from "@/features/account/components/fail-toast";
import { roomForApplication } from "@/features/account/components/upgrade/pro-tools";
import { openUpgradePrompt } from "@/features/account/components/upgrade/upgrade-prompt";
import { rememberJobOrigin, type JobOrigin } from "@/features/tailor/components/job/job-origin";
import { queueJobForTailor, type QueuedJob } from "@/features/tailor/components/session";
import { toast } from "@/components/ui/toast";
import { SAVED_JOB_LIMITS } from "@/config/plans";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { limitReached } from "@/lib/analytics/free-limit";
import { isApiError } from "@/lib/api/account";
import { api } from "@/lib/api/client";
import type {
  Application,
  JobMatchesResponse,
  MatchActionInput,
  MatchedJob,
} from "@/lib/api/types";
import type { AskedAppliedAnswer, FeedJob } from "@/features/jobs/lib/types";
import type { Resume } from "@/features/resume/lib/schema";
import type { CopyRef } from "@/features/resume/lib/sync/api-types";
import { getQueryClient } from "@/lib/queries/client";
import { forgetPassedMatch } from "@/lib/queries/matches-memory";
import { jobPostQuery } from "@/lib/queries/options";
import { forgetSavedJobs } from "@/features/applications/components/board/use-board-extras";
import { formatDay } from "@/features/dashboard/components/i18n";
import type { StudioActions } from "@/features/dashboard/components/use-studio-actions";
import type { OpenedJobRef } from "./applied-prompt";
import { logJobApplied } from "./job-actions";
import type { SavedMark } from "./use-job-matches";
import { answerAppliedPrompt, rememberOpenedJob } from "./use-opened-jobs";
import { readsLink, tailoredFor } from "./view";

// A post the reader has just fetched is used as it is; a failed read is not asked again.
const readPost = (id: string) => getQueryClient().fetchQuery({ ...jobPostQuery(id), retry: false });

function savedFull(): void {
  limitReached("saved_jobs");
  openUpgradePrompt("saved");
}

type JobActionsInput = {
  data: JobMatchesResponse | null;
  resume: Resume | null;
  copies: readonly CopyRef[];
  applications: Application[];
  userId: string | null;
  patch: (change: (data: JobMatchesResponse) => JobMatchesResponse, mark: SavedMark) => void;
  actions: StudioActions;
  free: boolean;
};

export function useJobActions({
  data,
  resume,
  copies,
  applications,
  userId,
  patch,
  actions,
  free,
}: JobActionsInput) {
  const t = useMessages("jobs").actions;
  const format = useFormat();
  const [busy, setBusy] = useState<{ id: string; action: "apply" | "tailor" } | null>(null);
  const saveQueue = useRef(new Map<string, Promise<void>>());
  const savedCount = useRef(data?.savedCount ?? 0);
  const countAnswers = useRef(0);
  useEffect(() => {
    if (data) savedCount.current = data.savedCount;
  }, [data]);

  function note(
    job: { id: string },
    kind: MatchActionInput["kind"],
    detail: Pick<MatchActionInput, "reason" | "answer"> = {},
  ) {
    if (!data) return;
    const shown = data.jobs.find((item) => item.id === job.id);
    if (!shown && kind !== "asked_applied") return;
    if (kind === "not_fit") forgetPassedMatch(job.id);
    void api
      .jobEvent({
        kind,
        jobId: job.id,
        requestId: shown ? data.requestId : null,
        position: shown?.position ?? null,
        label: shown?.match.label ?? null,
        variant: data.variant,
        resumeHash: shown ? data.resumeHash : null,
        reason: detail.reason ?? null,
        answer: detail.answer ?? null,
      })
      .catch(() => undefined);
  }

  function startTailor(
    job: FeedJob,
    text: string,
    posting: QueuedJob["posting"],
    from: JobOrigin | null,
  ) {
    rememberJobOrigin(job.id, from);
    queueJobForTailor({
      link: job.url,
      title: job.title,
      company: job.company,
      location: job.location,
      text,
      postedAt: job.postedAt,
      readLink: readsLink(job),
      jobId: job.id,
      posting,
    });
    if (resume) actions.open(resume.id, "tailor");
    else setBusy(null);
  }

  async function tailor(job: MatchedJob, from: JobOrigin | null = "matches") {
    if (!resume) return;
    note(job, "tailor");
    setBusy({ id: job.id, action: "tailor" });
    let text = "";
    let posting: QueuedJob["posting"];
    try {
      const post = await readPost(job.id);
      text = post.text;
      posting = post.posting ?? undefined;
    } catch (error) {
      if (!job.url || !readsLink(job)) {
        setBusy(null);
        failToast(t.cantOpen, error);
        return;
      }
    }
    startTailor(job, text, posting, from);
  }

  function closedToast() {
    toast({ title: t.closed, description: t.otherMatches });
  }

  async function tailorById(id: string, from: JobOrigin | null) {
    const shown = data?.jobs.find((item) => item.id === id);
    if (shown) {
      if (tailoredFor(copies, shown)) openTailored(shown, from);
      else if (shown.closed) closedToast();
      else await tailor(shown, from);
      return;
    }
    setBusy({ id, action: "tailor" });
    try {
      const post = await readPost(id);
      const copy = tailoredFor(copies, post.job);
      if (copy) {
        rememberJobOrigin(id, from);
        actions.open(copy.id, "download");
        return;
      }
      if (post.job.closed) {
        setBusy(null);
        closedToast();
        return;
      }
      startTailor(post.job, post.text, post.posting ?? undefined, from);
    } catch (error) {
      setBusy(null);
      failToast(t.cantOpen, error);
    }
  }

  function openTailored(job: MatchedJob, from: JobOrigin | null = "matches") {
    const copy = tailoredFor(copies, job);
    if (!copy) return;
    rememberJobOrigin(job.id, from);
    actions.open(copy.id, "download");
  }

  // Clicks on one job queue up so a quick save-unsave reaches the server in order.
  function toggleSave(job: MatchedJob) {
    if (free && !job.saved && savedCount.current >= SAVED_JOB_LIMITS.free) {
      savedFull();
      return;
    }
    const save = !job.saved;
    const show = (saved: boolean, count: number) => {
      savedCount.current = Math.max(0, count);
      const mark = { jobId: job.id, saved, savedCount: savedCount.current };
      patch(
        (current) => ({
          ...current,
          savedCount: mark.savedCount,
          jobs: current.jobs.map((item) => (item.id === job.id ? { ...item, saved } : item)),
        }),
        mark,
      );
    };
    const step = save ? 1 : -1;
    const answersBefore = countAnswers.current;
    show(save, savedCount.current + step);
    const previous = saveQueue.current.get(job.id) ?? Promise.resolve();
    const next = previous.then(async () => {
      try {
        const res = save ? await api.saveJob(job.id) : await api.unsaveJob(job.id);
        if (res.saved) note(job, "save");
        countAnswers.current += 1;
        show(res.saved, res.savedCount);
      } catch (error) {
        // Only this job goes back: others may have been saved since.
        const counted = countAnswers.current === answersBefore;
        show(job.saved, savedCount.current - (counted ? step : 0));
        if (isApiError(error, "upgrade_required")) savedFull();
        else failToast(save ? t.cantSave : t.cantRemove, error);
      } finally {
        forgetSavedJobs();
      }
    });
    saveQueue.current.set(job.id, next);
  }

  async function markApplied(job: OpenedJobRef): Promise<"logged" | "blocked" | "failed"> {
    if (!(await roomForApplication(applications.length))) return "blocked";
    const sent = tailoredFor(copies, job) ?? resume;
    setBusy({ id: job.id, action: "apply" });
    try {
      const application = await logJobApplied(job, sent);
      note(job, "applied");
      if (userId) answerAppliedPrompt(userId, job.id, "yes");
      loggedToast(application, {
        title: fmt(t.markedAt, { company: application.company }),
        remind: (at) => fmt(t.remind, { day: formatDay(format, at, at) }),
        cantUndo: t.cantUndo,
      });
      return "logged";
    } catch (error) {
      failToast(t.cantLog, error);
      return "failed";
    } finally {
      setBusy(null);
    }
  }

  function openJob(job: MatchedJob) {
    note(job, "open");
    if (userId) rememberOpenedJob(userId, job);
  }

  async function answerApplied(job: OpenedJobRef, answer: AskedAppliedAnswer) {
    if (!userId) return;
    if (answer === "yes" && (await markApplied(job)) === "failed") return;
    answerAppliedPrompt(userId, job.id, answer);
    note(job, "asked_applied", { answer });
  }

  return {
    busy,
    note,
    tailor,
    tailorById,
    openTailored,
    toggleSave,
    markApplied,
    openJob,
    answerApplied,
  };
}
