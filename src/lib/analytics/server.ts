import { after } from "next/server";
import { log } from "@/lib/log";
import { posthogKey, posthogServerHost } from "./config";
import type { ServerEvent, ServerEventProps } from "./events";
import { cleanProps } from "./privacy";

export const ANONYMOUS_ID = "anonymous";

const REQUEST_TIMEOUT_MS = 3_000;

type Sent = {
  event: string;
  distinct_id: string;
  timestamp: string;
  properties: Record<string, unknown>;
};

// Both sends of an event carry the same uuid and time, so that PostHog can tell a repeat from a new one.
function post(events: readonly Sent[], again = false): void {
  const key = posthogKey();
  if (!key || events.length === 0) return;
  const batch = events.map((one) => ({
    ...one,
    uuid: crypto.randomUUID(),
    properties: { ...one.properties, $geoip_disable: true },
  }));
  const body = JSON.stringify({ api_key: key, batch });
  const send = async (retry: boolean): Promise<void> => {
    try {
      const res = await fetch(`${posthogServerHost()}/batch/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (res.ok) return;
      retry &&= res.status >= 500 || res.status === 429;
      throw new Error(`PostHog answered ${res.status}`);
    } catch (error) {
      if (retry) return send(false);
      log.warn("analytics.send_failed", { event: events[0]!.event }, error);
    }
  };
  try {
    // A function can be frozen the moment it responds; after() keeps it alive for the send.
    after(() => send(again));
  } catch {
    void send(again);
  }
}

type PersonProps = Record<string, string | number | boolean>;

export type CaptureOptions = {
  set?: PersonProps;
};

export function captureServerEvent<E extends ServerEvent>(
  distinctId: string,
  event: E,
  props: ServerEventProps[E],
  options: CaptureOptions = {},
): void {
  const properties: Sent["properties"] = {
    ...cleanProps(props),
    $lib: "otto-server",
    $is_server: true,
  };
  if (distinctId === ANONYMOUS_ID) properties.$process_person_profile = false;
  if (options.set) properties.$set = cleanProps(options.set);
  post([{ event, distinct_id: distinctId, timestamp: new Date().toISOString(), properties }], true);
}

export type BatchEvent = {
  event: string;
  distinctId: string;
  properties: Record<string, string | number | boolean>;
  // Milliseconds since it happened, already bounded (beacon.ts).
  age?: number;
};

// One request to PostHog for a whole beacon, instead of one per event.
export function captureBatch(events: readonly BatchEvent[]): void {
  const now = Date.now();
  post(
    events.map(({ event, distinctId, properties, age = 0 }) => ({
      event,
      distinct_id: distinctId,
      timestamp: new Date(now - age).toISOString(),
      properties: { ...cleanProps(properties), $lib: "otto-web" },
    })),
  );
}
