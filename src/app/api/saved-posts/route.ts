import { userRoute } from "@/features/auth/lib/user-route";
import { NO_STORE, ok } from "@/lib/api/respond";
import { listSavedPosts } from "@/features/extension/lib/posts";
import type { SavedPostsResponse } from "@/features/extension/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Jobs saved from Otto for Chrome, for the board's To apply column; the post text stays behind.
export const GET = userRoute(
  {
    signIn: "Sign in to see your saved jobs.",
    name: "saved_posts.list",
    failed: "Couldn't load your saved jobs. Please try again.",
  },
  async (user) => {
    const response: Omit<SavedPostsResponse, "ok"> = { posts: await listSavedPosts(user.id) };
    return ok(response, { headers: NO_STORE });
  },
);
