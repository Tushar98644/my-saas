import { z } from "zod";
import { EMAIL_CAMPAIGNS, TRAFFIC_UTM_KEYS } from "./landing";
import type { PlanId } from "@/config/plans";
import type { ClientEvent, ServerEventProps } from "./events";
import type { BatchEvent } from "./server";

// What the browser's first-party beacon may say: page templates, counts and flags, never a raw address.

const CLIENT_EVENTS = [
  "landing_viewed",
  "resume_imported",
  "recruiter_view_seen",
  "screener_viewed",
  "pdf_downloaded",
  "docx_downloaded",
  "upgrade_clicked",
  "signup_started",
  "guest_save_clicked",
  "guest_jobs_shown",
  "guest_jobs_save_clicked",
  "jobs_opened",
  "jobs_place_set",
  "company_tailor_clicked",
  "company_match_clicked",
  "company_alert_requested",
] as const satisfies readonly ClientEvent[];

export const VITALS = ["LCP", "INP", "CLS", "TTFB"] as const;

const Route = z
  .string()
  .max(200)
  .regex(/^\/[^\s?#@]*$/);
const Id = z.uuid();
export const TimeZone = z.string().min(1).max(64);
const Utm = z.strictObject(
  Object.fromEntries(TRAFFIC_UTM_KEYS.map((key) => [key, z.string().max(100).optional()])),
);
// Milliseconds since it happened, on the browser's word: never a time to come, nor one from long ago. Scripts from
// before 2026-12-22 send none.
const MAX_AGE_MS = 6 * 60 * 60_000;
const Age = z
  .number()
  .transform((age) => Math.min(Math.max(age, 0), MAX_AGE_MS))
  .optional();
const Prop = z.union([z.string().max(40), z.number().finite(), z.boolean()]);

const View = z.strictObject({
  type: z.literal("view"),
  route: Route,
  age: Age,
  device: z.enum(["Mobile", "Tablet", "Desktop"]),
  referrer: z
    .string()
    .max(253)
    .regex(/^[a-z0-9.-]+$/i)
    .optional(),
  utm: Utm.optional(),
  // An app page, and this browser's first on that day.
  timeZone: TimeZone.optional(),
  // POST /api/start counted this app page already.
  opened: z.literal(true).optional(),
  email: z
    .strictObject({
      campaign: z.enum(EMAIL_CAMPAIGNS),
      link: z
        .string()
        .regex(/^[a-z0-9_]{1,40}$/)
        .optional(),
    })
    .optional(),
});

const Event = z.strictObject({
  type: z.literal("event"),
  route: Route,
  age: Age,
  event: z.enum(CLIENT_EVENTS),
  props: z
    .record(z.string().regex(/^[a-z_]{1,40}$/), Prop)
    .refine((props) => Object.keys(props).length <= 8)
    .optional(),
});

const Vitals = z.strictObject({
  type: z.literal("vitals"),
  route: Route,
  age: Age,
  metrics: z.strictObject(
    Object.fromEntries(VITALS.map((name) => [name, z.number().finite().min(0).optional()])),
  ),
});

const Pixels = z.number().int().min(0).max(10_000_000);

// Seconds on the page, so PostHog can tell a bounce from a read, and how far down it was read.
const Leave = z.strictObject({
  type: z.literal("leave"),
  route: Route,
  age: Age,
  seconds: z.number().int().min(0).max(86_400),
  scroll: z
    .strictObject({
      lastY: Pixels,
      maxY: Pixels,
      maxHeight: Pixels,
      lastContent: Pixels,
      maxContent: Pixels,
      contentHeight: Pixels,
    })
    .optional(),
});

type Scroll = NonNullable<z.output<typeof Leave>["scroll"]>;

const share = (part: number, whole: number) =>
  whole <= 1 ? 1 : Math.min(Math.max(part / whole, 0), 1);

// posthog-js's scroll properties (shares from 0 to 1), which the scroll depth report reads.
function scrollProps(scroll: Scroll | undefined): Record<string, number> {
  if (!scroll) return {};
  return {
    $prev_pageview_last_scroll: scroll.lastY,
    $prev_pageview_last_scroll_percentage: share(scroll.lastY, scroll.maxHeight),
    $prev_pageview_max_scroll: scroll.maxY,
    $prev_pageview_max_scroll_percentage: share(scroll.maxY, scroll.maxHeight),
    $prev_pageview_last_content: scroll.lastContent,
    $prev_pageview_last_content_percentage: share(scroll.lastContent, scroll.contentHeight),
    $prev_pageview_max_content: scroll.maxContent,
    $prev_pageview_max_content_percentage: share(scroll.maxContent, scroll.contentHeight),
  };
}

const Items = z
  .array(z.discriminatedUnion("type", [View, Leave, Event, Vitals]))
  .min(1)
  .max(20);

export const BeaconSchema = z.strictObject({
  visitor: Id.optional(),
  linked: z.boolean().optional(),
  session: Id.optional(),
  items: Items,
});

// How the last app page was left, kept in this browser until the next POST /api/start takes it along (client.ts).
export const KeptNotesSchema = z.strictObject({ at: z.number(), session: Id, items: Items });
export type KeptNotes = z.input<typeof KeptNotesSchema>;
const MAX_KEPT_MS = 7 * 24 * 60 * 60_000;

export function keptEvents(
  { at, session, items }: z.output<typeof KeptNotesSchema>,
  sentAt: number,
  context: Omit<BeaconContext, "session">,
): BatchEvent[] {
  const since = Math.min(Math.max(sentAt - at, 0), MAX_KEPT_MS);
  return items.map((item) =>
    beaconEvent({ ...item, age: since + (item.age ?? 0) }, { ...context, session }),
  );
}

// Joins what the browser did signed out to the account.
export function linkEvents(
  { id, plan }: { id: string; plan: PlanId },
  visitor: string,
): BatchEvent[] {
  const signedIn: ServerEventProps["signed_in"] = { plan };
  return [
    { event: "$identify", distinctId: id, properties: { $anon_distinct_id: visitor } },
    { event: "signed_in", distinctId: id, properties: signedIn },
  ];
}

export type Beacon = z.input<typeof BeaconSchema>;
export type BeaconItem = Beacon["items"][number];
type ParsedItem = z.output<typeof BeaconSchema>["items"][number];

export type BeaconContext = {
  distinctId: string;
  anonymous: boolean;
  session?: string;
  origin: string;
};

function pageProps(route: string, { session, origin, anonymous }: BeaconContext) {
  return {
    $current_url: `${origin}${route}`,
    $host: new URL(origin).host,
    $pathname: route,
    ...(session ? { $session_id: session } : {}),
    ...(anonymous ? { $process_person_profile: false } : {}),
  };
}

// The names PostHog's web analytics and web vitals views read, so they work without posthog-js.
export function beaconEvent(item: ParsedItem, context: BeaconContext): BatchEvent {
  const base = { distinctId: context.distinctId, age: item.age };
  const page = pageProps(item.route, context);
  switch (item.type) {
    case "view":
      return {
        ...base,
        event: "$pageview",
        properties: {
          ...page,
          $device_type: item.device,
          ...(item.referrer
            ? { $referrer: `https://${item.referrer}`, $referring_domain: item.referrer }
            : { $referrer: "$direct", $referring_domain: "$direct" }),
          ...item.utm,
        },
      };
    case "leave":
      return {
        ...base,
        event: "$pageleave",
        properties: {
          ...page,
          $prev_pageview_pathname: item.route,
          $prev_pageview_duration: item.seconds,
          ...scrollProps(item.scroll),
        },
      };
    case "event":
      return { ...base, event: item.event, properties: { ...item.props, ...page } };
    case "vitals": {
      const metrics: Record<string, number> = {};
      for (const name of VITALS) {
        const value = item.metrics[name];
        if (value !== undefined) metrics[`$web_vitals_${name}_value`] = value;
      }
      return { ...base, event: "$web_vitals", properties: { ...metrics, ...page } };
    }
  }
}
