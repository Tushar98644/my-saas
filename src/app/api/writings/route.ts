import { accountRoute, bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { planIncludes } from "@/config/plans";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { log } from "@/lib/log";
import { createWriting, listWritings } from "@/features/letters/lib/records";
import {
  WRITING_LIMITS,
  type WritingResponse,
  type WritingsResponse,
} from "@/features/letters/lib/schema";
import { BeforeSchema, CreateWritingSchema } from "@/features/letters/lib/validation";
import { requirePlanFeature } from "../metered-free";
import { INVALID, NOT_FOUND, SIGN_IN, tooMany, WRITES } from "./shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const count = new Intl.NumberFormat("en-US");

export const GET = userRoute(
  {
    signIn: SIGN_IN,
    name: "writings.list",
    failed: "Couldn't load your cover letters. Please try again.",
  },
  async (user, req: Request) => {
    const from = new URL(req.url).searchParams.get("before");
    const before = from === null ? null : BeforeSchema.safeParse(from);
    if (before?.success === false) return fail("bad_request", NOT_FOUND, 400, NO_STORE);
    const response: Omit<WritingsResponse, "ok"> = await listWritings(user.id, before?.data);
    return ok(response, { headers: NO_STORE });
  },
);

export const POST = accountRoute(
  {
    signIn: SIGN_IN,
    name: "writings.create",
    failed: "Couldn't save that. Please try again.",
    limit: () => WRITES,
    counted: (plan) => planIncludes(plan, "letter"),
    tooMany,
  },
  async ({ user }, req: Request) => {
    const locked = requirePlanFeature(user, "letter");
    if (locked) return locked;
    const data = await bodyOf(req, CreateWritingSchema, INVALID);
    const result = await createWriting(user.id, data);
    if (result.status === "no_user") return fail("unauthorized", SIGN_IN, 401);
    if (result.status === "limit_reached") {
      log.info("writings.limit_reached", { max: WRITING_LIMITS.perUser });
      return fail(
        "bad_request",
        `You can keep up to ${count.format(WRITING_LIMITS.perUser)} cover letters. Delete some old ones on your Applications page to save more.`,
        400,
      );
    }
    const response: Omit<WritingResponse, "ok"> = { writing: result.writing };
    return ok(response, { status: 201 });
  },
);
