import { userRoute } from "@/features/auth/lib/user-route";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { deleteSavedPost, getSavedPost } from "@/features/extension/lib/posts";
import type { SavedPostResponse } from "@/features/extension/lib/types";
import { PostIdSchema } from "@/features/extension/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGN_IN = "Sign in to see your saved jobs.";
const MISSING = "That saved job isn't here any more.";

type Context = { params: Promise<{ id: string }> };

async function postId(context: Context): Promise<string | null> {
  const parsed = PostIdSchema.safeParse((await context.params).id);
  return parsed.success ? parsed.data : null;
}

// The saved copy of a post, for Tailor and Letter opened from the extension.
export const GET = userRoute(
  {
    signIn: SIGN_IN,
    name: "saved_posts.read",
    failed: "Couldn't open that saved job. Please try again.",
  },
  async (user, _req: Request, context: Context) => {
    const id = await postId(context);
    const post = id ? await getSavedPost(user.id, id) : null;
    if (!post) return fail("not_found", MISSING, 404, NO_STORE);
    const response: Omit<SavedPostResponse, "ok"> = { post };
    return ok(response, { headers: NO_STORE });
  },
);

export const DELETE = userRoute(
  {
    signIn: SIGN_IN,
    name: "saved_posts.delete",
    failed: "Couldn't remove that job. Please try again.",
  },
  async (user, req: Request, context: Context) => {
    const id = await postId(context);
    if (id) await deleteSavedPost(user.id, id);
    return ok({ removed: true }, { headers: NO_STORE });
  },
);
