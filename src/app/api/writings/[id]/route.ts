import { bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { updateWriting } from "@/features/letters/lib/records";
import type { WritingResponse } from "@/features/letters/lib/schema";
import { UpdateWritingSchema, WritingIdSchema } from "@/features/letters/lib/validation";
import { NOT_FOUND, SIGN_IN, writeLimited } from "../shared";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

// Another account's id gets the same 404 as a missing one, so ids can't be probed.
export const PATCH = userRoute(
  {
    signIn: SIGN_IN,
    name: "writings.update",
    failed: "Couldn't save that edit. Please try again.",
  },
  async (user, req: Request, { params }: Context) => {
    const { id } = await params;
    if (!WritingIdSchema.safeParse(id).success) return fail("not_found", NOT_FOUND, 404);
    const limited = await writeLimited(user.id);
    if (limited) return limited;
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
