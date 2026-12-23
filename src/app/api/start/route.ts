import { z } from "zod";
import { mePayload } from "@/app/api/me/payload";
import { startReads } from "@/app/[lang]/dashboard/account-rows";
import { hasProTools } from "@/config/plans";
import { dailyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { seesFullJobs } from "@/features/jobs/lib/match/paywall";
import { startSeeds } from "@/app/[lang]/dashboard/seeds";
import { sessionHintHeader } from "@/features/account/components/sign-in/session-hint";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import { signedIn } from "@/features/auth/lib/session";
import { metersOf } from "@/features/billing/lib/usage/meter-rows";
import { MAX_KNOWN_RESUMES } from "@/features/resume/lib/sync/api-types";
import { unprefixedPath } from "@/i18n/pages";
import { calendarDay, isCounted, markingDay, trackAppView } from "@/lib/analytics/activity";
import { keptEvents, KeptNotesSchema, linkEvents, TimeZone } from "@/lib/analytics/beacon";
import { dashboardSection, emailLanding } from "@/lib/analytics/landing";
import { captureBatch } from "@/lib/analytics/server";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { appUrl } from "@/lib/env";
import { readJson } from "@/lib/http";
import { log } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// What the browser says of itself (features/dashboard/components/ask-start.ts). None of it is needed for an answer, so
// a part that doesn't fit counts as not said.
const AskSchema = z.object({
  at: z.number().catch(0),
  path: z.string().max(500).catch("/dashboard"),
  search: z.string().max(4_000).catch(""),
  timeZone: TimeZone.optional().catch(undefined),
  // The version it holds of each resume; the others come whole.
  synced: z
    .array(z.tuple([z.string().max(100), z.number().int().nonnegative()]))
    .max(MAX_KNOWN_RESUMES)
    .catch([]),
  // The day this browser last counted, who it is to the analytics, and how its last app page was left.
  day: z.string().max(10).nullish().catch(null),
  visitor: z.object({ id: z.uuid(), linked: z.boolean() }).nullish().catch(null),
  notes: KeptNotesSchema.nullish().catch(null),
});

const APPLICATION_PAGE =
  /^\/dashboard\/applications\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

// Everything the app's pages show, in one answer and one statement (../../[lang]/dashboard/account-rows.ts): the pages
// themselves are the same file for everyone, and each asks this once when it is opened. The visit is counted with it,
// so the page needs no call of its own for that.
export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const blocked = rejectCrossSite(req) ?? rejectNonJson(req);
  if (blocked) return blocked;
  try {
    const body = await readJson(req, AskSchema);
    const ask = body.ok ? body.data : AskSchema.parse({});
    const path = unprefixedPath(ask.path);
    const opening = {
      synced: Object.fromEntries(ask.synced),
      application: APPLICATION_PAGE.exec(path)?.[1],
    };
    const counted = isCounted(req);
    const today = counted ? calendarDay(Date.now(), ask.timeZone) : null;
    const marking = markingDay(today === ask.day ? null : today);
    const account = await signedIn({
      ...marking,
      // An application's page comes with its job's link (../applications/[id]/route.ts).
      counted: hasProTools,
      limits: async () => (opening.application ? dailyJobs("links") : []),
      reads: (id, now) => ({ ...startReads(id, now, opening), ...marking.reads(id, now) }),
    });
    if (!account) return ok({ me: await mePayload(null), seeds: {} }, { headers: NO_STORE });
    const { user, rows } = account;

    const { visitor, notes } = ask;
    const identified = counted && visitor?.linked === false;
    if (counted) {
      const section = dashboardSection(path);
      if (section)
        trackAppView(user.id, { section, email: emailLanding(ask.search) }, today, rows.marked);
      const context = { distinctId: user.id, anonymous: false, origin: appUrl() };
      captureBatch([
        ...(identified ? linkEvents(user, visitor.id) : []),
        ...(notes ? keptEvents(notes, ask.at, context) : []),
      ]);
    }
    const [me, seeds] = await Promise.all([
      mePayload(user, account.billing, metersOf(account)),
      startSeeds(user, rows, !account.refused && seesFullJobs(user)),
    ]);
    const headers = new Headers(NO_STORE);
    headers.append("Set-Cookie", sessionHintHeader(user.id));
    return ok({ me, seeds, visit: { day: today, identified } }, { headers });
  } catch (error) {
    log.error("start.failed", error);
    return fail("server_error", "Couldn't load your account. Please try again.", 500, NO_STORE);
  }
});
