import { api } from "@/lib/api/client";

export type ShownPost = { text: string; cut: boolean };

// A job's description as this visitor may read it: all of it signed in, else its first lines and `cut`.
export async function readShownPost(id: string, signedIn: boolean): Promise<ShownPost> {
  if (signedIn) return { text: (await api.jobPost(id)).text.trim(), cut: false };
  const res = await fetch(`/api/board/${encodeURIComponent(id)}/post`);
  if (!res.ok) throw new Error(`post ${res.status}`);
  return (await res.json()) as ShownPost;
}
