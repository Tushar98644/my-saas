import { userRoute } from "@/features/auth/lib/user-route";
import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { listingRows } from "@/features/jobs/lib/read/records";
import { limitPerMinute } from "@/lib/api/limits";
import { requireProTool } from "../../pro-tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A public job list (company pages, /startup-jobs) is the same cached page for everyone, so it prints no apply
// links (src/features/jobs/lib/match/paywall.ts); a signed-in Pro member's browser asks here for the links of the rows shown.
const MAX_LINK_IDS = 100;
const PER_MINUTE = 30;

type JobLinksResponse = { ok: true; links: Record<string, string> };

export const GET = userRoute(
  {
    signIn: "Sign in to see apply links.",
    name: "jobs.links",
    failed: "Couldn't load the links. Please try again.",
  },
  async (user, req: Request) => {
    const locked = requireProTool(user, "jobs");
    if (locked) return locked;
    const limited = limitPerMinute(
      `jobs-links:user:${user.id}`,
      PER_MINUTE,
      "That's a lot at once. Try again in a minute.",
    );
    if (limited) return limited;
    const asked = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean);
    if (asked.length === 0 || asked.length > MAX_LINK_IDS)
      return fail("bad_request", "Those jobs didn't work.", 400, NO_STORE);
    const ids = [...new Set(asked.map(listingIdOf).filter((id): id is number => id !== null))];
    const rows = ids.length > 0 ? await listingRows(await getDb(), ids, { posts: false }) : [];
    const links: Record<string, string> = {};
    for (const row of rows) if (row.url) links[row.id] = row.url;
    const response: Omit<JobLinksResponse, "ok"> = { links };
    return ok(response, { headers: NO_STORE });
  },
);
