import { api, ApiClientError } from "@/lib/api/client";

// url: where to apply, for an account whose plan shows it.
export type ShownPost = { text: string; cut: boolean; url?: string | null };

// A job's description as this visitor may read it: all of it signed in, else its first lines and `cut`.
export async function readShownPost(
  id: string,
  signedIn: boolean,
  signal?: AbortSignal,
): Promise<ShownPost> {
  if (signedIn) {
    const { text, job } = await api.jobPost(id, signal);
    return { text: text.trim(), cut: false, url: job.url ?? null };
  }
  const res = await fetch(`/api/board/${encodeURIComponent(id)}/post`, { signal });
  if (!res.ok)
    throw new ApiClientError(
      res.status < 500 ? "bad_request" : "server_error",
      `post ${res.status}`,
      res.status,
    );
  return (await res.json()) as ShownPost;
}
