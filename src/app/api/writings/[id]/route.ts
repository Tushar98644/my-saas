import { accountRoute, bodyOf, userRoute, type NoParts } from "@/features/auth/lib/user-route";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { deleteWriting, updateWriting } from "@/features/letters/lib/records";
import type { WritingResponse } from "@/features/letters/lib/schema";
import { UpdateWritingSchema, WritingIdSchema } from "@/features/letters/lib/validation";
import { NOT_FOUND, SIGN_IN, tooMany, WRITES } from "../shared";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

const isId = async ({ params }: Context) => WritingIdSchema.safeParse((await params).id).success;

// Another account's id gets the same 404 as a missing one, so ids can't be probed.
export const PATCH = accountRoute<NoParts, [Request, Context]>(
  {
    signIn: SIGN_IN,
    name: "writings.update",
    failed: "Couldn't save that edit. Please try again.",
    limit: async (_req, context) => ((await isId(context)) ? WRITES : null),
    tooMany,
  },
  async ({ user }, req, context) => {
    const { id } = await context.params;
    if (!(await isId(context))) return fail("not_found", NOT_FOUND, 404);
    const data = await bodyOf(
      req,
      UpdateWritingSchema,
      "That edit couldn't be saved. Make it shorter and try again.",
    );
    const result = await updateWriting(user.id, id, data);
    if (result.status === "not_found") return fail("not_found", NOT_FOUND, 404);
    const response: Omit<WritingResponse, "ok"> = { writing: result.writing };
    return ok(response, { headers: NO_STORE });
  },
);

// On any plan: a lapsed account can still remove what it kept.
export const DELETE = userRoute(
  {
    signIn: SIGN_IN,
    name: "writings.delete",
    failed: "Couldn't delete that. Please try again.",
  },
  async (user, _req: Request, context: Context) => {
    if (await isId(context)) await deleteWriting(user.id, (await context.params).id);
    return ok({ removed: true }, { headers: NO_STORE });
  },
);
