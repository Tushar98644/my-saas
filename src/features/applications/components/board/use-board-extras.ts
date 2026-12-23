"use client";

import { useQuery } from "@tanstack/react-query";
import { useSessionUserId } from "@/features/account/components/sign-in/session-user";
import { api } from "@/lib/api/client";
import type { SavedPost } from "@/features/extension/lib/types";
import type { SavedJob } from "@/features/jobs/lib/types";
import { getQueryClient, useAppQueryClient } from "@/lib/queries/client";
import { JOB_MATCHES, SAVED_JOB_IDS, SAVED_JOBS, SAVED_POSTS } from "@/lib/queries/keys";
import { forgetMatches } from "@/lib/queries/matches-memory";
import { savedJobsQuery, savedPostsQuery, writingsQuery } from "@/lib/queries/options";
import type { Writing } from "@/features/letters/lib/schema";

export type BoardExtras = {
  savedJobs: SavedJob[];
  savedPosts: SavedPost[];
  writings: Writing[];
};

const NO_JOBS: SavedJob[] = [];
const NO_POSTS: SavedPost[] = [];
const NO_WRITINGS: Writing[] = [];

export function useBoardExtras(): BoardExtras {
  const userId = useSessionUserId() ?? "";
  const client = useAppQueryClient();
  const saved = useQuery({ ...savedJobsQuery(userId), enabled: userId !== "" }, client);
  const written = useQuery({ ...writingsQuery(userId), enabled: userId !== "" }, client);
  const posts = useQuery({ ...savedPostsQuery(userId), enabled: userId !== "" }, client);
  return {
    savedJobs: saved.data ?? NO_JOBS,
    savedPosts: posts.data ?? NO_POSTS,
    writings: written.data?.items ?? NO_WRITINGS,
  };
}

export function forgetSavedJobs(): void {
  const client = getQueryClient();
  void client.invalidateQueries({ queryKey: SAVED_JOBS });
  void client.invalidateQueries({ queryKey: SAVED_JOB_IDS });
  // Its posts say which of these jobs they are: read again when next shown.
  void client.invalidateQueries({ queryKey: SAVED_POSTS, refetchType: "none" });
}

export const restoreSavedJobs = forgetSavedJobs;

export function hideSavedJob(jobId: string): void {
  getQueryClient().setQueriesData<SavedJob[]>({ queryKey: SAVED_JOBS }, (list) =>
    list?.filter((item) => item.id !== jobId),
  );
}

// Matches marks saved jobs too, so its lists are read again and the one kept for a reload goes.
export async function removeSavedJob(jobId: string): Promise<void> {
  try {
    await api.unsaveJob(jobId);
  } finally {
    restoreSavedJobs();
    void getQueryClient().invalidateQueries({ queryKey: JOB_MATCHES });
    forgetMatches();
  }
}

// Gone from Saved at once; the delete waits for the undo toast, like an application's.
export function hideSavedPost(postId: string): void {
  getQueryClient().setQueriesData<SavedPost[]>({ queryKey: SAVED_POSTS }, (list) =>
    list?.filter((item) => item.id !== postId),
  );
}

export function restoreSavedPosts(): void {
  void getQueryClient().invalidateQueries({ queryKey: SAVED_POSTS });
}

export async function removeSavedPost(
  postId: string,
  options: { keepalive: boolean },
): Promise<void> {
  try {
    await api.removeSavedPost(postId, options);
  } finally {
    restoreSavedPosts();
  }
}
