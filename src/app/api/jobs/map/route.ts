import { bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { getDb } from "@/db/client";
import { NO_STORE, ok } from "@/lib/api/respond";
import { readWorkProfile } from "@/features/eligibility/lib/records";
import { uiLocaleOf } from "@/i18n/request";
import { jobLangsFor } from "@/features/jobs/lib/feed/job-langs";
import { mapCompanies } from "@/features/jobs/lib/feed/map";
import type { JobMapResponse } from "@/features/jobs/lib/feed/types";
import { JobMapRequestSchema } from "@/features/jobs/lib/feed/validation";
import { limitPerMinute } from "@/lib/api/limits";
import { requireProTool } from "../../pro-tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 20;

// The body holds skills, titles and years read in the browser, and at most a point rounded to about 1 km; none is stored.
export const POST = userRoute(
  {
    signIn: "Sign in to see jobs that match your resume.",
    name: "jobs.map",
    failed: "Couldn't load the map right now. Please try again.",
  },
  async (user, req: Request) => {
    const locked = requireProTool(user, "jobs");
    if (locked) return locked;
    const limited = limitPerMinute(`jobs-map:user:${user.id}`, PER_MINUTE);
    if (limited) return limited;
    const data = await bodyOf(
      req,
      JobMapRequestSchema,
      "Those filters didn't work. Reset them and try again.",
    );
    const [db, work] = await Promise.all([getDb(), readWorkProfile(user.id)]);
    const result: Omit<JobMapResponse, "ok"> = await mapCompanies(db, {
      profile: data.profile,
      filters: data.filters,
      lookingFor: data.lookingFor,
      workProfile: work?.profile ?? null,
      langs: jobLangsFor(data.lookingFor?.langs, uiLocaleOf(req)),
      now: Date.now(),
    });
    return ok(result, { headers: NO_STORE });
  },
);
