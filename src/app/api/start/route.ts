import { z } from "zod";
import { readLimit } from "@/app/api/billing/read-limit";
import { mePayload } from "@/app/api/me/payload";
import { startReads } from "@/app/[lang]/dashboard/account-rows";
import { hasProTools } from "@/config/plans";
import { dailyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { seesFullJobs } from "@/features/jobs/lib/match/paywall";
import { startSeeds } from "@/app/[lang]/dashboard/seeds";
import {
  laterPlan,
  laterReads,
  LaterSchema,
  readRunFor,
  startLater,
} from "@/app/[lang]/dashboard/start-later";
import { sessionHintHeader } from "@/features/account/components/sign-in/session-hint";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import { signedIn } from "@/features/auth/lib/session";
import { metersOf } from "@/features/billing/lib/usage/meter-rows";
import { MAX_KNOWN_RESUMES } from "@/features/resume/lib/sync/api-types";
import { unprefixedPath } from "@/i18n/pages";
import { uiLocaleOf } from "@/i18n/request";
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
  // The page was open already and is looked at again: no visit to count.
  back: z.boolean().catch(false),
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
  // What the page asks beside its lists, from a browser that reads an answer of two lines.
  later: LaterSchema.nullish().catch(null),
});

// The answer at once, and on a second line what may take longer (../../[lang]/dashboard/start-later.ts).
function twoLines(first: string, later: () => Promise<unknown>): ReadableStream<Uint8Array> {
  const text = new TextEncoder();
  return new ReadableStream({
    async start(out) {
      out.enqueue(text.encode(`${first}\n`));
      // Ranking keeps the server busy: the first line leaves before it starts.
      await new Promise((resolve) => setTimeout(resolve, 5));
      const second = JSON.stringify(await later());
      try {
        out.enqueue(text.encode(second));
        out.close();
      } catch {
        // The page was left meanwhile.
      }
    },
  });
}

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
    const today = counted && !ask.back ? calendarDay(Date.now(), ask.timeZone) : null;
    const plan =
      ask.later && !ask.back ? laterPlan(path, ask.search, opening.application, ask.later) : null;
    readRunFor(plan);
    const marking = markingDay(today === ask.day ? null : today);
    const account = await signedIn({
      ...marking,
      // An application's page comes with its job's link (../applications/[id]/route.ts), the Plan tab with the
      // account's payments (../billing/history/route.ts).
      counted: plan?.history ? undefined : hasProTools,
      limits: async () =>
        opening.application ? dailyJobs("links") : plan?.history ? [readLimit("history")] : [],
      reads: (id, now) => ({
        ...laterReads(id, plan),
        ...startReads(id, now, opening),
        ...marking.reads(id, now),
      }),
    });
    if (!account) return ok({ me: await mePayload(null), seeds: {} }, { headers: NO_STORE });
    const { user, rows } = account;

    const [me, seeds] = await Promise.all([
      mePayload(user, account.billing, metersOf(account)),
      startSeeds(user, rows, !account.refused && seesFullJobs(user)),
    ]);
    // Last, so an answer that failed counts no visit: the browser asks once more.
    const { visitor, notes } = ask;
    const identified = counted && visitor?.linked === false;
    if (counted) {
      const section = ask.back ? null : dashboardSection(path);
      if (section)
        trackAppView(user.id, { section, email: emailLanding(ask.search) }, today, rows.marked);
      const context = { distinctId: user.id, anonymous: false, origin: appUrl() };
      captureBatch([
        ...(identified ? linkEvents(user, visitor.id) : []),
        ...(notes ? keptEvents(notes, ask.at, context) : []),
      ]);
    }
    const headers = new Headers(NO_STORE);
    headers.append("Set-Cookie", sessionHintHeader(user.id));
    const answer = ok({ me, seeds, visit: { day: today, identified } }, { headers });
    if (!plan) return answer;
    const opened = {
      user,
      billing: account.billing,
      refused: account.refused !== null,
      rows,
      timeZone: ask.timeZone ?? "",
      locale: uiLocaleOf(req),
      now: account.now,
    };
    return new Response(
      twoLines(await answer.text(), () => startLater(plan, opened)),
      { headers: answer.headers },
    );
  } catch (error) {
    log.error("start.failed", error);
    return fail("server_error", "Couldn't load your account. Please try again.", 500, NO_STORE);
  }
});
