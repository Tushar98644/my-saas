import type { JobMatchesRequestBody } from "@/lib/api/types";
import type { WorkProfile } from "@/features/eligibility/lib/profile";

// Resource first, then account: invalidating by the first part drops it for every account.

export const APPLICATIONS = ["applications"] as const;
export const SAVED_JOBS = ["saved-jobs"] as const;
// The board's bookmarks: the same jobs as ids. Not under SAVED_JOBS, whose changes expect a list of jobs.
export const SAVED_JOB_IDS = ["saved-job-ids"] as const;
export const SAVED_POSTS = ["saved-posts"] as const;
export const WRITINGS = ["writings"] as const;
export const WORK_PROFILE = ["work-profile"] as const;
export const JOB_MATCHES = ["job-matches"] as const;
export const BILLING_HISTORY = ["billing-history"] as const;
export const CREDIT = ["credit"] as const;
export const EXTENSION_CONNECTION = ["extension-connection"] as const;

export const queryKeys = {
  applications: (userId: string) => [...APPLICATIONS, userId] as const,
  savedJobs: (userId: string) => [...SAVED_JOBS, userId] as const,
  savedJobIds: (userId: string) => [...SAVED_JOB_IDS, userId] as const,
  savedPosts: (userId: string) => [...SAVED_POSTS, userId] as const,
  writings: (userId: string) => [...WRITINGS, userId] as const,
  workProfile: (userId: string) => [...WORK_PROFILE, userId] as const,
  applicationThread: (userId: string, id: string) => ["application-thread", userId, id] as const,
  extensionConnection: (userId: string) => [...EXTENSION_CONNECTION, userId] as const,
  // A plan change shows up in /api/me first, so the plan's state is part of the key.
  billingHistory: (userId: string, planState: string) =>
    [...BILLING_HISTORY, userId, planState] as const,
  // A spend or top-up changes the balance in /api/me first, so the balance is part of the key.
  credit: (userId: string, balanceCents: number) => [...CREDIT, userId, balanceCents] as const,
  // The server also reads the saved work profile ("Likely blocked"), so it's part of the key.
  jobMatches: (userId: string, body: JobMatchesRequestBody, workProfile: WorkProfile | null) =>
    [...JOB_MATCHES, userId, body, workProfile] as const,
};

// The board's last fit, kept in the tab (board/components/data/queries.ts).
export const FIT_KEY = "otto.fit.1";
// The same for the job facts on My jobs (features/jobs/components/use-job-facts.ts).
export const FACTS_KEY = "otto.facts.1";
// The opening Jobs list last shown (matches-memory.ts), and what the pages with matches last asked (last-ask.ts).
export const MATCHES_KEY = "otto-job-matches-v1";
export const ASKS_KEY = "otto.asks.1";
