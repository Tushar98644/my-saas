"use client";

import type { Application } from "@/lib/api/types";
import type { FeedJob } from "@/features/jobs/lib/types";
import { resumeTitle } from "@/features/resume/lib/ops";
import type { CopyRef } from "@/features/resume/lib/sync/api-types";
import { addApplication } from "@/features/applications/components/use-applications";

export function logJobApplied(
  job: Pick<FeedJob, "id" | "company" | "title" | "url">,
  sent: CopyRef | null,
): Promise<Application> {
  return addApplication({
    resumeId: sent?.id ?? null,
    resumeTitle: sent ? resumeTitle(sent).slice(0, 200) : "",
    company: job.company.slice(0, 200),
    role: job.title.slice(0, 200),
    jobUrl: job.url,
    jobId: job.id,
    appliedAt: Date.now(),
    status: "applied",
  });
}
