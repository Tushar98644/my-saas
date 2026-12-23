import { hasProTools } from "@/config/plans";
import { accountRoute, type NoParts } from "@/features/auth/lib/user-route";
import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { countLinks, dailyJobs, tooManyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { companyJobs } from "@/features/jobs/lib/match/map";
import type { CompanyJobsResponse } from "@/features/jobs/lib/types";
import { limitPerMinute } from "@/lib/api/limits";
import { requireProTool } from "../../pro-tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 20;
const MAX_NAME_CHARS = 200;

export const GET = accountRoute<NoParts, [Request]>(
  {
    signIn: "Sign in to see this company.",
    name: "jobs.company",
    failed: "Couldn't load this company. Please try again.",
    counted: hasProTools,
    limit: () => dailyJobs("links"),
    tooMany: tooManyJobs,
  },
  async ({ user }, req) => {
    const locked = requireProTool(user, "jobs");
    if (locked) return locked;
    const name = (new URL(req.url).searchParams.get("name") ?? "").trim();
    if (!name || name.length > MAX_NAME_CHARS)
      return fail("bad_request", "That company name didn't work.", 400, NO_STORE);
    const limited = limitPerMinute(`jobs-company:user:${user.id}`, PER_MINUTE);
    if (limited) return limited;
    const found = await companyJobs(await getDb(), name, Date.now());
    if (!found) return fail("not_found", "This company has no open jobs here now.", 404, NO_STORE);
    await countLinks(user.id, found.jobs.length - 1);
    const response: Omit<CompanyJobsResponse, "ok"> = found;
    return ok(response, { headers: NO_STORE });
  },
);
