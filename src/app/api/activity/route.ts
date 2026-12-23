import { calendarDay, isCounted, markingDay, trackAppView } from "@/lib/analytics/activity";
import { beaconEvent, BeaconSchema, linkEvents } from "@/lib/analytics/beacon";
import { dashboardSection } from "@/lib/analytics/landing";
import { captureBatch } from "@/lib/analytics/server";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import { currentUserIdHint, signedIn } from "@/features/auth/lib/session";
import { burstAllowed } from "@/lib/limits/burst-limit";
import { appUrl } from "@/lib/env";
import { clientNetwork, readJson } from "@/lib/http";
import { pastCeiling } from "@/lib/limits/ceiling";
import { log } from "@/lib/log";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 30;
// Notes from one network, up to 20 a call: past them its visits aren't counted, so none uses up everybody's (ceiling.ts).
const NOTES = { hour: 600, day: 2_000 } as const;
const NOT_NOTED = { noted: false, identified: false };

// The browser's beacon: page views, named events and web vitals, sent on to PostHog from here.
export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const blocked = rejectCrossSite(req) ?? rejectNonJson(req);
  if (blocked) return blocked;
  if (!isCounted(req)) return ok(NOT_NOTED, { headers: NO_STORE });
  if (!burstAllowed(`activity:${clientNetwork(req)}`, PER_MINUTE, 60_000)) {
    return fail("rate_limited", "Too many at once. Try again in a minute.", 429, {
      ...NO_STORE,
      "Retry-After": "60",
    });
  }
  const body = await readJson(req, BeaconSchema);
  if (!body.ok) return fail("bad_request", "That didn't look right.", 400, NO_STORE);
  const beacon = body.data;
  const network = clientNetwork(req);
  const cost = beacon.items.length;
  const now = Date.now();
  if (
    !burstAllowed(`activity:hour:${network}`, NOTES.hour, HOUR_MS, now, cost) ||
    !burstAllowed(`activity:day:${network}`, NOTES.day, DAY_MS, now, cost) ||
    (await pastCeiling("activity", network, { cost })) !== null
  )
    return ok(NOT_NOTED, { headers: NO_STORE });
  try {
    const { visitor, linked, session, items } = beacon;
    // The session's own claim names who is looking; the full check only where a row is written or ids are linked.
    const hint = await currentUserIdHint();
    const views = items.flatMap((item) => {
      if (hint === null || item.type !== "view" || item.opened) return [];
      const section = dashboardSection(item.route);
      return section ? [{ section, email: item.email, timeZone: item.timeZone }] : [];
    });
    const timeZone = views.find((view) => view.timeZone)?.timeZone;
    const day = timeZone ? calendarDay(Date.now(), timeZone) : null;
    const mustLink = hint !== null && visitor !== undefined && linked !== true;
    const account = day || mustLink ? await signedIn(markingDay(day)) : null;
    const userId = day || mustLink ? (account?.user.id ?? null) : hint;

    const context = {
      distinctId: userId ?? visitor ?? crypto.randomUUID(),
      anonymous: userId === null,
      session,
      origin: appUrl(),
    };
    const identified = mustLink && account !== null;
    captureBatch([
      ...(identified ? linkEvents(account.user, visitor) : []),
      ...items.map((item) => beaconEvent(item, context)),
    ]);
    if (userId && burstAllowed(`activity:user:${userId}`, PER_MINUTE, 60_000))
      views.forEach((view, index) =>
        trackAppView(userId, view, day, index === 0 ? account?.rows.marked : []),
      );
    return ok({ noted: true, identified }, { headers: NO_STORE });
  } catch (error) {
    log.warn("analytics.activity_failed", {}, error);
    return ok(NOT_NOTED, { headers: NO_STORE });
  }
});
