"use client";

import { skipToken, useQuery } from "@tanstack/react-query";
import { LocateFixed, Maximize2 } from "lucide-react";
import maplibregl, {
  type ExpressionSpecification,
  type GeoJSONSource,
  type MapLayerMouseEvent,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { errorMessage } from "@/components/account/errors";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { companyKey } from "@/components/ui/company-mark";
import { Spinner } from "@/components/ui/spinner";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { api } from "@/lib/api/client";
import type { JobMatchesRequestBody } from "@/lib/api/types";
import type { MapPin } from "@/lib/job-feed/types";
import { useAppQueryClient } from "@/lib/queries/client";
import { cn } from "@/lib/utils";
import { locate } from "./geolocate";
import { serverFocus, type JobFocus } from "./job-focus";
import styles from "./jobs-map.module.css";
import { LAND, tintStyle } from "./map-tint";
import { useRegionName } from "./near-filter";
import { cityLabel, MAP_PANEL_HEIGHT } from "./view";

// OpenFreeMap: free vector tiles with no key (docs/third-party-notices.md, "Map").
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
// The site-v2 tokens (--ink, --accent, --surface) and a soft slate: MapLibre paints can't read CSS variables.
const INK = "#0b120f";
const SLATE = "#8593a0";
const ACCENT = "#1a9a5e";
const SURFACE = "#ffffff";
const HAIRLINE = "rgba(11, 18, 15, 0.2)";
const LISTED = 12;
// A picked job's city fills the map; clusters split a step before it.
const CITY_ZOOM = 11;
const CLUSTER_MAX_ZOOM = CITY_ZOOM - 1;
// A count bubble of 22 to 26 px: "727" fits, and it never hides the city under it.
const CLUSTER_RADIUS: ExpressionSpecification = ["step", ["get", "roles"], 11, 100, 12, 1000, 13];
const CLUSTER_COUNT: ExpressionSpecification = [
  "case",
  [">=", ["get", "roles"], 1000],
  ["concat", ["to-string", ["round", ["/", ["get", "roles"], 1000]]], "k"],
  ["to-string", ["get", "roles"]],
];
const FRAME_PADDING = { top: 88, bottom: 56, left: 48, right: 56 };
// Numbered pins for the list's first companies; more would crowd one city.
const RANKED = 10;
const TIP_OFFSET = { rank: 18, dot: 10 };
const MAP_STALE_MS = 5 * 60_000;

// What the map needs of each job in the list beside it.
export type MapJob = {
  id: string;
  company: string;
  title: string;
  location: string;
  remote?: boolean;
};

type JobsMapProps = {
  userId: string;
  body: Omit<JobMatchesRequestBody, "view" | "page"> | null;
  // No company panel on the Free plan: its pins open nothing.
  onCompany?: (name: string) => void;
  // The Free plan's pins, sent with its 5 matches (map.ts pinsForJobs): the map asks for no others.
  pins?: readonly MapPin[];
  // The list's jobs in order, the first at rank `firstRank`; their companies get numbered pins.
  jobs?: readonly MapJob[];
  firstRank?: number;
  focus?: JobFocus;
  onPick?: (jobId: string) => void;
};

type PinProps = { name: string; roles: number; hiring: boolean; place: string };

type Ranked = { pin: MapPin; rank: number; jobIds: string[] };

const NO_FOCUS: Pick<JobFocus, "get" | "subscribe"> = {
  get: serverFocus,
  subscribe: () => () => {},
};

function featuresOf(pins: readonly MapPin[], place: (pin: MapPin) => string) {
  return {
    type: "FeatureCollection" as const,
    features: pins.map((pin) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [pin.lng, pin.lat] },
      properties: { name: pin.name, roles: pin.roles, hiring: pin.hiring, place: place(pin) },
    })),
  };
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// A job's company pin in the job's own city; a remote job, or one in a city with no pin, has none.
function pinOf(byCompany: ReadonlyMap<string, MapPin[]>, job: MapJob): MapPin | null {
  const options = byCompany.get(companyKey(job.company));
  if (!options) return null;
  const place = plain(job.location);
  return options.find((option) => place.includes(plain(option.city.name))) ?? null;
}

// Each listed job's company pin, numbered by its best-placed job.
function rankPins(pins: readonly MapPin[], jobs: readonly MapJob[], firstRank: number) {
  const byCompany = new Map<string, MapPin[]>();
  for (const pin of pins) {
    const key = companyKey(pin.name);
    const list = byCompany.get(key);
    if (list) list.push(pin);
    else byCompany.set(key, [pin]);
  }
  const ranked: Ranked[] = [];
  const atPin = new Map<MapPin, Ranked>();
  const byJob = new Map<string, Ranked>();
  const pinById = new Map<string, MapPin>();
  jobs.forEach((job, index) => {
    const pin = pinOf(byCompany, job);
    if (!pin) return;
    pinById.set(job.id, pin);
    let entry = atPin.get(pin);
    if (!entry) {
      if (ranked.length >= RANKED) return;
      entry = { pin, rank: firstRank + index, jobIds: [] };
      atPin.set(pin, entry);
      ranked.push(entry);
    }
    entry.jobIds.push(job.id);
    byJob.set(job.id, entry);
  });
  return { ranked, byJob, pinById };
}

const stillMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function frame(map: maplibregl.Map, points: readonly [number, number][], duration: number) {
  if (points.length === 0) return;
  const bounds = new maplibregl.LngLatBounds();
  for (const point of points) bounds.extend(point);
  // More room on top for the tip over the highest pin, and below for the map's credits.
  map.fitBounds(bounds, {
    padding: FRAME_PADDING,
    maxZoom: 9,
    duration: stillMotion() ? 0 : duration,
  });
}

function tipBox(title: string, line: string): HTMLElement {
  const box = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = title;
  const rest = document.createElement("span");
  rest.textContent = line;
  box.append(name, rest);
  return box;
}

export default function JobsMap({
  userId,
  body,
  onCompany,
  pins,
  jobs = [],
  firstRank = 1,
  focus,
  onPick,
}: JobsMapProps) {
  const t = useMessages("jobs");
  const format = useFormat();
  const regionName = useRegionName();
  const client = useAppQueryClient();
  const holder = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const tipRef = useRef<maplibregl.Popup | null>(null);
  const markersRef = useRef(new Map<Ranked, maplibregl.Marker>());
  const haloRef = useRef<maplibregl.Marker | null>(null);
  // While a company dot is hovered its own tip shows; leaving it brings the row's tip back.
  const onDot = useRef(false);
  const showActive = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [denied, setDenied] = useState(false);
  const pick = useRef(onCompany);
  const pickJob = useRef(onPick);
  useEffect(() => {
    pick.current = onCompany;
    pickJob.current = onPick;
  });
  const store = focus ?? NO_FOCUS;
  const pointed = useSyncExternalStore(store.subscribe, store.get, serverFocus);
  const activeId = pointed.hover ?? pointed.picked ?? jobs[0]?.id ?? null;

  const query = useQuery(
    {
      queryKey: ["job-map", userId, body],
      queryFn: body && !pins ? ({ signal }) => api.jobMap(body, signal) : skipToken,
      staleTime: MAP_STALE_MS,
    },
    client,
  );
  const given = useMemo(
    () =>
      pins
        ? {
            pins: [...pins],
            openings: jobs.length,
            placed: pins.reduce((sum, pin) => sum + pin.roles, 0),
          }
        : null,
    [pins, jobs.length],
  );
  const data = given ?? query.data ?? null;
  const geojson = useMemo(
    () => featuresOf(data?.pins ?? [], (pin) => cityLabel(pin.city, regionName)),
    [data, regionName],
  );
  const ranked = useMemo(
    () => rankPins(data?.pins ?? [], jobs, firstRank),
    [data, jobs, firstRank],
  );
  const words = t.map.controls;
  const pickedJob = jobs.find((job) => job.id === pointed.picked) ?? null;
  // A picked job with no pin keeps the map where it is and says why.
  const pinNote =
    pickedJob && data && !ranked.pinById.has(pickedJob.id)
      ? pickedJob.remote
        ? t.map.remoteJob
        : t.map.noPin
      : null;
  const flight = useRef({ pointed, ranked });
  useEffect(() => {
    flight.current = { pointed, ranked };
  });

  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    const map = new maplibregl.Map({
      container: element,
      center: [10, 30],
      zoom: 1.4,
      attributionControl: { compact: true },
      // Page scroll stays the page's until a click into the map or Ctrl/⌘ asks for the map.
      cooperativeGestures: true,
      locale: {
        "NavigationControl.ZoomIn": words.zoomIn,
        "NavigationControl.ZoomOut": words.zoomOut,
        "AttributionControl.ToggleAttribution": words.attribution,
        "CooperativeGesturesHandler.WindowsHelpText": words.ctrlScroll,
        "CooperativeGesturesHandler.MacHelpText": words.cmdScroll,
        "CooperativeGesturesHandler.MobileHelpText": words.twoFingers,
      },
    });
    map.setStyle(STYLE_URL, { transformStyle: tintStyle });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    mapRef.current = map;
    const tip = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: TIP_OFFSET.dot,
      maxWidth: "260px",
      className: styles.tip,
    });
    tipRef.current = tip;
    map.on("load", () => {
      map.addSource("companies", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        cluster: true,
        clusterRadius: 36,
        clusterMaxZoom: CLUSTER_MAX_ZOOM,
        clusterProperties: { roles: ["+", ["get", "roles"]] },
      });
      // Small white bubbles with a hairline that count the jobs there, so the numbered pins stay the boldest marks.
      map.addLayer({
        id: "cluster-shadow",
        type: "circle",
        source: "companies",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": INK,
          "circle-opacity": 0.1,
          "circle-blur": 0.5,
          "circle-translate": [0, 1],
          "circle-radius": ["+", 1, CLUSTER_RADIUS],
        },
      });
      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "companies",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": SURFACE,
          "circle-stroke-color": HAIRLINE,
          "circle-stroke-width": 1,
          "circle-radius": CLUSTER_RADIUS,
        },
      });
      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: "companies",
        filter: ["has", "point_count"],
        layout: {
          "text-field": CLUSTER_COUNT,
          "text-font": ["Noto Sans Bold"],
          "text-size": 11,
          "text-allow-overlap": true,
        },
        paint: { "text-color": INK },
      });
      // Hiring now in the accent, like the home page's fresh pins; the rest a quiet slate.
      map.addLayer({
        id: "company",
        type: "circle",
        source: "companies",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": ["case", ["get", "hiring"], ACCENT, SLATE],
          "circle-stroke-color": SURFACE,
          "circle-stroke-width": 2.5,
          "circle-radius": ["interpolate", ["linear"], ["get", "roles"], 1, 5, 10, 7, 50, 9],
        },
      });
      setReady(true);
    });
    map.on("click", "clusters", (event: MapLayerMouseEvent) => {
      const feature = event.features?.[0];
      const id = feature?.properties?.cluster_id as number | undefined;
      if (!feature || id === undefined || feature.geometry.type !== "Point") return;
      const center = feature.geometry.coordinates as [number, number];
      void (map.getSource("companies") as GeoJSONSource)
        .getClusterExpansionZoom(id)
        .then((zoom) => map.easeTo({ center, zoom }));
    });
    map.on("click", "company", (event: MapLayerMouseEvent) => {
      const name = event.features?.[0]?.properties?.name;
      if (typeof name === "string") pick.current?.(name);
    });
    map.on("mouseenter", "company", (event: MapLayerMouseEvent) => {
      map.getCanvas().style.cursor = "pointer";
      const feature = event.features?.[0];
      if (!feature || feature.geometry.type !== "Point") return;
      const props = feature.properties as PinProps;
      onDot.current = true;
      tip
        .setOffset(TIP_OFFSET.dot)
        .setLngLat(feature.geometry.coordinates as [number, number])
        .setDOMContent(
          tipBox(props.name, `${format.plural(t.map.here, Number(props.roles))} · ${props.place}`),
        )
        .addTo(map);
    });
    // A bubble says how many jobs it holds and that a click opens it up.
    map.on("mouseenter", "clusters", (event: MapLayerMouseEvent) => {
      map.getCanvas().style.cursor = "pointer";
      const feature = event.features?.[0];
      if (!feature || feature.geometry.type !== "Point") return;
      onDot.current = true;
      tip
        .setOffset(TIP_OFFSET.dot + 4)
        .setLngLat(feature.geometry.coordinates as [number, number])
        .setDOMContent(
          tipBox(format.plural(t.map.here, Number(feature.properties?.roles)), t.map.zoomHint),
        )
        .addTo(map);
    });
    for (const layer of ["company", "clusters"]) {
      map.on("mouseleave", layer, () => {
        map.getCanvas().style.cursor = "";
        onDot.current = false;
        showActive.current();
      });
    }
    const restore = () => map.cooperativeGestures.enable();
    map.on("mousedown", () => map.cooperativeGestures.disable());
    element.addEventListener("mouseleave", restore);
    return () => {
      element.removeEventListener("mouseleave", restore);
      haloRef.current?.remove();
      haloRef.current = null;
      tip.remove();
      map.remove();
      mapRef.current = null;
      tipRef.current = null;
      setReady(false);
    };
    // The map is made once; its words and handlers are read through refs and state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource("companies") as GeoJSONSource | undefined)?.setData(geojson);
    // Framed on every pin: remote rows have no pin, so the list's few pins alone can frame one corner of the matches.
    frame(
      map,
      geojson.features.map((feature) => feature.geometry.coordinates as [number, number]),
      600,
    );
  }, [ready, geojson, ranked]);

  // A picked row flies the map to its pin, close enough to see the city; a row with no pin leaves it be.
  useEffect(() => {
    const map = mapRef.current;
    const { pointed: now, ranked: pins } = flight.current;
    const pin = now.picked ? pins.pinById.get(now.picked) : undefined;
    if (!ready || !map || now.turn === 0 || !pin) return;
    const target = {
      center: [pin.lng, pin.lat] as [number, number],
      zoom: Math.max(map.getZoom(), CITY_ZOOM),
    };
    if (stillMotion()) map.jumpTo(target);
    else map.flyTo({ ...target, duration: 900 });
  }, [ready, pointed.turn]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const made = new Map<Ranked, maplibregl.Marker>();
    // Added last to first, so the best match sits on top where pins touch.
    for (const entry of [...ranked.ranked].reverse()) {
      // MapLibre moves the outer element; the pin inside grows, so a scale never touches that move.
      const element = document.createElement("div");
      element.setAttribute("aria-hidden", "true");
      const dot = document.createElement("span");
      dot.className = styles.rank ?? "";
      dot.textContent = format.number(entry.rank);
      element.append(dot);
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        const first = entry.jobIds[0];
        if (first) pickJob.current?.(first);
      });
      const marker = new maplibregl.Marker({ element })
        .setLngLat([entry.pin.lng, entry.pin.lat])
        .addTo(map);
      made.set(entry, marker);
    }
    markersRef.current = made;
    return () => {
      for (const marker of made.values()) marker.remove();
      markersRef.current = new Map();
    };
  }, [ready, ranked, format]);

  // The tip names the row being pointed at, over its company's pin, as on the home page.
  useEffect(() => {
    const map = mapRef.current;
    const tip = tipRef.current;
    if (!ready || !map || !tip) return;
    const entry = activeId ? (ranked.byJob.get(activeId) ?? null) : null;
    const pin = activeId ? (ranked.pinById.get(activeId) ?? null) : null;
    const job = jobs.find((item) => item.id === activeId);
    for (const [pinEntry, marker] of markersRef.current) {
      const element = marker.getElement();
      element.firstElementChild?.toggleAttribute("data-active", pinEntry === entry);
      element.style.zIndex = pinEntry === entry ? "1" : "";
    }
    // Past the numbered pins, a job's own pin gets a ring of its own.
    haloRef.current?.remove();
    haloRef.current = null;
    if (pin && !entry) {
      const element = document.createElement("div");
      element.setAttribute("aria-hidden", "true");
      element.className = styles.halo ?? "";
      haloRef.current = new maplibregl.Marker({ element }).setLngLat([pin.lng, pin.lat]).addTo(map);
    }
    const apply = () => {
      if (!pin || !job) {
        tip.remove();
        return;
      }
      tip
        .setOffset(entry ? TIP_OFFSET.rank : TIP_OFFSET.dot)
        .setLngLat([pin.lng, pin.lat])
        .setDOMContent(tipBox(job.company, job.title))
        .addTo(map);
    };
    showActive.current = apply;
    if (!onDot.current) apply();
  }, [ready, ranked, jobs, activeId]);

  function showAll() {
    const map = mapRef.current;
    if (!map) return;
    frame(
      map,
      geojson.features.map((feature) => feature.geometry.coordinates as [number, number]),
      700,
    );
  }

  function goToMe() {
    setLocating(true);
    setDenied(false);
    locate()
      .then((point) => mapRef.current?.flyTo({ center: [point.lng, point.lat], zoom: 9 }))
      .catch(() => setDenied(true))
      .finally(() => setLocating(false));
  }

  const top = [...(data?.pins ?? [])].sort((a, b) => b.roles - a.roles).slice(0, LISTED);

  return (
    <section aria-label={t.map.label} className="flex min-w-0 flex-col gap-3 xl:sticky xl:top-8">
      {query.isError ? (
        <Alert
          variant="error"
          title={t.map.failed}
          action={
            <Button variant="secondary" size="sm" onClick={() => void query.refetch()}>
              {t.map.tryAgain}
            </Button>
          }
        >
          {errorMessage(query.error)}
        </Alert>
      ) : null}
      <div className="flex flex-col overflow-hidden rounded-[20px] border border-border bg-surface shadow-(--sh-1)">
        <div className={cn("relative", MAP_PANEL_HEIGHT)}>
          <div ref={holder} className={cn(styles.map, "size-full")} style={{ background: LAND }} />
          <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-2 pr-14">
            <Button
              variant="secondary"
              size="sm"
              onClick={showAll}
              disabled={geojson.features.length === 0}
              className="h-8 px-2.5 text-[length:var(--text-13,0.8125rem)] shadow-(--sh-2)"
            >
              <Maximize2 aria-hidden />
              {t.map.showAll}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              loading={locating}
              onClick={goToMe}
              className="h-8 px-2.5 text-[length:var(--text-13,0.8125rem)] shadow-(--sh-2)"
            >
              <LocateFixed aria-hidden />
              {t.map.myLocation}
            </Button>
          </div>
          {pinNote ? (
            <p
              role="status"
              className="absolute bottom-3 left-3 z-10 max-w-[calc(100%-1.5rem)] rounded-lg bg-surface px-3 py-1.5 text-xs/5 text-muted shadow-[var(--ring),var(--sh-2)]"
            >
              {pinNote}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-border px-4 py-2.5">
          <p className="text-xs/5 text-muted" aria-live="polite">
            {query.isPending && body && !pins ? (
              <span className="inline-flex items-center gap-2">
                <Spinner className="size-3.5" />
                {t.map.loading}
              </span>
            ) : data && data.placed > 0 ? (
              fmt(t.map.placed, {
                placed: format.number(data.placed),
                openings: format.number(data.openings),
              })
            ) : data ? (
              t.map.none
            ) : null}
          </p>
          <p className="text-[11px]/5 text-subtle">{t.map.credit}</p>
          {geojson.features.length > 0 ? (
            <p className="w-full text-xs/5 text-subtle">{t.map.bubbles}</p>
          ) : null}
        </div>
      </div>
      {denied ? (
        <p role="alert" className="text-xs/5 text-fail-ink">
          {t.filters.locationOff}
        </p>
      ) : null}
      {/* Beside the list the rows do this job; on its own the map lists its biggest companies. */}
      {top.length > 0 ? (
        <section className="flex flex-col gap-2 xl:hidden">
          <h3 className="text-sm font-semibold text-ink">{t.map.most}</h3>
          <ul className="grid gap-1 sm:grid-cols-2">
            {top.map((pin) => (
              <li key={`${pin.name}-${pin.lat}-${pin.lng}`}>
                <button
                  type="button"
                  onClick={() => onCompany?.(pin.name)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-ink/5 focus-visible:bg-ink/5 focus-visible:outline-hidden"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium text-ink">
                      <span className="sr-only">{fmt(t.map.see, { company: pin.name })}</span>
                      <span aria-hidden>{pin.name}</span>
                    </span>
                    <span className="truncate text-xs/5 text-muted">
                      {cityLabel(pin.city, regionName)}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-muted tabular-nums">
                    {format.plural(t.map.here, pin.roles)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}
