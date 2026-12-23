"use client";

import type { QueryClient } from "@tanstack/react-query";
import type { JobMatchesResponse } from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { JOB_MATCHES_STALE_MS, workProfileQuery } from "@/lib/queries/options";
import type { Resume } from "@/features/resume/lib/schema";
import { rememberAsk } from "@/features/jobs/components/last-ask";
import { openingMatchesRequest } from "@/features/jobs/components/match-request";
import { prefetchedMatches } from "@/features/jobs/components/use-job-matches";
import { defaultResumeId } from "@/features/jobs/components/view";

// The same request and cache entry as the Jobs tab's opening list, so opening Jobs after this is instant.
export async function loadHomeMatches(
  client: QueryClient,
  userId: string,
  resumes: readonly Resume[],
  own: ReadonlySet<string>,
): Promise<JobMatchesResponse | null> {
  const id = defaultResumeId(resumes);
  if (!id || !own.has(id)) return null;
  const work = await client.ensureQueryData(workProfileQuery(userId));
  const body = openingMatchesRequest(
    resumes.find((resume) => resume.id === id) ?? null,
    work,
    Date.now(),
  );
  if (!body) return null;
  rememberAsk("dashboard", body);
  return client.fetchQuery({
    queryKey: queryKeys.jobMatches(userId, body, work.profile),
    queryFn: () => prefetchedMatches(body),
    staleTime: JOB_MATCHES_STALE_MS,
  });
}
